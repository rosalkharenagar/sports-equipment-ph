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
          `SELECT t.*, o.order_code, o.order_status, o.fulfillment_type, o.delivery_address,
                  c.full_name AS customer_name, c.email AS customer_email, c.contact_number
           FROM transactions t
           INNER JOIN orders o ON t.order_id = o.id
           INNER JOIN customers c ON t.customer_id = c.id
           WHERE t.id = ? LIMIT 1`,
          [id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Transaction not found.' });
        const txn = rows[0];
        const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [txn.order_id]);
        txn.items = items;
        return res.status(200).json({ success: true, transaction: txn });
      }

      const search = String(req.query.search || '').trim();
      const paymentMethod = String(req.query.paymentMethod || '').trim();
      const paymentStatus = String(req.query.paymentStatus || '').trim();
      const date = String(req.query.date || '').trim();

      const where = [];
      const params = [];
      if (search) {
        where.push('(t.transaction_code LIKE ? OR o.order_code LIKE ? OR c.full_name LIKE ?)');
        const like = `%${search}%`;
        params.push(like, like, like);
      }
      if (paymentMethod) {
        where.push('t.payment_method = ?');
        params.push(paymentMethod);
      }
      if (paymentStatus) {
        where.push('t.payment_status = ?');
        params.push(paymentStatus);
      }
      if (date) {
        where.push('t.transaction_date::date = ?');
        params.push(date);
      }

      let sql = `SELECT t.*, o.order_code, o.order_status, c.full_name AS customer_name
                 FROM transactions t
                 INNER JOIN orders o ON t.order_id = o.id
                 INNER JOIN customers c ON t.customer_id = c.id`;
      if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
      sql += ' ORDER BY t.transaction_date DESC, t.id DESC';
      const [transactions] = await pool.query(sql, params);
      return res.status(200).json({ success: true, transactions });
    }

    if (req.method === 'PUT') {
      const body = await parseJsonBody(req);
      const id = Number(body.id || 0);
      const paymentStatus = String(body.payment_status || 'Paid').trim();
      const [[row]] = await pool.query('SELECT order_id FROM transactions WHERE id = ? LIMIT 1', [id]);
      if (!row) return res.status(404).json({ success: false, message: 'Transaction not found.' });

      await pool.query('UPDATE transactions SET payment_status = ?, recorded_by = ? WHERE id = ?', [
        paymentStatus,
        user.id,
        id,
      ]);
      await pool.query('UPDATE orders SET payment_status = ? WHERE id = ?', [paymentStatus, row.order_id]);
      return res.status(200).json({ success: true, message: 'Transaction payment status updated.' });
    }

    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
