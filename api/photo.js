import { requireAdmin } from '../server/admin.js';
import sharp from 'sharp';
import { driveCall, findDriveFabric, usingDrive } from '../server/drive.js';
import { HttpError } from '../server/http.js';

export default async function photo(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    if (!usingDrive()) throw new HttpError(404, 'Photo not found.');
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD');
      throw new HttpError(405, 'Method not allowed.');
    }
    const query = new URL(req.url, 'http://localhost').searchParams;
    const fabric = query.get('fabric') || '';
    const photo = query.get('photo') || '';
    const draft = query.get('draft') === '1';
    const width = query.get('width');
    if (!/^[a-z0-9-]{1,64}$/.test(fabric) || !/^[A-Za-z0-9_-]{10,160}$/.test(photo)) {
      throw new HttpError(404, 'Photo not found.');
    }
    if (draft) {
      await requireAdmin(req);
      if (!(await findDriveFabric(fabric))) throw new HttpError(404, 'Photo not found.');
    }
    const { image } = await driveCall('photo', { fabric, photo, draft });
    let bytes = Buffer.from(image, 'base64');
    if (!draft && ['320', '640'].includes(width)) {
      bytes = await sharp(bytes).resize({ width: Number(width), withoutEnlargement: true }).webp({ quality: 83 }).toBuffer();
    }
    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Content-Length', bytes.length);
    if (!draft) {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=60');
    }
    res.statusCode = 200;
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch (error) {
    res.statusCode = error instanceof HttpError ? error.status : 503;
    if (!(error instanceof HttpError)) console.error('Drive photo unavailable', error.name);
    res.end();
  }
}
