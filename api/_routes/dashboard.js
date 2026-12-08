import { getPool } from '../_lib/db.js';
import { computeStockStatus, handlePreflight, requireRoles } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const user = await requireRoles(req, res, ['admin', 'manager', 'staff']);
  if (!user) return;
  const pool = getPool();

  try {
    const range = String(req.query.range || 'month').trim();
    const from = String(req.query.from || '').trim();
    const to = String(req.query.to || '').trim();

    let dateFilter = '';
    const params = [];
    if (range === 'today') dateFilter = 'AND o.created_at::date = CURRENT_DATE';
    else if (range === 'week') dateFilter = "AND o.created_at >= CURRENT_DATE - INTERVAL '7 days'";
    else if (range === 'month') dateFilter = "AND o.created_at >= CURRENT_DATE - INTERVAL '30 days'";
    else if (range === 'custom' && from && to) {
      dateFilter = 'AND o.created_at::date BETWEEN ? AND ?';
      params.push(from, to);
    }

    const [[tpRow]] = await pool.query("SELECT COUNT(*) AS cnt FROM products WHERE status = 'Active'");
    const [[tcRow]] = await pool.query('SELECT COUNT(*) AS cnt FROM customers');
    const [[orderStats]] = await pool.query(
      `SELECT COUNT(*) AS total_orders,
              COALESCE(SUM(CASE WHEN o.order_status <> 'Cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_sales,
              COALESCE(SUM(CASE WHEN o.order_status = 'Pending' THEN 1 ELSE 0 END), 0) AS pending_orders
       FROM orders o WHERE 1=1 ${dateFilter}`,
      params
    );

    const [allProducts] = await pool.query(
      'SELECT p.*, c.name AS category_name FROM products p INNER JOIN categories c ON p.category_id = c.id ORDER BY p.id ASC'
    );
    let totalInventory = 0;
    const lowStockProducts = [];
    for (const p of allProducts) {
      const qty = Number(p.quantity_on_hand);
      totalInventory += qty;
      const status = computeStockStatus(qty, p.reorder_level);
      if (status !== 'In Stock') {
        p.stock_status = status;
        lowStockProducts.push(p);
      }
    }

    const [dailySales] = await pool.query(
      `SELECT TO_CHAR(o.created_at, 'Mon DD') AS label,
              o.created_at::date AS day_key,
              COALESCE(SUM(CASE WHEN o.order_status <> 'Cancelled' THEN o.total_amount ELSE 0 END), 0) AS sales,
              COUNT(*) AS orders
       FROM orders o WHERE 1=1 ${dateFilter}
       GROUP BY day_key, label ORDER BY day_key ASC`,
      params
    );

    const [bestSelling] = await pool.query(
      `SELECT oi.product_name, oi.product_code, SUM(oi.quantity) AS units_sold, SUM(oi.subtotal) AS revenue
       FROM order_items oi INNER JOIN orders o ON oi.order_id = o.id
       WHERE o.order_status <> 'Cancelled' ${dateFilter}
       GROUP BY oi.product_id, oi.product_name, oi.product_code
       ORDER BY units_sold DESC LIMIT 5`,
      params
    );

    const [categoryDistribution] = await pool.query(
      `SELECT c.name AS category, COALESCE(SUM(p.quantity_on_hand), 0) AS total_stock, COUNT(p.id) AS product_count
       FROM categories c LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id, c.name ORDER BY c.id ASC`
    );

    const [recentOrders] = await pool.query(
      `SELECT o.*, c.full_name AS customer_name
       FROM orders o INNER JOIN customers c ON o.customer_id = c.id
       ORDER BY o.created_at DESC, o.id DESC LIMIT 6`
    );

    return res.status(200).json({
      success: true,
      summary: {
        totalProducts: Number(tpRow.cnt),
        totalCustomers: Number(tcRow.cnt),
        totalOrders: Number(orderStats.total_orders),
        pendingOrders: Number(orderStats.pending_orders),
        totalSales: Number(orderStats.total_sales),
        totalInventory,
        lowStockCount: lowStockProducts.length,
      },
      dailySales,
      bestSelling,
      categoryDistribution,
      lowStockProducts,
      recentOrders,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
