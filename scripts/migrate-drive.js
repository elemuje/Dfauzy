import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { database } from '../server/db.js';
import { driveCall } from '../server/drive.js';

const mode = process.argv[2];
if (!['--copy', '--verify'].includes(mode)) throw new Error('Use --copy or --verify.');
const sql = database();
const snapshot = await sql.transaction([
  sql.query('SELECT id, name, description, revision FROM categories ORDER BY sort_order'),
  sql.query([
    'SELECT id, category_id AS "categoryId", name, description, price_kobo AS "priceKobo",',
    'unit, image, published, tags, revision FROM fabrics ORDER BY created_at DESC, id',
  ].join(' ')),
  sql.query('SELECT password_hash AS "passwordHash", setup_hash AS "setupHash", setup_expires AS "setupExpires" FROM admin_account WHERE id = 1'),
  sql.query('SELECT token_hash AS hash, expires_at AS expires FROM admin_sessions WHERE expires_at > now() ORDER BY token_hash'),
  sql.query('SELECT address, attempts AS count, window_until AS until FROM admin_attempts WHERE window_until > now() ORDER BY address'),
], { isolationLevel: 'RepeatableRead', readOnly: true });
const [categories, sourceFabrics, [sourceAccount], sourceSessions, sourceAttempts] = snapshot;
if (!sourceAccount) throw new Error('The source must contain the existing admin record.');
const account = { ...sourceAccount, setupExpires: sourceAccount.setupExpires ? new Date(sourceAccount.setupExpires).getTime() : null };

const summarize = (items) => items.map((item) =>
  [item.id, item.categoryId, item.name, item.description, item.priceKobo, item.unit, item.published, item.tags, item.revision]);

async function readOriginalPhoto(fabric) {
  const url = new URL(fabric.image);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.public.blob.vercel-storage.com') ||
      url.username || url.password || url.port) {
    throw new Error('Unexpected source host for an existing fabric photo.');
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: 'error' });
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/webp')) {
    throw new Error('An existing fabric photo could not be read.');
  }
  const image = Buffer.from(await response.arrayBuffer()).toString('base64');
  if (image.length > 3_800_000) throw new Error('An existing fabric photo exceeds the migration limit.');
  return image;
}

async function verify() {
  const dest = await driveCall('catalog', { showDrafts: true });
  const categorySummary = (rows) => rows.map(({ id, name, description, revision }) => [id, name, description, revision]);
  if (JSON.stringify(categorySummary(dest.categories)) !== JSON.stringify(categorySummary(categories)) ||
      JSON.stringify(summarize(dest.fabrics)) !== JSON.stringify(summarize(sourceFabrics))) {
    throw new Error('Source and Drive catalogue records differ. Keep the existing storefront active.');
  }
  for (const [index, fabric] of dest.fabrics.entries()) {
    const { image } = await driveCall('photo', { fabric: fabric.id, photo: fabric.photoId, draft: true });
    if (!image || image !== await readOriginalPhoto(sourceFabrics[index])) throw new Error('An imported photo differs from the source.');
  }
  if (!(await driveCall('matchesAccount', account))) throw new Error('Admin account state differs.');
  console.log('Verified Drive catalogue:', categories.length, 'categories,', dest.fabrics.length, 'fabric records, and admin account state.');
}

if (mode === '--copy') {
  const { folder } = await driveCall('initialize');
  const sample = await readFile(new URL('../public/images/west-african-fabrics-mobile.webp', import.meta.url));
  if (!(await driveCall('checkPhoto', { image: sample.toString('base64') }))) {
    throw new Error('The Google Drive upload and download check failed.');
  }
  const { ready } = await driveCall('status');
  if (!ready) {
    const fabrics = [];
    for (const fabric of sourceFabrics) {
      const { id } = await driveCall('legacyPhoto', {
        source: fabric.id + ':' + fabric.revision, image: await readOriginalPhoto(fabric),
      });
      const { image, ...record } = fabric;
      fabrics.push({ ...record, photoId: id });
    }
    const state = {
      categories, fabrics,
      account,
      sessions: sourceSessions.map((session) => ({ ...session, expires: new Date(session.expires).getTime() })),
      attempts: sourceAttempts.map((entry) => ({ ...entry, until: new Date(entry.until).getTime() })),
    };
    const hash = createHash('sha256').update(JSON.stringify(state)).digest('hex');
    await driveCall('seed', { hash, state }, { timeout: 50000 });
  }
  console.log('Private Drive folder:', 'https://drive.google.com/drive/folders/' + folder);
}
await verify();
