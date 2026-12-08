import { getPool } from '../_lib/db.js';
import { computeStockStatus, handlePreflight, requireRoles } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const user = await requireRoles(req, res, ['admin', 'manager']);
  if (!user) return;
  const pool = getPool();

  try {
    const type = String(req.query.type || 'sales').trim();
    const from = String(req.query.from || '').trim();
    const to = String(req.query.to || '').trim();
    const categoryId = Number(req.query.categoryId || 0);
    const orderStatus = String(req.query.orderStatus || '').trim();
    const paymentStatus = String(req.query.paymentStatus || '').trim();

    const orderWhere = ['1=1'];
    const orderParams = [];
    if (from) {
      orderWhere.push('o.created_at::date >= ?');
      orderParams.push(from);
    }
    if (to) {
      orderWhere.push('o.created_at::date <= ?');
      orderParams.push(to);
    }
    if (orderStatus) {
      orderWhere.push('o.order_status = ?');
      orderParams.push(orderStatus);
    }
    if (paymentStatus) {
      orderWhere.push('o.payment_status = ?');
      orderParams.push(paymentStatus);
    }
    const orderWhereSql = orderWhere.join(' AND ');

    const [[salesSummary]] = await pool.query(
      `SELECT COUNT(*) AS total_orders,
              COALESCE(SUM(CASE WHEN o.order_status <> 'Cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_sales,
              COALESCE(SUM(CASE WHEN o.payment_status = 'Paid' THEN o.total_amount ELSE 0 END), 0) AS paid_sales
       FROM orders o WHERE ${orderWhereSql}`,
      orderParams
    );

    const catParams = [...orderParams];
    if (categoryId > 0) catParams.push(categoryId);

    const [salesByCategory] = await pool.query(
      `SELECT c.name AS category, COALESCE(SUM(oi.subtotal), 0) AS revenue, COALESCE(SUM(oi.quantity), 0) AS units_sold
       FROM order_items oi
       INNER JOIN orders o ON oi.order_id = o.id
       INNER JOIN products p ON oi.product_id = p.id
       INNER JOIN categories c ON p.category_id = c.id
       WHERE o.order_status <> 'Cancelled' AND ${orderWhereSql} ${categoryId > 0 ? 'AND p.category_id = ?' : ''}
       GROUP BY c.id, c.name`,
      catParams
    );

    const [productSales] = await pool.query(
      `SELECT p.product_code, p.name, c.name AS category_name,
              COALESCE(SUM(oi.quantity), 0) AS units_sold,
              COALESCE(SUM(oi.subtotal), 0) AS total_revenue
       FROM products p
       INNER JOIN categories c ON p.category_id = c.id
       LEFT JOIN order_items oi ON oi.product_id = p.id
       LEFT JOIN orders o ON oi.order_id = o.id AND o.order_status <> 'Cancelled' AND ${orderWhereSql}
       ${categoryId > 0 ? 'WHERE p.category_id = ?' : ''}
       GROUP BY p.id, p.product_code, p.name, c.name
       ORDER BY total_revenue DESC`,
      catParams
    );

    const [invRows] = await pool.query(
      `SELECT p.*, c.name AS category_name, (p.price * p.quantity_on_hand) AS inventory_value
       FROM products p INNER JOIN categories c ON p.category_id = c.id
       ${categoryId > 0 ? 'WHERE p.category_id = ?' : ''} ORDER BY p.id ASC`,
      categoryId > 0 ? [categoryId] : []
    );

    const inventory = [];
    const lowStock = [];
    let totalInvValue = 0;
    for (const r of invRows) {
      r.stock_status = computeStockStatus(r.quantity_on_hand, r.reorder_level);
      totalInvValue += Number(r.inventory_value);
      inventory.push(r);
      if (r.stock_status !== 'In Stock') lowStock.push(r);
    }

    const [orders] = await pool.query(
      `SELECT o.*, c.full_name AS customer_name FROM orders o INNER JOIN customers c ON o.customer_id = c.id
       WHERE ${orderWhereSql} ORDER BY o.created_at DESC`,
      orderParams
    );

    const [transactions] = await pool.query(
      `SELECT t.*, o.order_code, c.full_name AS customer_name
       FROM transactions t INNER JOIN orders o ON t.order_id = o.id INNER JOIN customers c ON t.customer_id = c.id
       WHERE ${orderWhereSql} ORDER BY t.transaction_date DESC`,
      orderParams
    );

    const [customers] = await pool.query(
      `SELECT c.*, COUNT(o.id) AS total_orders,
              COALESCE(SUM(CASE WHEN o.order_status <> 'Cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_purchases
       FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
       GROUP BY c.id ORDER BY total_purchases DESC`
    );

    return res.status(200).json({
      success: true,
      type,
      summary: {
        totalOrders: Number(salesSummary.total_orders),
        totalSales: Number(salesSummary.total_sales),
        paidSales: Number(salesSummary.paid_sales),
        inventoryValuation: Number(totalInvValue.toFixed(2)),
        lowStockCount: lowStock.length,
      },
      salesByCategory,
      productSales,
      inventory,
      lowStock,
      orders,
      transactions,
      customers,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
