import { handlePreflight, parseJsonBody, requireRoles } from '../_lib/helpers.js';

/**
 * Vercel serverless functions have a read-only filesystem, so uploaded product
 * images are accepted as base64 Data URLs and stored directly in the DB.
 */
export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  const user = await requireRoles(req, res, ['admin', 'manager', 'staff']);
  if (!user) return;
  if (req.method !== 'POST') return res.status(405).json({ success: false, message: 'POST required.' });

  const body = await parseJsonBody(req);
  const dataUrl = String(body.dataUrl || '').trim();
  if (!dataUrl.startsWith('data:image/')) {
    return res.status(422).json({ success: false, message: 'Valid image data URL required.' });
  }
  return res.status(200).json({ success: true, imageUrl: dataUrl });
}
