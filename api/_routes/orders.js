import { getPool } from '../_lib/db.js';
import { handlePreflight, parseJsonBody, requireAuth, requireRoles } from '../_lib/helpers.js';

async function fetchOrderWithItems(pool, orderId) {
  const [rows] = await pool.query(
    `SELECT o.*, c.customer_code, c.full_name AS customer_name, c.email AS customer_email
     FROM orders o INNER JOIN customers c ON o.customer_id = c.id
     WHERE o.id = ? LIMIT 1`,
    [orderId]
  );
  const order = rows[0];
  if (!order) return null;
  const [items] = await pool.query(
    `SELECT oi.*, p.image_url FROM order_items oi LEFT JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?`,
    [orderId]
  );
  order.items = items;
  const [txns] = await pool.query('SELECT * FROM transactions WHERE order_id = ? LIMIT 1', [orderId]);
  order.transaction = txns[0] || null;
  return order;
}

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const pool = getPool();

  try {
    if (req.method === 'GET') {
      const user = await requireAuth(req, res);
      if (!user) return;
      const isStaffOrAdmin = ['admin', 'manager', 'staff'].includes(user.role);
      const id = Number(req.query.id || 0);

      if (id > 0) {
        const order = await fetchOrderWithItems(pool, id);
        if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
        if (!isStaffOrAdmin && Number(order.customer_id) !== Number(user.customer_id)) {
          return res.status(403).json({ success: false, message: 'Access denied to this order.' });
        }
        return res.status(200).json({ success: true, order });
      }

      const where = [];
      const params = [];
      if (!isStaffOrAdmin) {
        if (!user.customer_id) return res.status(200).json({ success: true, orders: [] });
        where.push('o.customer_id = ?');
        params.push(Number(user.customer_id));
      }

      const search = String(req.query.search || '').trim();
      const orderStatus = String(req.query.orderStatus || '').trim();
      const paymentStatus = String(req.query.paymentStatus || '').trim();
      const date = String(req.query.date || '').trim();

      if (search) {
        where.push('(o.order_code LIKE ? OR c.full_name LIKE ? OR o.contact_number LIKE ?)');
        const like = `%${search}%`;
        params.push(like, like, like);
      }
      if (orderStatus) {
        where.push('o.order_status = ?');
        params.push(orderStatus);
      }
      if (paymentStatus) {
        where.push('o.payment_status = ?');
        params.push(paymentStatus);
      }
      if (date) {
        where.push('o.created_at::date = ?');
        params.push(date);
      }

      let sql = `SELECT o.*, c.customer_code, c.full_name AS customer_name, c.email AS customer_email,
                        (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id) AS total_items
                 FROM orders o INNER JOIN customers c ON o.customer_id = c.id`;
      if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
      sql += ' ORDER BY o.created_at DESC, o.id DESC';
      const [orders] = await pool.query(sql, params);
      return res.status(200).json({ success: true, orders });
    }

    if (req.method === 'POST') {
      const user = await requireAuth(req, res);
      if (!user) return;
      const body = await parseJsonBody(req);
      const items = Array.isArray(body.items) ? body.items : [];
      const fullName = String(body.fullName || user.full_name).trim();
      const contactNumber = String(body.contactNumber || user.phone || '').trim();
      const fulfillmentType = body.fulfillmentType === 'Store Pickup' ? 'Store Pickup' : 'Delivery';
      const deliveryAddress = String(
        body.deliveryAddress || (fulfillmentType === 'Store Pickup' ? 'Store Pickup - Main Branch' : '')
      ).trim();
      const allowedPayments = ['Cash on Delivery', 'Cash on Pickup', 'GCash', 'Maya', 'Bank Transfer'];
      const paymentMethod = allowedPayments.includes(body.paymentMethod) ? body.paymentMethod : 'Cash on Delivery';
      const notes = String(body.notes || '').trim();

      if (!items.length) return res.status(422).json({ success: false, message: 'Your cart is empty.' });
      if (!fullName || !contactNumber || (fulfillmentType === 'Delivery' && !deliveryAddress)) {
        return res.status(422).json({ success: false, message: 'Full name, contact number, and delivery address are required.' });
      }

      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();

        let customerId = Number(user.customer_id || 0);
        if (customerId <= 0) {
          const [cRows] = await conn.query('SELECT id FROM customers WHERE user_id = ? LIMIT 1', [user.id]);
          if (cRows.length) customerId = cRows[0].id;
          else {
            const code = `CUST-${String(user.id).padStart(3, '0')}`;
            const [cIns] = await conn.query(
              'INSERT INTO customers (user_id, customer_code, full_name, email, contact_number, delivery_address) VALUES (?, ?, ?, ?, ?, ?)',
              [user.id, code, fullName, user.email, contactNumber, deliveryAddress]
            );
            customerId = cIns.insertId;
          }
        } else {
          await conn.query('UPDATE customers SET full_name = ?, contact_number = ?, delivery_address = ? WHERE id = ?', [
            fullName,
            contactNumber,
            deliveryAddress,
            customerId,
          ]);
        }

        const [feeRows] = await conn.query(
          "SELECT setting_value FROM system_settings WHERE setting_key = 'default_delivery_fee' LIMIT 1"
        );
        const deliveryFee = fulfillmentType === 'Delivery' ? Number(feeRows[0]?.setting_value || 100) : 0;

        let subtotal = 0;
        const verifiedItems = [];
        for (const entry of items) {
          const pid = Number(entry.productId || 0);
          const qty = Number(entry.quantity || 0);
          if (pid <= 0 || qty <= 0) throw new Error('Invalid product or quantity in cart.');

          const [pRows] = await conn.query("SELECT * FROM products WHERE id = ? AND status = 'Active' FOR UPDATE", [pid]);
          const prod = pRows[0];
          if (!prod) throw new Error('One of the selected products is no longer available.');
          if (Number(prod.quantity_on_hand) < qty) {
            throw new Error(`Insufficient stock for ${prod.name} (Available: ${prod.quantity_on_hand}).`);
          }
          const lineSub = Number((Number(prod.price) * qty).toFixed(2));
          subtotal += lineSub;
          verifiedItems.push({ product: prod, quantity: qty, subtotal: lineSub });
        }

        const totalAmount = Number((subtotal + deliveryFee).toFixed(2));
        const [[nextRow]] = await conn.query('SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM orders');
        const orderCode = `SE-2026-${String(nextRow.next_id).padStart(4, '0')}`;
        const paymentStatus = ['GCash', 'Maya'].includes(paymentMethod) ? 'Paid' : 'Unpaid';

        const [oIns] = await conn.query(
          `INSERT INTO orders (order_code, customer_id, fulfillment_type, delivery_address, contact_number,
                               subtotal, delivery_fee, total_amount, payment_method, payment_status, order_status, notes, stock_deducted)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?, 1)`,
          [orderCode, customerId, fulfillmentType, deliveryAddress, contactNumber, subtotal, deliveryFee, totalAmount, paymentMethod, paymentStatus, notes]
        );
        const orderId = oIns.insertId;

        for (const vi of verifiedItems) {
          const p = vi.product;
          const prevQty = Number(p.quantity_on_hand);
          const newQty = prevQty - vi.quantity;
          await conn.query(
            'INSERT INTO order_items (order_id, product_id, product_name, product_code, unit, quantity, unit_price, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [orderId, p.id, p.name, p.product_code, p.unit, vi.quantity, p.price, vi.subtotal]
          );
          await conn.query('UPDATE products SET quantity_on_hand = ? WHERE id = ?', [newQty, p.id]);
          await conn.query(
            `INSERT INTO stock_movements (product_id, movement_type, quantity_change, previous_qty, new_qty, reference_code, notes, performed_by)
             VALUES (?, 'Order Deduction', ?, ?, ?, ?, ?, ?)`,
            [p.id, -vi.quantity, prevQty, newQty, orderCode, `Order placed by ${fullName}`, user.id]
          );
        }

        const txnCode = `TXN-2026-${String(nextRow.next_id).padStart(4, '0')}`;
        await conn.query(
          `INSERT INTO transactions (transaction_code, order_id, customer_id, payment_method, subtotal, delivery_fee, total_amount, payment_status, recorded_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [txnCode, orderId, customerId, paymentMethod, subtotal, deliveryFee, totalAmount, paymentStatus, user.id]
        );

        await conn.commit();
        const created = await fetchOrderWithItems(pool, orderId);
        return res.status(201).json({
          success: true,
          message: `Thank you, ${fullName}! Thank you for choosing SPORTS EQUIPMENT!`,
          order: created,
        });
      } catch (err) {
        await conn.rollback();
        return res.status(400).json({ success: false, message: err.message });
      } finally {
        conn.release();
      }
    }

    if (req.method === 'PUT') {
      const user = await requireRoles(req, res, ['admin', 'manager', 'staff']);
      if (!user) return;
      const body = await parseJsonBody(req);
      const id = Number(body.id || 0);
      if (id <= 0) return res.status(422).json({ success: false, message: 'Order ID required.' });

      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const [[order]] = await conn.query('SELECT * FROM orders WHERE id = ? FOR UPDATE', [id]);
        if (!order) throw new Error('Order not found.');

        const newOrderStatus = String(body.order_status ?? order.order_status).trim();
        let newPaymentStatus = String(body.payment_status ?? order.payment_status).trim();
        let stockDeducted = Number(order.stock_deducted);

        if (newOrderStatus === 'Cancelled' && stockDeducted === 1) {
          const [items] = await conn.query('SELECT * FROM order_items WHERE order_id = ?', [id]);
          for (const item of items) {
            const [[p]] = await conn.query('SELECT quantity_on_hand FROM products WHERE id = ? FOR UPDATE', [item.product_id]);
            const prevQty = Number(p.quantity_on_hand);
            const newQty = prevQty + Number(item.quantity);
            await conn.query('UPDATE products SET quantity_on_hand = ? WHERE id = ?', [newQty, item.product_id]);
            await conn.query(
              `INSERT INTO stock_movements (product_id, movement_type, quantity_change, previous_qty, new_qty, reference_code, notes, performed_by)
               VALUES (?, 'Order Restock', ?, ?, ?, ?, 'Order cancelled - stock returned', ?)`,
              [item.product_id, item.quantity, prevQty, newQty, order.order_code, user.id]
            );
          }
          stockDeducted = 0;
          if (newPaymentStatus === 'Paid') newPaymentStatus = 'Refunded';
        } else if (order.order_status === 'Cancelled' && newOrderStatus !== 'Cancelled' && stockDeducted === 0) {
          const [items] = await conn.query('SELECT * FROM order_items WHERE order_id = ?', [id]);
          for (const item of items) {
            const [[p]] = await conn.query('SELECT quantity_on_hand, name FROM products WHERE id = ? FOR UPDATE', [item.product_id]);
            const prevQty = Number(p.quantity_on_hand);
            if (prevQty < Number(item.quantity)) throw new Error(`Insufficient stock to reopen order for ${p.name}.`);
            const newQty = prevQty - Number(item.quantity);
            await conn.query('UPDATE products SET quantity_on_hand = ? WHERE id = ?', [newQty, item.product_id]);
            await conn.query(
              `INSERT INTO stock_movements (product_id, movement_type, quantity_change, previous_qty, new_qty, reference_code, notes, performed_by)
               VALUES (?, 'Order Deduction', ?, ?, ?, ?, 'Order reopened - stock deducted', ?)`,
              [item.product_id, -item.quantity, prevQty, newQty, order.order_code, user.id]
            );
          }
          stockDeducted = 1;
        }

        await conn.query('UPDATE orders SET order_status = ?, payment_status = ?, stock_deducted = ? WHERE id = ?', [
          newOrderStatus,
          newPaymentStatus,
          stockDeducted,
          id,
        ]);
        await conn.query('UPDATE transactions SET payment_status = ? WHERE order_id = ?', [newPaymentStatus, id]);

        await conn.commit();
        return res.status(200).json({
          success: true,
          message: `Order ${order.order_code} updated to ${newOrderStatus}.`,
          order: await fetchOrderWithItems(pool, id),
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
