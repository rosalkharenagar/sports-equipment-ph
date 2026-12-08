import { getPool } from '../_lib/db.js';
import { handlePreflight, parseJsonBody, requireRoles, slugify } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const pool = getPool();

  try {
    if (req.method === 'GET') {
      const search = String(req.query.search || '').trim();
      let sql = `SELECT c.*, COUNT(p.id) AS product_count
                 FROM categories c LEFT JOIN products p ON p.category_id = c.id`;
      const params = [];
      if (search) {
        sql += ' WHERE c.name LIKE ? OR c.description LIKE ?';
        params.push(`%${search}%`, `%${search}%`);
      }
      sql += ' GROUP BY c.id ORDER BY c.id ASC';
      const [categories] = await pool.query(sql, params);
      return res.status(200).json({ success: true, categories });
    }

    if (req.method === 'POST') {
      const user = await requireRoles(req, res, ['admin', 'manager']);
      if (!user) return;
      const body = await parseJsonBody(req);
      const name = String(body.name || '').trim();
      const description = String(body.description || '').trim();
      const status = body.status === 'Inactive' ? 'Inactive' : 'Active';
      if (!name) return res.status(422).json({ success: false, message: 'Category name is required.' });

      const [dup] = await pool.query('SELECT id FROM categories WHERE LOWER(name) = LOWER(?) LIMIT 1', [name]);
      if (dup.length) return res.status(409).json({ success: false, message: 'Category name already exists.' });

      const [ins] = await pool.query('INSERT INTO categories (name, slug, description, status) VALUES (?, ?, ?, ?)', [
        name,
        slugify(name),
        description,
        status,
      ]);
      return res.status(201).json({ success: true, message: 'Category added successfully.', id: ins.insertId });
    }

    if (req.method === 'PUT') {
      const user = await requireRoles(req, res, ['admin', 'manager']);
      if (!user) return;
      const body = await parseJsonBody(req);
      const id = Number(body.id || 0);
      const name = String(body.name || '').trim();
      const description = String(body.description || '').trim();
      const status = body.status === 'Inactive' ? 'Inactive' : 'Active';
      if (id <= 0 || !name) return res.status(422).json({ success: false, message: 'Category ID and name are required.' });

      const [dup] = await pool.query('SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id <> ? LIMIT 1', [name, id]);
      if (dup.length) return res.status(409).json({ success: false, message: 'Another category already uses this name.' });

      await pool.query('UPDATE categories SET name = ?, slug = ?, description = ?, status = ? WHERE id = ?', [
        name,
        slugify(name),
        description,
        status,
        id,
      ]);
      return res.status(200).json({ success: true, message: 'Category updated successfully.' });
    }

    if (req.method === 'DELETE') {
      const user = await requireRoles(req, res, ['admin', 'manager']);
      if (!user) return;
      const id = Number(req.query.id || 0);
      const [[cnt]] = await pool.query('SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?', [id]);
      if (Number(cnt.cnt) > 0) {
        return res.status(400).json({
          success: false,
          message: `Cannot delete category because it still contains ${cnt.cnt} product(s). Reassign them first.`,
        });
      }
      await pool.query('DELETE FROM categories WHERE id = ?', [id]);
      return res.status(200).json({ success: true, message: 'Category deleted successfully.' });
    }

    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
