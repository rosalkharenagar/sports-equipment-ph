import { getPool } from '../_lib/db.js';
import { handlePreflight, requireRoles } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const user = await requireRoles(req, res, ['admin']);
  if (!user) return;
  const pool = getPool();

  try {
    const mod = String(req.query.module || '').trim();
    const search = String(req.query.search || '').trim();
    const where = [];
    const params = [];
    if (mod) {
      where.push('module = ?');
      params.push(mod);
    }
    if (search) {
      where.push('(actor_name LIKE ? OR action LIKE ? OR details LIKE ?)');
      const like = `%${search}%`;
      params.push(like, like, like);
    }
    let sql = 'SELECT * FROM activity_logs';
    if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
    sql += ' ORDER BY created_at DESC, id DESC LIMIT 100';
    const [logs] = await pool.query(sql, params);
    return res.status(200).json({ success: true, logs });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
