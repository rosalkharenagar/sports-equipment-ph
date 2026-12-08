import { getPool } from '../_lib/db.js';
import { handlePreflight, parseJsonBody, requireRoles } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const user = await requireRoles(req, res, ['admin', 'manager', 'staff']);
  if (!user) return;
  const pool = getPool();

  try {
    if (req.method === 'GET') {
      const id = Number(req.query.id || 0);
      if (id > 0) {
        const [rows] = await pool.query(
          `SELECT c.*,
                  COUNT(DISTINCT o.id) AS total_orders,
                  COALESCE(SUM(CASE WHEN o.order_status <> 'Cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_purchases
           FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
           WHERE c.id = ? GROUP BY c.id LIMIT 1`,
          [id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Customer not found.' });
        const [orders] = await pool.query('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC', [id]);
        const [transactions] = await pool.query('SELECT * FROM transactions WHERE customer_id = ? ORDER BY transaction_date DESC LIMIT 10', [id]);
        return res.status(200).json({ success: true, customer: rows[0], orders, transactions });
      }

      const search = String(req.query.search || '').trim();
      const status = String(req.query.status || '').trim();
      const where = [];
      const params = [];
      if (search) {
        where.push('(c.full_name LIKE ? OR c.customer_code LIKE ? OR c.email LIKE ? OR c.contact_number LIKE ?)');
        const like = `%${search}%`;
        params.push(like, like, like, like);
      }
      if (status === 'Active') where.push('c.is_active = 1');
      else if (status === 'Inactive') where.push('c.is_active = 0');

      let sql = `SELECT c.*,
                        COUNT(DISTINCT o.id) AS total_orders,
                        COALESCE(SUM(CASE WHEN o.order_status <> 'Cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_purchases
                 FROM customers c LEFT JOIN orders o ON o.customer_id = c.id`;
      if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
      sql += ' GROUP BY c.id ORDER BY c.id DESC';
      const [customers] = await pool.query(sql, params);
      return res.status(200).json({ success: true, customers });
    }

    if (req.method === 'PUT') {
      const body = await parseJsonBody(req);
      const id = Number(body.id || 0);
      const [[existing]] = await pool.query('SELECT * FROM customers WHERE id = ? LIMIT 1', [id]);
      if (!existing) return res.status(404).json({ success: false, message: 'Customer not found.' });

      const fullName = String(body.full_name ?? existing.full_name).trim();
      const contactNumber = String(body.contact_number ?? existing.contact_number).trim();
      const deliveryAddress = String(body.delivery_address ?? existing.delivery_address ?? '').trim();
      const isActive = body.is_active !== undefined ? (Number(body.is_active) ? 1 : 0) : Number(existing.is_active);

      await pool.query('UPDATE customers SET full_name = ?, contact_number = ?, delivery_address = ?, is_active = ? WHERE id = ?', [
        fullName,
        contactNumber,
        deliveryAddress,
        isActive,
        id,
      ]);
      if (existing.user_id) {
        await pool.query('UPDATE users SET full_name = ?, phone = ?, is_active = ? WHERE id = ?', [
          fullName,
          contactNumber,
          isActive,
          existing.user_id,
        ]);
      }
      return res.status(200).json({ success: true, message: 'Customer updated successfully.' });
    }

    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
