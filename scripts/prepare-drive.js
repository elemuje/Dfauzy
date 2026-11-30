import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const folder = process.argv[2];
if (!folder) throw new Error('Specify a private output directory outside the repository.');

const key = randomBytes(32).toString('hex');
const source = await readFile(new URL('../google-drive/Code.gs', import.meta.url), 'utf8');
const manifest = await readFile(new URL('../google-drive/appsscript.json', import.meta.url), 'utf8');
await writeFile('.env.drive.local', 'DFAUZY_DRIVE_KEY=' + key + '\n', { flag: 'wx', mode: 0o600 });
const privateCode = source.replace("'DFAUZY_DRIVE_PRIVATE_KEY'", "'" + key + "'");
await writeFile(join(folder, 'dfauzy-drive-Code.gs.txt'), privateCode, { flag: 'wx', mode: 0o600 });
await writeFile(join(folder, 'dfauzy-drive-manifest.json'), manifest, { flag: 'wx' });
console.log('Private Google Apps Script files prepared.');
