// Saves a membership registration as a private JSON record in Vercel Blob.
import { put, head } from '@vercel/blob';
import { randomBytes } from 'node:crypto';
import { ACCESS, MAX_FILE, storeReady, validate } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!storeReady()) return res.status(503).json({ error: 'Registration storage is not set up yet. Please try again later.' });
  const body = typeof req.body === 'string' ? safeParse(req.body) : req.body || {};
  if (body.website) return res.status(200).json({ ok: true, reference: 'CSOKT' }); // honeypot
  const { data, errors } = validate(body);
  if (errors) return res.status(422).json({ error: 'Please correct the highlighted fields.', fields: errors });
  try {
    const file = await head(data.certificatePath);
    if (file.size > MAX_FILE) return res.status(422).json({ error: 'The certificate is larger than 5 MB.', fields: { certificate: 'File is larger than 5 MB.' } });
    data.certificateUrl = file.url;
    data.certificateSize = file.size;
  } catch {
    return res.status(422).json({ error: 'The certificate upload was not found. Please upload it again.', fields: { certificate: 'Upload the certificate again.' } });
  }
  const now = new Date();
  const stamp = now.toISOString().slice(0, 10).replace(/-/g, '');
  const reference = `CSOKT-${stamp}-${randomBytes(3).toString('hex').toUpperCase()}`;
  const record = { reference, submittedAt: now.toISOString(), status: 'Pending review', ...data };
  const slug = data.organisation.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'org';
  try {
    await put(`registrations/${now.toISOString().replace(/[:.]/g, '-')}-${slug}.json`, JSON.stringify(record, null, 2), {
      access: ACCESS, contentType: 'application/json', addRandomSuffix: true
    });
  } catch (err) {
    return res.status(500).json({ error: 'We could not save your registration. Please try again.' });
  }
  res.status(200).json({ ok: true, reference });
}

function safeParse(s) { try { return JSON.parse(s); } catch { return {}; } }
