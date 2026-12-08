import bcrypt from 'bcryptjs';
import { getPool } from '../_lib/db.js';
import { handlePreflight, parseJsonBody, requireRoles } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const actor = await requireRoles(req, res, ['admin', 'manager']);
  if (!actor) return;
  const pool = getPool();

  try {
    if (req.method === 'GET') {
      const search = String(req.query.search || '').trim();
      const roleFilter = String(req.query.role || '').trim().toLowerCase();
      const where = ["r.name IN ('admin', 'manager', 'staff')"];
      const params = [];
      if (search) {
        where.push('(u.full_name LIKE ? OR u.email LIKE ? OR u.username LIKE ? OR u.staff_code LIKE ?)');
        const like = `%${search}%`;
        params.push(like, like, like, like);
      }
      if (roleFilter) {
        where.push('r.name = ?');
        params.push(roleFilter);
      }
      const [staff] = await pool.query(
        `SELECT u.id, u.staff_code, u.full_name, u.username, u.email, u.phone, u.is_active,
                u.last_login_at, u.created_at, r.name AS role
         FROM users u INNER JOIN roles r ON u.role_id = r.id
         WHERE ${where.join(' AND ')} ORDER BY u.id ASC`,
        params
      );
      return res.status(200).json({ success: true, staff });
    }

    if (req.method === 'POST') {
      const body = await parseJsonBody(req);
      const fullName = String(body.full_name || '').trim();
      const email = String(body.email || '').trim();
      const username = String(body.username || email).trim();
      const phone = String(body.phone || '').trim();
      const roleName = ['admin', 'manager', 'staff'].includes(String(body.role || '').toLowerCase())
        ? String(body.role).toLowerCase()
        : 'staff';
      const password = String(body.password || 'staff123');

      if (!fullName || !email || password.length < 6) {
        return res.status(422).json({ success: false, message: 'Full name, email, and password (min 6 chars) are required.' });
      }
      if (actor.role !== 'admin' && roleName === 'admin') {
        return res.status(403).json({ success: false, message: 'Only Admin can create Admin accounts.' });
      }
      const [dup] = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [email]);
      if (dup.length) return res.status(409).json({ success: false, message: 'Email already exists.' });

      const [[rRow]] = await pool.query('SELECT id FROM roles WHERE name = ? LIMIT 1', [roleName]);
      const [[nRow]] = await pool.query('SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM users');
      const staffCode = `EMP-${String(nRow.next_id).padStart(3, '0')}`;
      const hash = await bcrypt.hash(password, 10);

      const [ins] = await pool.query(
        `INSERT INTO users (role_id, staff_code, full_name, username, email, password_hash, phone, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [rRow.id, staffCode, fullName, username || email, email, hash, phone]
      );
      return res.status(201).json({ success: true, message: 'Staff account created successfully.', id: ins.insertId });
    }

    if (req.method === 'PUT') {
      const body = await parseJsonBody(req);
      const id = Number(body.id || 0);
      const [rows] = await pool.query(
        'SELECT u.*, r.name AS role FROM users u INNER JOIN roles r ON u.role_id = r.id WHERE u.id = ? LIMIT 1',
        [id]
      );
      const existing = rows[0];
      if (!existing) return res.status(404).json({ success: false, message: 'Account not found.' });

      if (Number(existing.id) === Number(actor.id) && body.is_active !== undefined && !Number(body.is_active)) {
        return res.status(400).json({ success: false, message: 'You cannot deactivate your own currently logged-in account.' });
      }

      const fullName = String(body.full_name ?? existing.full_name).trim();
      const username = String(body.username ?? existing.username).trim();
      const email = String(body.email ?? existing.email).trim();
      const phone = String(body.phone ?? existing.phone ?? '').trim();
      const roleName = ['admin', 'manager', 'staff'].includes(String(body.role || '').toLowerCase())
        ? String(body.role).toLowerCase()
        : existing.role;
      const isActive = body.is_active !== undefined ? (Number(body.is_active) ? 1 : 0) : Number(existing.is_active);
      const [[rRow]] = await pool.query('SELECT id FROM roles WHERE name = ? LIMIT 1', [roleName]);

      await pool.query(
        'UPDATE users SET role_id = ?, full_name = ?, username = ?, email = ?, phone = ?, is_active = ? WHERE id = ?',
        [rRow.id, fullName, username, email, phone, isActive, id]
      );
      if (body.password && String(body.password).length >= 6) {
        await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(String(body.password), 10), id]);
      }
      return res.status(200).json({ success: true, message: 'Account updated successfully.' });
    }

    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
