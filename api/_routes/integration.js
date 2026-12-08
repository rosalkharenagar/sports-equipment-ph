import crypto from 'crypto';
import { getPool } from '../_lib/db.js';
import { handlePreflight } from '../_lib/helpers.js';

const ROLE_DEPARTMENTS = {
  admin: 'Administration',
  manager: 'Store Management',
  staff: 'Store Operations',
};

const ACTIVE_ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Preparing',
  'Ready for Pickup',
  'Out for Delivery',
];

function extractPresentedToken(req) {
  const auth = String(req.headers.authorization || '').trim();
  if (auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  const apiKey = req.headers['x-api-key'];
  if (typeof apiKey === 'string' && apiKey.trim()) {
    return apiKey.trim();
  }
  return '';
}

function isTokenValid(presented, expected) {
  if (!presented || !expected) return false;
  const a = Buffer.from(presented, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function extractLocation(address) {
  const raw = String(address || '').trim();
  const lower = raw.toLowerCase();

  const cityPatterns = [
    ['Quezon City', 'NCR'],
    ['Manila', 'NCR'],
    ['Makati', 'NCR'],
    ['Pasig', 'NCR'],
    ['Marikina', 'NCR'],
    ['Taguig', 'NCR'],
    ['Mandaluyong', 'NCR'],
    ['Caloocan', 'NCR'],
    ['Paranaque', 'NCR'],
    ['Las Pinas', 'NCR'],
    ['Pasay', 'NCR'],
    ['Cebu City', 'Region VII'],
    ['Cebu', 'Region VII'],
    ['Mandaue', 'Region VII'],
    ['Bacolod City', 'Region VI'],
    ['Bacolod', 'Region VI'],
    ['Davao City', 'Region XI'],
    ['Davao', 'Region XI'],
    ['Angeles City', 'Region III'],
    ['Iloilo City', 'Region VI'],
    ['Baguio City', 'CAR'],
  ];

  for (const [city, region] of cityPatterns) {
    if (lower.includes(city.toLowerCase())) {
      return { city, region };
    }
  }

  const parts = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const city = parts.length ? parts[parts.length - 1] : 'Manila';
  return { city, region: 'Philippines' };
}

function formatDateYmd(value) {
  if (!value) return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date());
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(d);
}

async function handleHealth(pool, res) {
  await pool.query('SELECT 1');
  return res.status(200).json({ ok: true });
}

async function handleProducts(pool, res) {
  const [rows] = await pool.query(
    `SELECT p.product_code, p.name, c.name AS category, p.price, p.status
     FROM products p
     INNER JOIN categories c ON p.category_id = c.id
     ORDER BY p.id ASC`
  );
  const data = rows.map((row) => ({
    sku: row.product_code,
    name: row.name,
    category: row.category,
    item_type: 'product',
    unit_price: Number(row.price),
    unit_cost: 0,
    status: String(row.status || 'Active').toLowerCase(),
  }));
  return res.status(200).json({ ok: true, data });
}

async function handleStaff(pool, res) {
  const [rows] = await pool.query(
    `SELECT u.full_name, u.email, r.name AS role, u.is_active
     FROM users u
     INNER JOIN roles r ON u.role_id = r.id
     WHERE r.name IN ('admin', 'manager', 'staff')
     ORDER BY u.id ASC`
  );
  const data = rows.map((row) => ({
    full_name: row.full_name,
    email: row.email,
    role: row.role,
    department: ROLE_DEPARTMENTS[row.role] || 'Operations',
    status: Number(row.is_active) ? 'active' : 'inactive',
  }));
  return res.status(200).json({ ok: true, data });
}

async function handleCustomers(pool, res) {
  const [rows] = await pool.query(
    `SELECT c.full_name, c.email, c.contact_number, c.delivery_address,
            COUNT(o.id) AS total_orders
     FROM customers c
     LEFT JOIN orders o ON o.customer_id = c.id AND o.order_status <> 'Cancelled'
     GROUP BY c.id, c.full_name, c.email, c.contact_number, c.delivery_address
     ORDER BY c.id ASC`
  );
  const data = rows.map((row) => {
    const loc = extractLocation(row.delivery_address);
    return {
      full_name: row.full_name,
      email: row.email,
      phone: row.contact_number,
      segment: Number(row.total_orders) >= 2 ? 'Repeat' : 'Retail',
      region: loc.region,
      city: loc.city,
    };
  });
  return res.status(200).json({ ok: true, data });
}

async function handleInventory(pool, res) {
  const placeholders = ACTIVE_ORDER_STATUSES.map(() => '?').join(', ');
  const [rows] = await pool.query(
    `SELECT p.product_code, p.batch_number, p.name, p.quantity_on_hand, p.reorder_level, p.unit,
            COALESCE(SUM(CASE WHEN o.order_status IN (${placeholders}) THEN oi.quantity ELSE 0 END), 0) AS reserved_qty
     FROM products p
     LEFT JOIN order_items oi ON oi.product_id = p.id
     LEFT JOIN orders o ON o.id = oi.order_id
     GROUP BY p.id, p.product_code, p.batch_number, p.name, p.quantity_on_hand, p.reorder_level, p.unit
     ORDER BY p.id ASC`,
    ACTIVE_ORDER_STATUSES
  );
  const data = rows.map((row) => ({
    resource_code: row.batch_number || `INV-${row.product_code}`,
    sku: row.product_code,
    resource_name: row.name,
    resource_type: 'product',
    available_qty: Number(row.quantity_on_hand),
    reserved_qty: Number(row.reserved_qty || 0),
    reorder_level: Number(row.reorder_level),
    unit: row.unit,
    location: 'Manila Main Warehouse',
  }));
  return res.status(200).json({ ok: true, data });
}

async function handleTransactions(pool, res) {
  const [rows] = await pool.query(
    `SELECT t.transaction_code, t.transaction_date, t.payment_method, t.payment_status,
            o.fulfillment_type, o.delivery_address AS order_address, o.order_status,
            c.email AS customer_email, c.delivery_address AS customer_address,
            (SELECT COUNT(*) FROM orders o2 WHERE o2.customer_id = c.id AND o2.order_status <> 'Cancelled') AS customer_orders,
            oi.product_code AS sku, oi.quantity, oi.unit_price, oi.subtotal,
            cat.name AS category
     FROM transactions t
     INNER JOIN orders o ON t.order_id = o.id
     INNER JOIN order_items oi ON oi.order_id = o.id
     INNER JOIN products p ON oi.product_id = p.id
     INNER JOIN categories cat ON p.category_id = cat.id
     INNER JOIN customers c ON t.customer_id = c.id
     ORDER BY t.transaction_date DESC, t.id DESC, oi.id ASC`
  );
  const data = rows.map((row) => {
    const loc = extractLocation(row.order_address || row.customer_address);
    const netAmount = Number(row.subtotal);
    const status =
      row.order_status === 'Cancelled'
        ? 'cancelled'
        : String(row.payment_status || 'Paid').toLowerCase();

    return {
      tx_reference: `${row.transaction_code}-${row.sku}`,
      tx_date: formatDateYmd(row.transaction_date),
      sku: row.sku,
      customer_email: row.customer_email,
      category: row.category,
      item_type: 'product',
      customer_segment: Number(row.customer_orders) >= 2 ? 'Repeat' : 'Retail',
      region: loc.region,
      quantity: Number(row.quantity),
      unit_price: Number(row.unit_price),
      net_amount: netAmount,
      cost_amount: 0,
      profit_amount: netAmount,
      payment_method: row.payment_method,
      channel: row.fulfillment_type === 'Store Pickup' ? 'store_pickup' : 'online',
      status,
    };
  });
  return res.status(200).json({ ok: true, data });
}

const RESOURCE_HANDLERS = {
  health: handleHealth,
  products: handleProducts,
  staff: handleStaff,
  customers: handleCustomers,
  inventory: handleInventory,
  transactions: handleTransactions,
};

/**
 * Serves read-only integration JSON endpoints for JO Company Superadmin under
 * /api/integration/{health,products,staff,customers,inventory,transactions}.
 */
export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed. Only GET is supported.' });
  }

  const resource = String(req.query.resource || 'health')
    .trim()
    .toLowerCase()
    .replace(/\.js$/, '');

  const expectedToken = String(process.env.INTEGRATION_API_KEY || '').trim();
  const presentedToken = extractPresentedToken(req);

  if (resource !== 'health' || presentedToken) {
    if (!expectedToken) {
      return res.status(503).json({ ok: false, error: 'Integration API key is not configured.' });
    }
    if (!isTokenValid(presentedToken, expectedToken)) {
      return res.status(401).json({ ok: false, error: 'Unauthorized. Valid Bearer token or X-API-Key required.' });
    }
  }

  const fn = RESOURCE_HANDLERS[resource];
  if (!fn) {
    return res.status(404).json({ ok: false, error: `Unknown integration endpoint: ${resource}` });
  }

  try {
    const pool = getPool();
    return await fn(pool, res);
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
}
