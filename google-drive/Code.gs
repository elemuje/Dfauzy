// Replace this placeholder only in the private copy installed in Google Apps Script.
const GATEWAY_KEY = 'DFAUZY_DRIVE_PRIVATE_KEY';
const FOLDER_TYPE = 'application/vnd.google-apps.folder';
const DRIVE_URL = 'https://www.googleapis.com/drive/v3/files/';

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function doGet() {
  return reply({ ok: false, status: 404, error: 'Not found.' });
}

function doPost(event) {
  try {
    const request = authorize(event);
    return reply({ ok: true, value: perform(request.action, request.data) });
  } catch (error) {
    if (error instanceof RequestError) {
      return reply({ ok: false, status: error.status, error: error.message });
    }
    console.error('D’fauzy Drive request failed', error.name);
    return reply({ ok: false, status: 503, error: 'Google Drive is temporarily unavailable.' });
  }
}

function reply(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function authorize(event) {
  const body = event && event.postData && event.postData.contents;
  if (!/^[a-f0-9]{64}$/.test(GATEWAY_KEY) || typeof body !== 'string' || body.length > 5000000) {
    throw new RequestError(401, 'Unauthorized.');
  }
  let message;
  try {
    message = JSON.parse(body);
  } catch (error) {
    throw new RequestError(401, 'Unauthorized.');
  }
  if (!message || typeof message.payload !== 'string' || !/^[a-zA-Z0-9_-]{43}$/.test(message.signature || '')) {
    throw new RequestError(401, 'Unauthorized.');
  }
  const signed = Utilities.computeHmacSha256Signature(message.payload, GATEWAY_KEY, Utilities.Charset.UTF_8);
  const expected = Utilities.base64EncodeWebSafe(signed).replace(/=+$/, '');
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ message.signature.charCodeAt(i);
  if (difference) throw new RequestError(401, 'Unauthorized.');
  const request = JSON.parse(message.payload);
  if (!Number.isSafeInteger(request.time) || Math.abs(Date.now() - request.time) > 120000) {
    throw new RequestError(401, 'This request has expired.');
  }
  return request;
}

function perform(action, data) {
  if (action === 'initialize') return locked(initialize);
  const props = PropertiesService.getScriptProperties();
  const catalogId = props.getProperty('CATALOG_ID');
  const photos = props.getProperty('PHOTOS_ID');
  if (!catalogId || !photos) throw new RequestError(503, 'Set up Google Drive first.');

  if (action === 'legacyPhoto') return locked(() => copyLegacyPhoto(photos, data));
  if (action === 'checkPhoto') return locked(() => checkPhoto(photos, data.image));
  if (action === 'seed') return locked(() => seed(catalogId, data));
  if (action === 'status') {
    const state = readState(catalogId);
    return { ready: state.ready, categories: state.categories.length, fabrics: state.fabrics.length };
  }
  if (action === 'matchesAccount') {
    const { account } = readyState(catalogId);
    return (data.passwordHash || null) === (account.passwordHash || null) &&
      (data.setupHash || null) === (account.setupHash || null) &&
      (data.setupExpires || null) === (account.setupExpires || null);
  }

  if (['catalog', 'photo', 'hasSession', 'accountStatus'].includes(action)) {
    const state = readyState(catalogId);
    return read(action, data, state);
  }

  return locked(() => {
    const state = readyState(catalogId);
    if (action === 'saveCategory') return saveCategory(catalogId, state, data);
    if (action === 'saveFabric') return saveFabric(catalogId, photos, state, data);
    return changeAccount(catalogId, state, action, data);
  });
}

function locked(operation) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) throw new RequestError(503, 'The catalog is busy. Please retry.');
  try {
    return operation();
  } finally {
    lock.releaseLock();
  }
}

function ensureFile(props, property, create) {
  const existing = props.getProperty(property);
  if (existing) return existing;
  const id = create();
  props.setProperty(property, id);
  return id;
}

function initialize() {
  const props = PropertiesService.getScriptProperties();
  const folder = ensureFile(props, 'FOLDER_ID', () =>
    Drive.Files.create({ name: "D'fauzy Fabrics", mimeType: FOLDER_TYPE }).id);
  ensureFile(props, 'PHOTOS_ID', () =>
    Drive.Files.create({ name: 'Fabric photos', mimeType: FOLDER_TYPE, parents: [folder] }).id);
  ensureFile(props, 'CATALOG_ID', () => {
    const mimeType = 'application/json';
    const blob = Utilities.newBlob(JSON.stringify({ version: 1, ready: false, categories: [], fabrics: [] }), mimeType);
    return Drive.Files.create({ name: 'Private catalogue and admin.json', parents: [folder], mimeType }, blob).id;
  });
  return { folder };
}

function getContents(id) {
  const options = { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } };
  return UrlFetchApp.fetch(DRIVE_URL + encodeURIComponent(id) + '?alt=media', options);
}

function readState(id) {
  return JSON.parse(getContents(id).getContentText());
}

function readyState(id) {
  const state = readState(id);
  if (!state.ready) throw new RequestError(503, 'The Google Drive catalogue has not been imported.');
  return state;
}

function writeState(id, state) {
  const blob = Utilities.newBlob(JSON.stringify(state), 'application/json');
  Drive.Files.update({}, id, blob);
}

function seed(id, data) {
  const current = readState(id);
  if (current.ready) {
    if (current.importHash === data.hash) return { imported: false };
    throw new RequestError(409, 'This Drive already contains a catalogue. The existing data was preserved.');
  }
  writeState(id, Object.assign({}, data.state, { version: 1, ready: true, importHash: data.hash }));
  return { imported: true };
}

function read(action, data, state) {
  if (action === 'catalog') {
    const { categories, fabrics } = state;
    return { categories, fabrics: data.showDrafts ? fabrics : fabrics.filter((item) => item.published) };
  }
  if (action === 'photo') {
    const item = state.fabrics.find((record) => record.id === data.fabric && record.photoId === data.photo);
    if (!item || (!item.published && !data.draft)) throw new RequestError(404, 'Photo not found.');
    return { image: Utilities.base64Encode(getContents(item.photoId).getContent()) };
  }
  const signedIn = Boolean(data.hash && state.sessions.some(({ hash, expires }) => hash === data.hash && expires > Date.now()));
  if (action === 'hasSession') return signedIn;
  return { signedIn, needsSetup: !(state.account && state.account.passwordHash) };
}

function editPosition(records, { id, revision }, kind) {
  const index = records.findIndex((row) => row.id === id);
  if (revision === null) {
    if (index >= 0) throw new RequestError(409, 'That record already exists.');
  } else if (index < 0 || records[index].revision !== revision) {
    throw new RequestError(409, 'This ' + kind + ' has changed. Reload the dashboard and try again.');
  }
  return index;
}

function saveCategory(catalogId, state, data) {
  const index = editPosition(state.categories, data, 'category');
  const equal = (name) => name.toLocaleLowerCase('en-NG');
  if (state.categories.some((row) => row.id !== data.id && equal(row.name) === equal(data.name))) {
    throw new RequestError(409, 'A category with this name already exists.');
  }
  const item = { id: data.id, name: data.name, description: data.description, revision: (data.revision || 0) + 1 };
  if (index < 0) state.categories.push(item);
  else state.categories[index] = item;
  writeState(catalogId, state);
  return item;
}

function photoFile(folder, name, encoded, appProperties) {
  if (typeof encoded !== 'string' || encoded.length > 3800000) throw new RequestError(400, 'Choose a smaller photo.');
  const mimeType = 'image/webp';
  const image = Utilities.newBlob(Utilities.base64Decode(encoded), mimeType, name);
  return Drive.Files.create({ name, mimeType, parents: [folder], appProperties }, image).id;
}

function copyLegacyPhoto(folder, data) {
  if (!/^[a-z0-9-]{1,64}:[0-9]+$/.test(data.source || '')) throw new RequestError(400, 'Invalid photo record.');
  const q = "'" + folder + "' in parents and trashed = false and appProperties has { key='source' and value='" + data.source + "' }";
  const listing = Drive.Files.list({ q, fields: 'files(id)', pageSize: 1 });
  const previous = listing.files && listing.files[0];
  if (previous) return { id: previous.id };
  return { id: photoFile(folder, data.source.replace(':', '-') + '.webp', data.image, { source: data.source }) };
}

function trashPhoto(id) {
  if (!id) return;
  try {
    Drive.Files.update({ trashed: true }, id);
  } catch (error) {
    console.error('A replaced Drive photo could not be moved to Trash', error.name);
  }
}

function checkPhoto(folder, image) {
  const id = photoFile(folder, 'connection-check.webp', image);
  try {
    return Utilities.base64Encode(getContents(id).getContent()) === image;
  } finally {
    trashPhoto(id);
  }
}

function saveFabric(catalogId, photos, state, data) {
  const index = editPosition(state.fabrics, data, 'fabric');
  if (!state.categories.some((row) => row.id === data.categoryId)) throw new RequestError(400, 'Choose a category from the catalog.');
  const previous = state.fabrics[index];
  const image = data.image;
  const revision = (data.revision || 0) + 1;
  const photoId = image ? photoFile(photos, data.id + '-' + revision + '.webp', image) : previous && previous.photoId;
  if (!photoId) throw new RequestError(400, 'Upload a fabric photo.');
  const item = Object.assign({}, data, { revision, photoId });
  delete item.image;
  if (index < 0) state.fabrics.unshift(item);
  else state.fabrics[index] = item;
  try {
    writeState(catalogId, state);
  } catch (error) {
    if (image) {
      try {
        if (!readState(catalogId).fabrics.some((record) => record.photoId === photoId)) trashPhoto(photoId);
      } catch (verificationError) {
        // Retain the photo if the outcome of the catalog write is unknown.
      }
    }
    throw error;
  }
  if (image && previous) trashPhoto(previous.photoId);
  return item;
}

function changeAccount(catalogId, state, action, data) {
  const now = Date.now();
  const account = state.account;
  if (action === 'provisionAdmin') {
    if (account && account.passwordHash && !data.reset) {
      throw new RequestError(409, 'An admin password already exists. Use --reset to replace it.');
    }
    state.account = { setupHash: data.setupHash, setupExpires: now + 7 * 86400000 };
    state.sessions = [];
    state.attempts = [];
    writeState(catalogId, state);
    return true;
  }
  if (action === 'adminAttempt') {
    const active = state.attempts.filter(({ until }) => until > now);
    const previous = active.find(({ address }) => address === data.address);
    if (previous && previous.count >= 12) return { allowed: false };
    if (previous) previous.count++;
    else active.push({ address: data.address, count: 1, until: now + 900000 });
    state.attempts = active;
    writeState(catalogId, state);
    return { allowed: true, passwordHash: account && account.passwordHash };
  }
  if (action === 'adminLogout') {
    state.sessions = state.sessions.filter(({ hash, expires }) => hash !== data.hash && expires > now);
    writeState(catalogId, state);
    return true;
  }
  if (action === 'adminSetup') {
    if (!account || !account.setupHash || account.passwordHash || account.setupHash !== data.setupHash || account.setupExpires <= now) {
      throw new RequestError(401, 'This setup code is invalid or has expired.');
    }
    state.account = { passwordHash: data.passwordHash };
  } else if (action === 'adminLogin') {
    if (!account || !account.passwordHash || account.passwordHash !== data.passwordHash) throw new RequestError(401, 'Sign in again.');
  } else {
    throw new RequestError(400, 'Unknown Drive operation.');
  }
  state.sessions = state.sessions.filter(({ expires }) => expires > now).concat(data.session);
  state.attempts = state.attempts.filter(({ address, until }) => address !== data.address && until > now);
  writeState(catalogId, state);
  return true;
}
