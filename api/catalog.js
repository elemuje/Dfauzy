import { randomUUID } from 'node:crypto';
import { del, put } from '@vercel/blob';
import sharp from 'sharp';
import { readDetails } from '../server/catalog-details.js';
import { requireAdmin } from '../server/admin.js';
import { database } from '../server/db.js';
import { driveCall, findDriveFabric, usingDrive, withPhotoUrl } from '../server/drive.js';
import { allowedMethod, endpoint, HttpError, readJson, sameOrigin } from '../server/http.js';

const categoryFields = 'id, name, description, revision';
const fabricFields = 'id, category_id AS "categoryId", name, description, price_kobo AS "priceKobo", unit, image, published, tags, revision, details';

function field(value, label, max, required = true) {
  if (typeof value !== 'string' || value.trim().length > max || (required && !value.trim())) {
    throw new HttpError(400, label + ' must be ' + (required ? 'between 1 and ' : 'at most ') + max + ' characters.');
  }
  return value.trim();
}

function readRevision(body) {
  if (!Number.isSafeInteger(body.revision) || body.revision < 1) {
    throw new HttpError(400, 'Reload this record before making changes.');
  }
  return body.revision;
}

function readTags(value) {
  if (!Array.isArray(value) || value.length > 8) throw new HttpError(400, 'Enter up to eight tags.');
  const tags = new Map();
  for (const valueOfTag of value) {
    const tag = field(valueOfTag, 'Each tag', 30);
    if (tag.includes(',')) throw new HttpError(400, 'Separate tags with commas.');
    const key = tag.toLocaleLowerCase('en-NG');
    if (!tags.has(key)) tags.set(key, tag);
  }
  return [...tags.values()];
}

async function discardPhoto(url) {
  try {
    await del(url);
  } catch (error) {
    console.error('Fabric photo cleanup failed', error.code || error.name);
  }
}

async function preparePhoto(encodedPhoto) {
  if (typeof encodedPhoto !== 'string' || !encodedPhoto || encodedPhoto.length > 2_800_000) {
    throw new HttpError(400, 'Choose a fabric photo under 2 MB.');
  }
  let image;
  try {
    const source = sharp(Buffer.from(encodedPhoto, 'base64'), { limitInputPixels: 20_000_000 });
    const { format } = await source.metadata();
    if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error('Unsupported image');
    image = await source.rotate().resize({ width: 1500, height: 1500, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 86 }).toBuffer();
  } catch {
    throw new HttpError(400, 'Choose a valid JPEG, PNG or WebP fabric photo.');
  }
  return image;
}

export async function listCatalog(showDrafts) {
  if (usingDrive()) {
    const { categories, fabrics } = await driveCall('catalog', { showDrafts });
    return { categories, fabrics: fabrics.filter((fabric) => !fabric.deletedAt).map(withPhotoUrl) };
  }
  const sql = database();
  const [categories, fabrics] = await sql.transaction([
    sql.query('SELECT ' + categoryFields + ' FROM categories ORDER BY sort_order'),
    sql.query('SELECT ' + fabricFields + ' FROM fabrics' + (showDrafts ? '' : ' WHERE published') + ' ORDER BY created_at DESC'),
  ], { isolationLevel: 'RepeatableRead', readOnly: true });
  return { categories, fabrics };
}

async function saveCategory(body, id) {
  const name = field(body.name, 'Category name', 80);
  const description = field(body.description, 'Description', 200, false);
  const revision = id ? readRevision(body) : null;
  if (usingDrive()) {
    const item = await driveCall('saveCategory', { id: id || randomUUID(), revision, name, description });
    return { item };
  }
  const sql = database();
  try {
    const [item] = id
      ? await sql.query(
        'UPDATE categories SET name = $1, description = $2, revision = revision + 1 WHERE id = $3 AND revision = $4 RETURNING ' + categoryFields,
        [name, description, id, revision],
      )
      : await sql.query(
        'INSERT INTO categories (name, description, id) VALUES ($1, $2, $3) RETURNING ' + categoryFields,
        [name, description, randomUUID()],
      );
    if (!item) throw new HttpError(409, 'This category has changed. Reload the dashboard and try again.');
    return { item };
  } catch (error) {
    if (error.code === '23505') throw new HttpError(409, 'A category with this name already exists.');
    throw error;
  }
}

async function saveFabric(body, id) {
  const name = field(body.name, 'Fabric name', 100);
  const description = field(body.description, 'Description', 600, false);
  const categoryId = field(body.categoryId, 'Category', 64);
  const tags = readTags(body.tags ?? []);
  const unit = field(body.unit, 'Selling unit', 50);
  const details = body.details === undefined ? undefined : readDetails(body.details);
  const { priceKobo, published, photo } = body;
  if (priceKobo !== null && (!Number.isInteger(priceKobo) || priceKobo < 0 || priceKobo > 1000000000)) {
    throw new HttpError(400, 'Enter a price between ₦0 and ₦10,000,000.');
  }
  if (typeof published !== 'boolean') throw new HttpError(400, 'Choose whether to publish this fabric.');
  const revision = id ? readRevision(body) : null;
  if (!id && photo === undefined) throw new HttpError(400, 'Upload a fabric photo.');
  if (usingDrive()) {
    const current = id && await findDriveFabric(id);
    if (id && !current) throw new HttpError(404, 'This fabric is no longer listed.');
    const image = photo === undefined ? undefined : (await preparePhoto(photo)).toString('base64');
    const item = await driveCall('saveFabric', {
      id: id || randomUUID(), revision, name, categoryId, description, tags, unit, priceKobo, published, image,
      details: details ?? current?.details ?? {},
    });
    return { item: withPhotoUrl(item) };
  }
  const sql = database();
  const [category] = await sql.query('SELECT id FROM categories WHERE id = $1', [categoryId]);
  if (!category) throw new HttpError(400, 'Choose a category from the catalog.');

  let current;
  if (id) {
    [current] = await sql.query('SELECT image, details FROM fabrics WHERE id = $1 AND revision = $2', [id, revision]);
    if (!current) throw new HttpError(409, 'This fabric has changed. Reload the dashboard and try again.');
  }
  const uploaded = photo === undefined ? null : (await put('fabrics/' + randomUUID() + '.webp', await preparePhoto(photo), {
    access: 'public', contentType: 'image/webp', cacheControlMaxAge: 31536000,
  })).url;
  const values = [name, description, categoryId, priceKobo, unit, uploaded || current.image, published, tags,
    JSON.stringify(details ?? current?.details ?? {})];
  const [item] = id
    ? await sql.query([
      'UPDATE fabrics SET name = $1, description = $2, category_id = $3, price_kobo = $4, unit = $5,',
      'image = $6, published = $7, tags = $8, details = $9::jsonb, revision = revision + 1 WHERE id = $10 AND revision = $11 RETURNING', fabricFields,
    ].join(' '), [...values, id, revision])
    : await sql.query([
      'INSERT INTO fabrics (name, description, category_id, price_kobo, unit, image, published, tags, details, id)',
      'VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10) RETURNING', fabricFields,
    ].join(' '), [...values, randomUUID()]);
  if (!item) {
    if (uploaded) await discardPhoto(uploaded);
    throw new HttpError(409, 'This fabric has changed. Reload the dashboard and try again.');
  }
  if (uploaded && current) await discardPhoto(current.image);
  return { item };
}

async function deleteFabric(body) {
  const id = field(body.id, 'Record ID', 64);
  const revision = readRevision(body);
  if (usingDrive()) {
    const fabric = await findDriveFabric(id);
    if (fabric) {
      // The Drive gateway checks the revision as part of the write. Retain the photo for recovery.
      await driveCall('saveFabric', { ...fabric, revision, published: false, deletedAt: new Date().toISOString() });
    }
  } else {
    const sql = database();
    const [deleted] = await sql.query('DELETE FROM fabrics WHERE id = $1 AND revision = $2 RETURNING image', [id, revision]);
    if (deleted) await discardPhoto(deleted.image);
    else {
      const [current] = await sql.query('SELECT id FROM fabrics WHERE id = $1', [id]);
      if (current) throw new HttpError(409, 'This fabric has changed. Reload the dashboard and try again.');
    }
  }
  return { id };
}

export default endpoint(async (req, res) => {
  allowedMethod(req, res, ['GET', 'POST', 'PATCH', 'DELETE']);
  if (req.method === 'GET') {
    const showDrafts = new URL(req.url, 'http://localhost').searchParams.get('admin') === '1';
    if (showDrafts) await requireAdmin(req);
    return listCatalog(showDrafts);
  }
  sameOrigin(req);
  await requireAdmin(req);
  if (req.method === 'DELETE') return deleteFabric(await readJson(req));
  const body = await readJson(req, 2_850_000);
  const id = req.method === 'PATCH' ? field(body.id, 'Record ID', 64) : null;
  if (body.kind === 'category') return saveCategory(body, id);
  if (body.kind === 'fabric') return saveFabric(body, id);
  throw new HttpError(400, 'Choose a category or fabric to save.');
});
