import { getPool } from '../_lib/db.js';
import { computeStockStatus, handlePreflight, parseJsonBody, requireRoles } from '../_lib/helpers.js';

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const user = await requireRoles(req, res, ['admin', 'manager', 'staff']);
  if (!user) return;
  const pool = getPool();

  try {
    if (req.method === 'GET') {
      const productId = Number(req.query.productId || 0);
      if (productId > 0) {
        const [movements] = await pool.query(
          `SELECT sm.*, u.full_name AS performer_name
           FROM stock_movements sm LEFT JOIN users u ON sm.performed_by = u.id
           WHERE sm.product_id = ? ORDER BY sm.created_at DESC, sm.id DESC LIMIT 50`,
          [productId]
        );
        return res.status(200).json({ success: true, movements });
      }

      const search = String(req.query.search || '').trim();
      const categoryId = Number(req.query.categoryId || 0);
      const stockStatus = String(req.query.stockStatus || '').trim();

      const where = [];
      const params = [];
      if (search) {
        where.push('(p.name LIKE ? OR p.product_code LIKE ? OR p.batch_number LIKE ?)');
        const like = `%${search}%`;
        params.push(like, like, like);
      }
      if (categoryId > 0) {
        where.push('p.category_id = ?');
        params.push(categoryId);
      }

      let sql = 'SELECT p.*, c.name AS category_name FROM products p INNER JOIN categories c ON p.category_id = c.id';
      if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
      sql += ' ORDER BY p.quantity_on_hand ASC, p.id ASC';
      const [rows] = await pool.query(sql, params);

      const inventory = [];
      for (const row of rows) {
        const label = computeStockStatus(row.quantity_on_hand, row.reorder_level);
        row.stock_status = label;
        if (stockStatus && stockStatus.toLowerCase() !== label.toLowerCase()) continue;
        inventory.push(row);
      }

      const [recentMovements] = await pool.query(
        `SELECT sm.*, p.name AS product_name, p.product_code, u.full_name AS performer_name
         FROM stock_movements sm
         INNER JOIN products p ON sm.product_id = p.id
         LEFT JOIN users u ON sm.performed_by = u.id
         ORDER BY sm.created_at DESC, sm.id DESC LIMIT 30`
      );
      return res.status(200).json({ success: true, inventory, recentMovements });
    }

    if (req.method === 'POST') {
      const body = await parseJsonBody(req);
      const productId = Number(body.product_id || 0);
      let movementType = String(body.movement_type || 'Stock In').trim();
      const quantity = Number(body.quantity || 0);
      const referenceCode = String(body.reference_code || '').trim() || null;
      const notes = String(body.notes || '').trim();
      if (productId <= 0 || quantity <= 0) {
        return res.status(422).json({ success: false, message: 'Product and positive quantity are required.' });
      }

      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const [[prod]] = await conn.query('SELECT * FROM products WHERE id = ? FOR UPDATE', [productId]);
        if (!prod) throw new Error('Product not found.');

        const prevQty = Number(prod.quantity_on_hand);
        let change = 0;
        let newQty = prevQty;
        if (movementType === 'Stock In') {
          change = quantity;
          newQty = prevQty + quantity;
        } else if (movementType === 'Stock Out') {
          if (prevQty < quantity) throw new Error(`Cannot deduct ${quantity}; only ${prevQty} in stock.`);
          change = -quantity;
          newQty = prevQty - quantity;
        } else {
          movementType = 'Adjustment';
          change = quantity - prevQty;
          newQty = quantity;
        }

        await conn.query('UPDATE products SET quantity_on_hand = ? WHERE id = ?', [newQty, productId]);
        await conn.query(
          `INSERT INTO stock_movements (product_id, movement_type, quantity_change, previous_qty, new_qty, reference_code, notes, performed_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [productId, movementType, change, prevQty, newQty, referenceCode, notes, user.id]
        );
        await conn.commit();
        return res.status(200).json({
          success: true,
          message: `Inventory updated for ${prod.name} (${prevQty} → ${newQty}).`,
          newQty,
          stockStatus: computeStockStatus(newQty, prod.reorder_level),
        });
      } catch (err) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: err.message });
      } finally {
        conn.release();
      }
    }

    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}
