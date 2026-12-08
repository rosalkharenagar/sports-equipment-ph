import { getPool } from '../_lib/db.js';
import { computeStockStatus, handlePreflight, parseJsonBody, requireRoles } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const pool = getPool();

  try {
    if (req.method === 'GET') {
      const id = Number(req.query.id || 0);
      if (id > 0) {
        const [rows] = await pool.query(
          `SELECT p.*, c.name AS category_name, c.slug AS category_slug
           FROM products p INNER JOIN categories c ON p.category_id = c.id
           WHERE p.id = ? LIMIT 1`,
          [id]
        );
        const product = rows[0];
        if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });
        product.stock_status = computeStockStatus(product.quantity_on_hand, product.reorder_level);
        return res.status(200).json({ success: true, product });
      }

      const search = String(req.query.search || '').trim();
      const categoryId = Number(req.query.categoryId || 0);
      const stockStatus = String(req.query.stockStatus || '').trim();
      const sort = String(req.query.sort || 'id_asc');
      const activeOnly = req.query.activeOnly === '1';

      const where = [];
      const params = [];
      if (activeOnly) where.push("p.status = 'Active'");
      if (search) {
        where.push('(p.name LIKE ? OR p.product_code LIKE ? OR c.name LIKE ?)');
        const like = `%${search}%`;
        params.push(like, like, like);
      }
      if (categoryId > 0) {
        where.push('p.category_id = ?');
        params.push(categoryId);
      }

      const sortMap = {
        name_asc: 'p.name ASC',
        price_asc: 'p.price ASC',
        price_desc: 'p.price DESC',
        stock_asc: 'p.quantity_on_hand ASC',
        stock_desc: 'p.quantity_on_hand DESC',
      };
      const orderSql = sortMap[sort] || 'p.id ASC';

      let sql = `SELECT p.*, c.name AS category_name, c.slug AS category_slug
                 FROM products p INNER JOIN categories c ON p.category_id = c.id`;
      if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
      sql += ` ORDER BY ${orderSql}`;

      const [rows] = await pool.query(sql, params);
      const products = [];
      for (const row of rows) {
        const label = computeStockStatus(row.quantity_on_hand, row.reorder_level);
        row.stock_status = label;
        if (stockStatus && stockStatus.toLowerCase() !== label.toLowerCase()) continue;
        products.push(row);
      }
      return res.status(200).json({ success: true, products });
    }

    if (req.method === 'POST') {
      const user = await requireRoles(req, res, ['admin', 'manager', 'staff']);
      if (!user) return;
      const body = await parseJsonBody(req);
      const productCode = String(body.product_code || '').trim().toUpperCase();
      const name = String(body.name || '').trim();
      const categoryId = Number(body.category_id || 0);
      const description = String(body.description || '').trim();
      const imageUrl = String(body.image_url || 'images/products/basketball.jpg').trim();
      const unit = String(body.unit || 'piece').trim();
      const price = Number(body.price || 0);
      const qty = Math.max(0, Number(body.quantity_on_hand || 0));
      const reorderLevel = Math.max(0, Number(body.reorder_level || 5));
      const batchNumber = String(body.batch_number || '').trim() || null;
      const expirationDate = String(body.expiration_date || '').trim() || null;
      const status = body.status === 'Inactive' ? 'Inactive' : 'Active';

      if (!productCode || !name || categoryId <= 0 || price <= 0) {
        return res.status(422).json({ success: false, message: 'Product ID, name, category, and positive price are required.' });
      }

      const [dup] = await pool.query('SELECT id FROM products WHERE product_code = ? LIMIT 1', [productCode]);
      if (dup.length) return res.status(409).json({ success: false, message: 'Product ID already exists.' });

      const [ins] = await pool.query(
        `INSERT INTO products (product_code, category_id, name, description, image_url, unit, price, quantity_on_hand, reorder_level, batch_number, expiration_date, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [productCode, categoryId, name, description, imageUrl, unit, price, qty, reorderLevel, batchNumber, expirationDate, status]
      );
      if (qty > 0) {
        await pool.query(
          `INSERT INTO stock_movements (product_id, movement_type, quantity_change, previous_qty, new_qty, reference_code, notes, performed_by)
           VALUES (?, 'Stock In', ?, 0, ?, ?, 'Initial stock on product creation', ?)`,
          [ins.insertId, qty, qty, productCode, user.id]
        );
      }
      return res.status(201).json({ success: true, message: 'Product added successfully.', id: ins.insertId });
    }

    if (req.method === 'PUT') {
      const user = await requireRoles(req, res, ['admin', 'manager', 'staff']);
      if (!user) return;
      const body = await parseJsonBody(req);
      const id = Number(body.id || req.query.id || 0);
      if (id <= 0) return res.status(422).json({ success: false, message: 'Product ID required.' });

      const [[existing]] = await pool.query('SELECT * FROM products WHERE id = ? LIMIT 1', [id]);
      if (!existing) return res.status(404).json({ success: false, message: 'Product not found.' });

      const productCode = String(body.product_code ?? existing.product_code).trim().toUpperCase();
      const name = String(body.name ?? existing.name).trim();
      const categoryId = Number(body.category_id ?? existing.category_id);
      const description = String(body.description ?? existing.description).trim();
      const imageUrl = String(body.image_url ?? existing.image_url).trim();
      const unit = String(body.unit ?? existing.unit).trim();
      const price = Number(body.price ?? existing.price);
      const newQty = Math.max(0, Number(body.quantity_on_hand ?? existing.quantity_on_hand));
      const reorderLevel = Math.max(0, Number(body.reorder_level ?? existing.reorder_level));
      const batchNumber = body.batch_number !== undefined ? String(body.batch_number || '').trim() || null : existing.batch_number;
      const expirationDate = body.expiration_date !== undefined ? String(body.expiration_date || '').trim() || null : existing.expiration_date;
      const status = (body.status ?? existing.status) === 'Inactive' ? 'Inactive' : 'Active';

      const [dup] = await pool.query('SELECT id FROM products WHERE product_code = ? AND id <> ? LIMIT 1', [productCode, id]);
      if (dup.length) return res.status(409).json({ success: false, message: 'Another product already uses this Product ID.' });

      await pool.query(
        `UPDATE products
         SET product_code = ?, category_id = ?, name = ?, description = ?, image_url = ?, unit = ?,
             price = ?, quantity_on_hand = ?, reorder_level = ?, batch_number = ?, expiration_date = ?, status = ?
         WHERE id = ?`,
        [productCode, categoryId, name, description, imageUrl, unit, price, newQty, reorderLevel, batchNumber, expirationDate, status, id]
      );

      if (newQty !== Number(existing.quantity_on_hand)) {
        const diff = newQty - Number(existing.quantity_on_hand);
        await pool.query(
          `INSERT INTO stock_movements (product_id, movement_type, quantity_change, previous_qty, new_qty, reference_code, notes, performed_by)
           VALUES (?, 'Adjustment', ?, ?, ?, ?, 'Quantity adjusted from product editor', ?)`,
          [id, diff, existing.quantity_on_hand, newQty, productCode, user.id]
        );
      }
      return res.status(200).json({ success: true, message: 'Product updated successfully.' });
    }

    if (req.method === 'DELETE') {
      const user = await requireRoles(req, res, ['admin', 'manager']);
      if (!user) return;
      const id = Number(req.query.id || 0);
      const [[ref]] = await pool.query('SELECT COUNT(*) AS cnt FROM order_items WHERE product_id = ?', [id]);
      if (Number(ref.cnt) > 0) {
        await pool.query("UPDATE products SET status = 'Inactive' WHERE id = ?", [id]);
        return res.status(200).json({ success: true, message: 'Product has existing order history, so it was marked Inactive.' });
      }
      await pool.query('DELETE FROM products WHERE id = ?', [id]);
      return res.status(200).json({ success: true, message: 'Product deleted successfully.' });
    }

    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
