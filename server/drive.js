import { createHmac } from 'node:crypto';
import { HttpError } from './http.js';

const webAppPath = /^(?:\/macros\/s|\/a\/macros\/[a-zA-Z0-9.-]+\/s)\/[a-zA-Z0-9_-]+\/exec$/;

export function usingDrive() {
  return process.env.CATALOG_STORAGE === 'drive';
}

export async function driveCall(action, data = {}, { timeout = 20000 } = {}) {
  const url = new URL(process.env.DFAUZY_DRIVE_WEB_APP || 'https://script.google.com');
  const key = process.env.DFAUZY_DRIVE_KEY;
  if (url.origin !== 'https://script.google.com' || !webAppPath.test(url.pathname) ||
      url.username || url.password || url.search || url.hash || !/^[a-f0-9]{64}$/.test(key || '')) {
    throw new Error('The D’fauzy Drive connection is not configured.');
  }
  const payload = JSON.stringify({ action, data, time: Date.now() });
  const signature = createHmac('sha256', key).update(payload).digest('base64url');
  const signal = AbortSignal.timeout(timeout);
  let response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payload, signature }),
    redirect: 'manual',
    signal,
  });
  if ([302, 303].includes(response.status)) {
    const redirect = new URL(response.headers.get('location'));
    if (redirect.origin !== 'https://script.googleusercontent.com' || redirect.username || redirect.password) {
      throw new Error('Google Drive authorization is required.');
    }
    await response.body?.cancel();
    response = await fetch(redirect, { redirect: 'error', signal });
  }
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The Google Drive web app did not return an authorized response.');
  }
  const result = await response.json();
  if (result.ok === true) return result.value;
  if ([400, 401, 404, 409, 429, 503].includes(result.status)) throw new HttpError(result.status, result.error);
  throw new Error('The Google Drive operation did not complete.');
}

export function withPhotoUrl(item) {
  const query = new URLSearchParams({ fabric: item.id, photo: item.photoId });
  if (!item.published) query.set('draft', '1');
  const { photoId, ...fabric } = item;
  return { ...fabric, image: '/api/photo?' + query };
}

export async function findDriveFabric(id) {
  const { fabrics } = await driveCall('catalog', { showDrafts: true });
  return fabrics.find((fabric) => fabric.id === id && !fabric.deletedAt);
}
