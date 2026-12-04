// Issues a short-lived token so the browser can upload a certificate straight to Vercel Blob.
import { handleUpload } from '@vercel/blob/client';
import { FILE_TYPES, MAX_FILE, storeReady } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!storeReady()) return res.status(503).json({ error: 'Registration storage is not set up yet. Please try again later.' });
  try {
    const json = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async pathname => {
        if (!/^certificates\/[\w.-]{1,160}$/.test(pathname)) throw new Error('Invalid file name.');
        return { allowedContentTypes: FILE_TYPES, maximumSizeInBytes: MAX_FILE, addRandomSuffix: true };
      },
      onUploadCompleted: async () => {}
    });
    res.status(200).json(json);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Upload could not be authorised.' });
  }
}
