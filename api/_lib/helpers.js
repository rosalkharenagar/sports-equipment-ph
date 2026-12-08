import jwt from 'jsonwebtoken';
import { getPool } from './db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'sports_equipment_ph_secret_key_2026_x7k9p';

export function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-API-Key');
}

export function handlePreflight(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

export async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return {};
}

export function signToken(payload, expiresIn = '7d') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

export function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

export async function loadUserById(userId) {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT u.id, u.staff_code, u.full_name, u.username, u.email, u.phone, u.is_active,
            u.last_login_at, u.created_at, r.name AS role,
            c.id AS customer_id, c.customer_code, c.delivery_address
     FROM users u
     INNER JOIN roles r ON u.role_id = r.id
     LEFT JOIN customers c ON c.user_id = u.id
     WHERE u.id = ?
     LIMIT 1`,
    [userId]
  );
  return rows[0] || null;
}

export async function requireAuth(req, res) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return null;
  }
  try {
    const decoded = verifyToken(header.slice(7).trim());
    const user = await loadUserById(Number(decoded.userId));
    if (!user) {
      res.status(401).json({ success: false, message: 'Account not found.' });
      return null;
    }
    if (!Number(user.is_active)) {
      res.status(403).json({ success: false, message: 'Account is deactivated.' });
      return null;
    }
    return user;
  } catch {
    res.status(401).json({ success: false, message: 'Invalid or expired session token.' });
    return null;
  }
}

export async function requireRoles(req, res, allowedRoles) {
  const user = await requireAuth(req, res);
  if (!user) return null;
  if (!allowedRoles.includes(user.role)) {
    res.status(403).json({ success: false, message: 'You do not have permission to perform this action.' });
    return null;
  }
  return user;
}

export function computeStockStatus(qty, reorderLevel) {
  if (Number(qty) <= 0) return 'Out of Stock';
  if (Number(qty) <= Number(reorderLevel)) return 'Low Stock';
  return 'In Stock';
}

export function slugify(text) {
  return (
    String(text || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'category'
  );
}
