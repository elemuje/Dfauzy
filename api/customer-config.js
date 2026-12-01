import { allowedMethod, endpoint } from '../server/http.js';

export default endpoint(async (req, res) => {
  allowedMethod(req, res, ['GET']);
  let settings;
  try { settings = JSON.parse(process.env.CUSTOMER_FIREBASE_CONFIG || '{}'); } catch {
    return { configured: false };
  }
  if (!settings || typeof settings !== 'object') return { configured: false };
  const { apiKey, authDomain, projectId, appId } = settings;
  if (![apiKey, authDomain, projectId, appId].every((value) => typeof value === 'string')) return { configured: false };
  if (!/^AIza[A-Za-z0-9_-]{25,60}$/.test(apiKey) || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(projectId) ||
      !/^1:\d+:web:[a-f0-9]+$/i.test(appId) || authDomain !== projectId + '.firebaseapp.com') {
    return { configured: false };
  }
  const localEmulator = !process.env.VERCEL && process.env.NODE_ENV !== 'production' &&
    process.env.CUSTOMER_AUTH_EMULATOR === '1' && projectId.startsWith('demo-');
  return { configured: true, config: { apiKey, authDomain, projectId, appId }, localEmulator };
});
