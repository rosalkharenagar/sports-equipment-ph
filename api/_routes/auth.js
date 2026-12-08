import bcrypt from 'bcryptjs';
import { getPool } from '../_lib/db.js';
import {
  handlePreflight,
  loadUserById,
  parseJsonBody,
  requireAuth,
  signToken,
} from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const pool = getPool();
  const action = String(req.query.action || '');

  try {
    if (req.method === 'POST' && action === 'login') {
      const body = await parseJsonBody(req);
      const identifier = String(body.email || body.username || '').trim();
      const password = String(body.password || '');
      const selectedRole = String(body.role || '').trim().toLowerCase();

      if (!identifier || !password) {
        return res.status(422).json({ success: false, message: 'Email/username and password are required.' });
      }

      const [rows] = await pool.query(
        `SELECT u.id, u.staff_code, u.full_name, u.username, u.email, u.password_hash, u.phone,
                u.is_active, r.name AS role, c.id AS customer_id, c.customer_code, c.delivery_address
         FROM users u
         INNER JOIN roles r ON u.role_id = r.id
         LEFT JOIN customers c ON c.user_id = u.id
         WHERE LOWER(u.email) = LOWER(?) OR LOWER(u.username) = LOWER(?)
         LIMIT 1`,
        [identifier, identifier]
      );
      const user = rows[0];
      if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        return res.status(401).json({ success: false, message: 'Invalid email/username or password.' });
      }
      if (!Number(user.is_active)) {
        return res.status(403).json({ success: false, message: 'This account is currently deactivated.' });
      }

      if (selectedRole) {
        const valid =
          (selectedRole === 'staff_manager' && ['staff', 'manager'].includes(user.role)) ||
          selectedRole === user.role;
        if (!valid) {
          return res.status(403).json({ success: false, message: 'Selected portal role does not match this account.' });
        }
      }

      await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]);
      delete user.password_hash;

      const token = signToken({ userId: Number(user.id), role: user.role }, body.rememberMe ? '30d' : '7d');
      return res.status(200).json({ success: true, message: 'Login successful.', token, user });
    }

    if (req.method === 'POST' && action === 'register') {
      const body = await parseJsonBody(req);
      const fullName = String(body.fullName || '').trim();
      const email = String(body.email || '').trim().toLowerCase();
      const contactNumber = String(body.contactNumber || '').trim();
      const deliveryAddress = String(body.deliveryAddress || '').trim();
      const password = String(body.password || '');

      if (!fullName || !email || !contactNumber || password.length < 6) {
        return res.status(422).json({
          success: false,
          message: 'Full name, email, contact number, and password (min 6 chars) are required.',
        });
      }

      const [existing] = await pool.query('SELECT id FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1', [email]);
      if (existing.length) {
        return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      }

      const [[roleRow]] = await pool.query("SELECT id FROM roles WHERE name = 'customer' LIMIT 1");
      if (!roleRow) {
        return res.status(500).json({ success: false, message: 'Customer role not configured.' });
      }

      const hash = await bcrypt.hash(password, 10);
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const [uRes] = await conn.query(
          `INSERT INTO users (role_id, full_name, username, email, password_hash, phone, is_active)
           VALUES (?, ?, ?, ?, ?, ?, 1)`,
          [roleRow.id, fullName, email, email, hash, contactNumber]
        );
        const userId = uRes.insertId;
        const custCode = `CUST-${String(userId).padStart(3, '0')}`;
        await conn.query(
          `INSERT INTO customers (user_id, customer_code, full_name, email, contact_number, delivery_address, is_active)
           VALUES (?, ?, ?, ?, ?, ?, 1)`,
          [userId, custCode, fullName, email, contactNumber, deliveryAddress]
        );
        await conn.commit();

        const user = await loadUserById(userId);
        const token = signToken({ userId, role: 'customer' });
        return res.status(201).json({
          success: true,
          message: 'Registration successful! Welcome to SPORTS EQUIPMENT.',
          token,
          user,
        });
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    }

    if (req.method === 'GET' && action === 'me') {
      const user = await requireAuth(req, res);
      if (!user) return;
      return res.status(200).json({ success: true, user });
    }

    if (req.method === 'PUT' && action === 'profile') {
      const user = await requireAuth(req, res);
      if (!user) return;
      const body = await parseJsonBody(req);
      const fullName = String(body.fullName ?? user.full_name).trim();
      const phone = String(body.phone ?? user.phone ?? '').trim();
      const address = String(body.deliveryAddress ?? user.delivery_address ?? '').trim();

      await pool.query('UPDATE users SET full_name = ?, phone = ? WHERE id = ?', [fullName, phone, user.id]);
      if (user.customer_id) {
        await pool.query('UPDATE customers SET full_name = ?, contact_number = ?, delivery_address = ? WHERE id = ?', [
          fullName,
          phone,
          address,
          user.customer_id,
        ]);
      }
      return res.status(200).json({ success: true, message: 'Profile updated.', user: await loadUserById(user.id) });
    }

    if (req.method === 'PUT' && action === 'password') {
      const user = await requireAuth(req, res);
      if (!user) return;
      const body = await parseJsonBody(req);
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 6) {
        return res.status(422).json({ success: false, message: 'New password must be at least 6 characters.' });
      }
      const [[row]] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [user.id]);
      if (!row || !(await bcrypt.compare(currentPassword, row.password_hash))) {
        return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
      }
      const hash = await bcrypt.hash(newPassword, 10);
      await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, user.id]);
      return res.status(200).json({ success: true, message: 'Password updated successfully.' });
    }

    return res.status(400).json({ success: false, message: 'Invalid auth action.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
