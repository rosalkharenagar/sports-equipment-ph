import { getPool } from '../_lib/db.js';
import { computeStockStatus, handlePreflight, parseJsonBody, requireAuth } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const user = await requireAuth(req, res);
  if (!user) return;
  if (req.method !== 'POST') return res.status(405).json({ success: false, message: 'POST required.' });

  const body = await parseJsonBody(req);
  const message = String(body.message || '').trim();
  const lower = message.toLowerCase();
  const pool = getPool();

  try {
    const isStaffOrAdmin = ['admin', 'manager', 'staff'].includes(user.role);

    if (isStaffOrAdmin) {
      const [allProducts] = await pool.query(
        'SELECT p.*, c.name AS category_name FROM products p INNER JOIN categories c ON p.category_id = c.id ORDER BY p.quantity_on_hand ASC'
      );
      const lowStock = [];
      let invValue = 0;
      for (const p of allProducts) {
        invValue += Number(p.price) * Number(p.quantity_on_hand);
        const st = computeStockStatus(p.quantity_on_hand, p.reorder_level);
        if (st !== 'In Stock') {
          p.stock_status = st;
          lowStock.push(p);
        }
      }

      const [[todayRow]] = await pool.query(
        `SELECT COUNT(*) AS cnt, COALESCE(SUM(CASE WHEN order_status <> 'Cancelled' THEN total_amount ELSE 0 END), 0) AS total
         FROM orders WHERE created_at::date = CURRENT_DATE`
      );
      const [[monthRow]] = await pool.query(
        `SELECT COUNT(*) AS cnt,
                COALESCE(SUM(CASE WHEN order_status <> 'Cancelled' THEN total_amount ELSE 0 END), 0) AS total,
                COALESCE(SUM(CASE WHEN order_status = 'Pending' THEN 1 ELSE 0 END), 0) AS pending
         FROM orders WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'`
      );
      const [bestSellers] = await pool.query(
        `SELECT p.id, p.product_code, p.name, p.price, p.unit, p.quantity_on_hand, p.reorder_level, p.image_url,
                c.name AS category_name, SUM(oi.quantity) AS units_sold, SUM(oi.subtotal) AS revenue
         FROM order_items oi
         INNER JOIN orders o ON oi.order_id = o.id
         INNER JOIN products p ON oi.product_id = p.id
         INNER JOIN categories c ON p.category_id = c.id
         WHERE o.order_status <> 'Cancelled'
         GROUP BY p.id, c.name ORDER BY units_sold DESC LIMIT 4`
      );
      bestSellers.forEach((b) => {
        b.stock_status = computeStockStatus(b.quantity_on_hand, b.reorder_level);
      });

      const lines = [];
      let products = [];
      if (lower.includes('low') || lower.includes('restock') || lower.includes('stock') || lower.includes('alert')) {
        if (lowStock.length) {
          lines.push('Here are your live low-stock / out-of-stock alerts from the inventory database:');
          for (const ls of lowStock) {
            const suggest = Math.max(10, Number(ls.reorder_level) * 3);
            lines.push(`• ${ls.name} (${ls.product_code}): ${ls.quantity_on_hand} ${ls.unit}(s) left (Reorder level: ${ls.reorder_level}). Recommended restock: +${suggest} ${ls.unit}(s).`);
          }
          products = lowStock.slice(0, 4);
        } else {
          lines.push('All 50 products currently meet or exceed their reorder levels.');
        }
      } else if (lower.includes('best') || lower.includes('top') || lower.includes('popular')) {
        lines.push('Top-selling sports equipment based on confirmed/completed orders:');
        for (const b of bestSellers) {
          lines.push(`• ${b.name}: ${b.units_sold} sold (₱${Number(b.revenue).toLocaleString('en-PH', { minimumFractionDigits: 2 })})`);
        }
        products = bestSellers;
      } else {
        lines.push('Store Operations Snapshot (Live Database):');
        lines.push(`• Today: ${todayRow.cnt} order(s) totaling ₱${Number(todayRow.total).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`);
        lines.push(`• 30-Day Sales: ₱${Number(monthRow.total).toLocaleString('en-PH', { minimumFractionDigits: 2 })} (${monthRow.cnt} orders, ${monthRow.pending} pending)`);
        lines.push(`• Low-Stock Alerts: ${lowStock.length} item(s) need restocking`);
        lines.push(`• Inventory Valuation: ₱${invValue.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`);
        products = (lowStock.length ? lowStock : bestSellers).slice(0, 4);
      }

      return res.status(200).json({
        success: true,
        source: 'Live Store Analytics & Inventory DB',
        reply: lines.join('\n'),
        products,
        metrics: {
          todaySales: Number(todayRow.total),
          monthSales: Number(monthRow.total),
          pendingOrders: Number(monthRow.pending),
          lowStockCount: lowStock.length,
          inventoryValuation: Number(invValue.toFixed(2)),
        },
      });
    }

    // Customer Mode
    let maxPrice = null;
    const priceMatch = message.match(/(?:under|below|less than|budget)\s*(?:₱|php|p)?\s*(\d+)/i);
    if (priceMatch) maxPrice = Number(priceMatch[1]);

    const sportMap = {
      pickleball: ['pickleball'],
      basketball: ['basketball', 'rim', 'jersey', 'liga'],
      volleyball: ['volleyball', 'knee pad'],
      badminton: ['badminton', 'shuttlecock'],
      tennis: ['tennis', 'table tennis'],
      soccer: ['soccer', 'shin guard', 'goalkeeper'],
      football: ['football', 'soccer'],
      baseball: ['baseball', 'mitt', 'bat'],
      golf: ['golf', 'putter'],
      arnis: ['arnis', 'rattan', 'headgear'],
      sepak: ['sepak', 'takraw'],
      boxing: ['boxing', 'punch', 'hand wrap', 'mitt'],
      fitness: ['dumbbell', 'kettlebell', 'barbell', 'yoga', 'resistance', 'jump rope', 'roller', 'push-up', 'jug'],
      gym: ['dumbbell', 'kettlebell', 'barbell', 'yoga', 'resistance', 'roller'],
    };

    let terms = [];
    for (const [k, vals] of Object.entries(sportMap)) {
      if (lower.includes(k)) terms.push(...vals);
    }
    if (!terms.length) {
      const stop = new Set(['what', 'which', 'best', 'good', 'need', 'want', 'for', 'the', 'and', 'with', 'show', 'me', 'recommend', 'sports', 'equipment', 'gear', 'under', 'below', 'price', 'stock', 'have', 'you', 'is', 'are', 'in', 'a', 'an', 'to', 'of']);
      terms = lower
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !stop.has(w) && !/^\d+$/.test(w));
    }
    terms = [...new Set(terms)];

    const where = ["p.status = 'Active'", 'p.quantity_on_hand > 0'];
    const params = [];
    if (maxPrice !== null) {
      where.push('p.price <= ?');
      params.push(maxPrice);
    }
    if (terms.length) {
      const ors = [];
      for (const t of terms) {
        ors.push('(LOWER(p.name) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(c.name) LIKE ? OR LOWER(p.product_code) LIKE ?)');
        const like = `%${t}%`;
        params.push(like, like, like, like);
      }
      where.push(`(${ors.join(' OR ')})`);
    }

    let [matches] = await pool.query(
      `SELECT p.*, c.name AS category_name FROM products p INNER JOIN categories c ON p.category_id = c.id
       WHERE ${where.join(' AND ')} ORDER BY p.quantity_on_hand DESC, p.price ASC LIMIT 4`,
      params
    );

    let fallback = false;
    if (!matches.length) {
      fallback = true;
      [matches] = await pool.query(
        `SELECT p.*, c.name AS category_name FROM products p INNER JOIN categories c ON p.category_id = c.id
         WHERE p.status = 'Active' AND p.quantity_on_hand > 0 ORDER BY p.id ASC LIMIT 4`
      );
    }
    matches.forEach((p) => {
      p.stock_status = computeStockStatus(p.quantity_on_hand, p.reorder_level);
    });

    let related = [];
    if (matches[0]) {
      const ids = matches.map((m) => Number(m.id));
      const placeholders = ids.map(() => '?').join(',');
      const [rel] = await pool.query(
        `SELECT p.*, c.name AS category_name FROM products p INNER JOIN categories c ON p.category_id = c.id
         WHERE p.category_id = ? AND p.status = 'Active' AND p.quantity_on_hand > 0 AND p.id NOT IN (${placeholders}) LIMIT 3`,
        [matches[0].category_id, ...ids]
      );
      rel.forEach((r) => {
        r.stock_status = computeStockStatus(r.quantity_on_hand, r.reorder_level);
      });
      related = rel;
    }

    const reply = fallback
      ? `I couldn't find an exact match for "${message}", so here are top in-stock sports essentials from our catalog right now. Try asking about Pickleball, Basketball, Volleyball, Arnis, Boxing, Soccer, Golf, or Gym gear!`
      : `Here are the best in-stock sports equipment matches${maxPrice !== null ? ` under ₱${maxPrice}` : ''} from our live catalog:`;

    return res.status(200).json({
      success: true,
      source: 'Live Store Catalog & Inventory DB',
      reply,
      products: matches,
      related,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
