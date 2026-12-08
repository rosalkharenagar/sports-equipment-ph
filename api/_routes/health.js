import { getPool } from '../_lib/db.js';
import { handlePreflight } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  try {
    const pool = getPool();
    await pool.query('SELECT 1');
    res.status(200).json({
      success: true,
      message: 'SPORTS EQUIPMENT Vercel API & Cloud Database connected.',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: `Database connection failed: ${err.message}`,
    });
  }
}
