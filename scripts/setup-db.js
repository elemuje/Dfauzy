import { randomBytes } from 'node:crypto';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { digest } from '../server/admin.js';
import { database } from '../server/db.js';
import { driveCall, usingDrive } from '../server/drive.js';

if (!usingDrive()) {
  const sql = database();
  const schema = await readFile(new URL('../server/schema.sql', import.meta.url), 'utf8');
  const categories = JSON.parse(await readFile(new URL('../server/seed.json', import.meta.url), 'utf8'));
  await sql.transaction([
    ...schema.split(';').map((statement) => statement.trim()).filter(Boolean)
      .map((statement) => sql.query(statement)),
    ...categories.map(({ id, name, description }) => sql.query(
      'INSERT INTO categories (id, name, description) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
      [id, name, description],
    )),
  ]);
  console.log('Catalog schema is ready.');
} else if (!(await driveCall('status')).ready) {
  throw new Error('Import the catalogue into Google Drive first.');
}

const codePath = process.argv[2];
const reset = process.argv[3] === '--reset';
if (codePath) {
  const code = randomBytes(24).toString('base64url');
  await writeFile(codePath, code + '\n', { flag: 'wx', mode: 0o600 });
  try {
    if (usingDrive()) {
      await driveCall('provisionAdmin', { setupHash: digest(code), reset });
    } else {
      const [updated] = await database().query([
        'WITH provisioned AS (',
        "INSERT INTO admin_account (id, setup_hash, setup_expires) VALUES (1, $1, now() + interval '7 days')",
        'ON CONFLICT (id) DO UPDATE SET password_hash = NULL, setup_hash = $1, setup_expires = excluded.setup_expires',
        'WHERE admin_account.password_hash IS NULL OR $2::boolean RETURNING id',
        '), revoked AS (DELETE FROM admin_sessions WHERE EXISTS (SELECT 1 FROM provisioned))',
        'SELECT id FROM provisioned',
      ].join(' '), [digest(code), reset]);
      if (!updated) throw new Error('An admin password already exists. Add --reset only if you intend to replace it.');
    }
  } catch (error) {
    await unlink(codePath);
    throw error;
  }
  console.log('A one-time setup code was saved to the requested file. It expires in seven days.');
}
