import health from './_routes/health.js';
import auth from './_routes/auth.js';
import products from './_routes/products.js';
import categories from './_routes/categories.js';
import customers from './_routes/customers.js';
import orders from './_routes/orders.js';
import transactions from './_routes/transactions.js';
import inventory from './_routes/inventory.js';
import users from './_routes/users.js';
import dashboard from './_routes/dashboard.js';
import reports from './_routes/reports.js';
import settings from './_routes/settings.js';
import suppliers from './_routes/suppliers.js';
import activity_logs from './_routes/activity_logs.js';
import ai_assistant from './_routes/ai_assistant.js';
import upload from './_routes/upload.js';
import integration from './_routes/integration.js';

const ROUTES = {
  health,
  auth,
  products,
  categories,
  customers,
  orders,
  transactions,
  inventory,
  users,
  dashboard,
  reports,
  settings,
  suppliers,
  activity_logs,
  ai_assistant,
  upload,
  integration,
};

export default async function handler(req, res) {
  const endpoint = String(req.query.endpoint || '').replace(/\.js$/, '');
  const fn = ROUTES[endpoint];
  if (!fn) {
    return res.status(404).json({ success: false, message: `Unknown API endpoint: ${endpoint}` });
  }
  return fn(req, res);
}
