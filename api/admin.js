// Password-protected view of registrations: /api/admin?key=ADMIN_KEY  (add &format=csv to download)
import { list, get } from '@vercel/blob';
import { ACCESS, adminOk, esc, storeReady } from './_lib.js';

async function readJson(pathname) {
  const r = await get(pathname, { access: ACCESS, useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return JSON.parse(await new Response(r.stream).text());
}

export default async function handler(req, res) {
  const { key, format, file } = req.query || {};
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (!process.env.ADMIN_KEY) return res.status(503).send('Set the ADMIN_KEY environment variable in Vercel to use this page.');
  if (!adminOk(key)) return res.status(401).send('Unauthorised.');
  if (!storeReady()) return res.status(503).send('Blob storage is not connected to this project yet.');

  if (file) {
    if (typeof file !== 'string' || !file.startsWith('certificates/')) return res.status(400).send('Bad file.');
    const r = await get(file, { access: ACCESS });
    if (!r || r.statusCode !== 200) return res.status(404).send('Not found.');
    res.setHeader('Content-Type', r.blob.contentType);
    res.setHeader('Content-Disposition', `inline; filename="${file.split('/').pop().replace(/"/g, '')}"`);
    return res.status(200).send(Buffer.from(await new Response(r.stream).arrayBuffer()));
  }

  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix: 'registrations/', cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  const rows = (await Promise.all(blobs.map(b => readJson(b.pathname).catch(() => null))))
    .filter(Boolean).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  const cols = [
    ['Reference', r => r.reference], ['Submitted', r => r.submittedAt.replace('T', ' ').slice(0, 16)],
    ['Organisation', r => r.organisation], ['Registration date', r => r.registrationDate],
    ['Registration type', r => r.registrationType === 'Others' ? `Others: ${r.registrationTypeOther}` : r.registrationType],
    ['Office address', r => r.officeAddress],
    ['Areas of operation', r => r.areas.map(a => a === 'Other' ? `Other: ${r.areaOther}` : a).join('; ')],
    ['Leader', r => r.leaderName], ['Leader designation', r => r.leaderDesignation],
    ['Contact person', r => r.contactName || 'Same as leader'], ['Phone', r => r.phone], ['Email', r => r.email],
    ['Board of Trustees', r => r.hasBoard]
  ];

  if (format === 'csv') {
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [cols.map(c => q(c[0])).join(',') + ',"Certificate"',
      ...rows.map(r => cols.map(c => q(c[1](r))).join(',') + ',' + q(r.certificateName))].join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="csokt-registrations.csv"');
    return res.status(200).send('﻿' + csv);
  }

  const k = encodeURIComponent(key);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(200).send(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>CSOKT registrations</title>
<style>body{font:15px/1.5 system-ui,sans-serif;margin:0;color:#0f2a1c;background:#f5fbf7}header{background:#008751;color:#fff;padding:18px 24px;display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center}h1{font-size:20px;margin:0}a.btn{background:#fff;color:#00593a;padding:10px 16px;border-radius:999px;text-decoration:none;font-weight:700}.wrap{padding:20px 24px;overflow-x:auto}table{border-collapse:collapse;background:#fff;min-width:1200px}th,td{border:1px solid #d6eadf;padding:8px 10px;text-align:left;vertical-align:top}th{background:#eef8f2;position:sticky;top:0}td a{color:#008751;font-weight:600}</style></head><body>
<header><h1>Membership registrations (${rows.length})</h1><a class="btn" href="?key=${k}&format=csv">Download CSV</a></header>
<div class="wrap">${rows.length ? `<table><thead><tr>${cols.map(c => `<th>${esc(c[0])}</th>`).join('')}<th>Certificate</th></tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c => `<td>${esc(c[1](r))}</td>`).join('')}<td><a href="?key=${k}&file=${encodeURIComponent(r.certificatePath)}" target="_blank" rel="noopener">${esc(r.certificateName || 'View')}</a></td></tr>`).join('')}</tbody></table>` : '<p>No registrations yet.</p>'}</div></body></html>`);
}
