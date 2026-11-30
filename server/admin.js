import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { database } from './db.js';
import { driveCall, usingDrive } from './drive.js';
import { HttpError } from './http.js';

const deriveKey = promisify(scrypt);
const cookieName = 'dfauzy_admin';
const sessionSeconds = 12 * 60 * 60;

export function digest(value) {
  return createHash('sha256').update(value).digest('hex');
}

async function hashPassword(password, salt) {
  const key = await deriveKey(password, salt, 64, { N: 32768, maxmem: 64 * 1024 * 1024 });
  return key.toString('hex');
}

function sessionHash(req) {
  const cookie = req.headers.cookie?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(cookieName + '='));
  const token = cookie?.slice(cookieName.length + 1);
  return /^[A-Za-z0-9_-]{43}$/.test(token || '') ? digest(token) : null;
}

function setCookie(res, token, age) {
  const secure = process.env.VERCEL || process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', cookieName + '=' + token + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + age + secure);
}

export async function hasSession(req) {
  const hash = sessionHash(req);
  if (!hash) return false;
  if (usingDrive()) return driveCall('hasSession', { hash });
  const rows = await database().query(
    'SELECT 1 FROM admin_sessions WHERE token_hash = $1 AND expires_at > now()', [hash],
  );
  return rows.length > 0;
}

export async function requireAdmin(req) {
  if (!(await hasSession(req))) throw new HttpError(401, 'Sign in to manage the catalog.');
}

export async function accountStatus(req) {
  if (usingDrive()) return driveCall('accountStatus', { hash: sessionHash(req) });
  if (await hasSession(req)) return { signedIn: true, needsSetup: false };
  const [account] = await database().query('SELECT password_hash IS NULL AS "needsSetup" FROM admin_account WHERE id = 1');
  return { signedIn: false, needsSetup: account?.needsSetup ?? true };
}

async function limitAttempts(req) {
  const key = clientAddress(req);
  const sql = database();
  const [, [record]] = await sql.transaction([
    sql.query('DELETE FROM admin_attempts WHERE window_until <= now() AND address <> $1', [key]),
    sql.query([
      "INSERT INTO admin_attempts VALUES ($1, 1, now() + interval '15 minutes')",
      'ON CONFLICT (address) DO UPDATE SET',
      'attempts = CASE WHEN admin_attempts.window_until <= now() THEN 1 ELSE admin_attempts.attempts + 1 END,',
      "window_until = CASE WHEN admin_attempts.window_until <= now() THEN now() + interval '15 minutes' ELSE admin_attempts.window_until END",
      'RETURNING attempts',
    ].join(' '), [key]),
  ]);
  if (record.attempts > 12) rejectAttempts();
  return key;
}

function rejectAttempts() {
  throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.');
}

function clientAddress(req) {
  const address = (process.env.VERCEL ? req.headers['x-vercel-forwarded-for'] : req.socket.remoteAddress) || 'unknown';
  return digest(String(address).split(',')[0].trim());
}

async function driveSignIn(req, res, { password, setupCode, action, emailMatches }) {
  const address = clientAddress(req);
  const { allowed, passwordHash } = await driveCall('adminAttempt', { address });
  if (!allowed) rejectAttempts();

  const token = randomBytes(32).toString('base64url');
  const session = { hash: digest(token), expires: Date.now() + sessionSeconds * 1000 };
  if (action === 'setup') {
    const code = validateSetup(password, setupCode, emailMatches);
    const salt = randomBytes(16).toString('hex');
    const hash = salt + ':' + await hashPassword(password, salt);
    await driveCall('adminSetup', { address, setupHash: digest(code), passwordHash: hash, session });
  } else {
    await checkCredentials(password, passwordHash, emailMatches);
    await driveCall('adminLogin', { address, passwordHash, session });
  }
  setCookie(res, token, sessionSeconds);
  return { signedIn: true, needsSetup: false };
}

function validateSetup(password, setupCode, emailMatches) {
  if (password.length < 12) throw new HttpError(400, 'Choose a password with at least 12 characters.');
  if (typeof setupCode !== 'string' || !/^[A-Za-z0-9_-]{32}$/.test(setupCode.trim())) {
    throw new HttpError(400, 'Enter the one-time setup code.');
  }
  if (!emailMatches) throw new HttpError(401, 'The email or setup code is incorrect.');
  return setupCode.trim();
}

async function checkCredentials(password, passwordHash, emailMatches) {
  const [salt, expected] = (passwordHash || ':').split(':');
  const hash = await hashPassword(password, salt || 'dfauzy-admin-login');
  const passwordMatches = /^[a-f0-9]{128}$/.test(expected || '') &&
    timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(expected, 'hex'));
  if (!emailMatches || !passwordMatches) {
    throw new HttpError(401, 'The email or password is incorrect.');
  }
}

export async function signIn(req, res, { email, password, setupCode, action }) {
  const enteredEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!enteredEmail || enteredEmail.length > 254) throw new HttpError(400, 'Enter your admin email address.');
  if (typeof password !== 'string' || password.length < 1 || password.length > 128) {
    throw new HttpError(400, 'Enter your admin password.');
  }
  const adminEmail = process.env.DFAUZY_ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) throw new Error('The admin email is not configured.');
  const emailMatches = enteredEmail === adminEmail;
  if (usingDrive()) return driveSignIn(req, res, { password, setupCode, action, emailMatches });
  const address = await limitAttempts(req);
  const sql = database();
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + sessionSeconds * 1000).toISOString();

  if (action === 'setup') {
    const code = validateSetup(password, setupCode, emailMatches);
    const salt = randomBytes(16).toString('hex');
    const hash = salt + ':' + await hashPassword(password, salt);
    const rows = await sql.query([
      'WITH activated AS (',
      'UPDATE admin_account SET password_hash = $1, setup_hash = NULL, setup_expires = NULL',
      'WHERE id = 1 AND password_hash IS NULL AND setup_hash = $2 AND setup_expires > now() RETURNING id',
      ') INSERT INTO admin_sessions (token_hash, expires_at) SELECT $3, $4 FROM activated RETURNING token_hash',
    ].join(' '), [hash, digest(code), digest(token), expires]);
    if (!rows.length) throw new HttpError(401, 'This setup code is invalid or has expired.');
  } else {
    const [account] = await sql.query('SELECT password_hash FROM admin_account WHERE id = 1');
    await checkCredentials(password, account?.password_hash, emailMatches);
    const rows = await sql.query([
      'INSERT INTO admin_sessions (token_hash, expires_at)',
      'SELECT $1, $2 FROM admin_account WHERE id = 1 AND password_hash = $3 RETURNING token_hash',
    ].join(' '), [digest(token), expires, account.password_hash]);
    if (!rows.length) throw new HttpError(401, 'Sign in again.');
  }

  setCookie(res, token, sessionSeconds);
  try {
    await sql.transaction([
      sql.query('DELETE FROM admin_attempts WHERE address = $1', [address]),
      sql.query('DELETE FROM admin_sessions WHERE expires_at <= now()'),
    ]);
  } catch (error) {
    console.error('Admin session cleanup failed', error.code || error.name);
  }
  return { signedIn: true, needsSetup: false };
}

export async function signOut(req, res) {
  const hash = sessionHash(req);
  if (hash) {
    if (usingDrive()) await driveCall('adminLogout', { hash });
    else await database().query('DELETE FROM admin_sessions WHERE token_hash = $1', [hash]);
  }
  setCookie(res, '', 0);
  return { signedIn: false, needsSetup: false };
}
