import { getPool } from '../_lib/db.js';
import { handlePreflight, parseJsonBody, requireRoles } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const pool = getPool();

  try {
    if (req.method === 'GET') {
      const [rows] = await pool.query('SELECT setting_key, setting_value FROM system_settings');
      const settings = {};
      for (const row of rows) settings[row.setting_key] = row.setting_value;
      return res.status(200).json({ success: true, settings });
    }

    if (req.method === 'PUT') {
      const user = await requireRoles(req, res, ['admin', 'manager']);
      if (!user) return;
      const body = await parseJsonBody(req);
      const settings = body.settings || body;
      for (const [key, value] of Object.entries(settings)) {
        if (!key) continue;
        await pool.query(
          `INSERT INTO system_settings (setting_key, setting_value, setting_group)
           VALUES (?, ?, 'general') ON CONFLICT (setting_key) DO UPDATE SET setting_value = EXCLUDED.setting_value`,
          [key, String(value)]
        );
      }
      return res.status(200).json({ success: true, message: 'Settings saved successfully.' });
    }

    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
