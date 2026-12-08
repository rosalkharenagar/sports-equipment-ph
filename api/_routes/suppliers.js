import { getPool } from '../_lib/db.js';
import { handlePreflight, parseJsonBody, requireRoles } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const user = await requireRoles(req, res, ['admin', 'manager', 'staff']);
  if (!user) return;
  const pool = getPool();

  try {
    if (req.method === 'GET') {
      const search = String(req.query.search || '').trim();
      const status = String(req.query.status || '').trim();
      const where = [];
      const params = [];
      if (search) {
        where.push('(company_name LIKE ? OR supplier_code LIKE ? OR contact_person LIKE ? OR supplied_category LIKE ?)');
        const like = `%${search}%`;
        params.push(like, like, like, like);
      }
      if (status) {
        where.push('status = ?');
        params.push(status);
      }
      let sql = 'SELECT * FROM suppliers';
      if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
      sql += ' ORDER BY id ASC';
      const [suppliers] = await pool.query(sql, params);
      return res.status(200).json({ success: true, suppliers });
    }

    if (req.method === 'POST') {
      const body = await parseJsonBody(req);
      const companyName = String(body.company_name || '').trim();
      const contactPerson = String(body.contact_person || '').trim();
      const contactNumber = String(body.contact_number || '').trim();
      if (!companyName || !contactPerson || !contactNumber) {
        return res.status(422).json({ success: false, message: 'Company name, contact person, and contact number are required.' });
      }
      const [[nRow]] = await pool.query('SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM suppliers');
      const code = `SUP-${String(nRow.next_id).padStart(3, '0')}`;
      await pool.query(
        'INSERT INTO suppliers (supplier_code, company_name, contact_person, contact_number, email, address, supplied_category, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          code,
          companyName,
          contactPerson,
          contactNumber,
          String(body.email || '').trim(),
          String(body.address || '').trim(),
          String(body.supplied_category || '').trim(),
          body.status === 'Inactive' ? 'Inactive' : 'Active',
        ]
      );
      await pool.query(
        'INSERT INTO activity_logs (user_id, actor_name, actor_role, action, module, details) VALUES (?, ?, ?, ?, ?, ?)',
        [user.id, user.full_name, user.role, 'Supplier Added', 'Suppliers', `Added supplier ${companyName} (${code}).`]
      );
      return res.status(201).json({ success: true, message: 'Supplier added successfully.' });
    }

    if (req.method === 'PUT') {
      const body = await parseJsonBody(req);
      const id = Number(body.id || 0);
      await pool.query(
        'UPDATE suppliers SET company_name = ?, contact_person = ?, contact_number = ?, email = ?, address = ?, supplied_category = ?, status = ? WHERE id = ?',
        [
          String(body.company_name || '').trim(),
          String(body.contact_person || '').trim(),
          String(body.contact_number || '').trim(),
          String(body.email || '').trim(),
          String(body.address || '').trim(),
          String(body.supplied_category || '').trim(),
          body.status === 'Inactive' ? 'Inactive' : 'Active',
          id,
        ]
      );
      await pool.query(
        'INSERT INTO activity_logs (user_id, actor_name, actor_role, action, module, details) VALUES (?, ?, ?, ?, ?, ?)',
        [user.id, user.full_name, user.role, 'Supplier Updated', 'Suppliers', `Updated supplier ID #${id}.`]
      );
      return res.status(200).json({ success: true, message: 'Supplier updated successfully.' });
    }

    if (req.method === 'DELETE') {
      if (!['admin', 'manager'].includes(user.role)) {
        return res.status(403).json({ success: false, message: 'Permission denied.' });
      }
      await pool.query('DELETE FROM suppliers WHERE id = ?', [Number(req.query.id || 0)]);
      return res.status(200).json({ success: true, message: 'Supplier deleted.' });
    }

    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
