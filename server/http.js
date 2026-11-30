export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function endpoint(handler) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      const result = await handler(req, res);
      res.statusCode = 200;
      res.end(JSON.stringify(result));
    } catch (error) {
      if (!(error instanceof HttpError)) console.error(error.name, error.code || '', error.message);
      res.statusCode = error instanceof HttpError ? error.status : 503;
      res.end(JSON.stringify({
        error: error instanceof HttpError ? error.message : 'The store is temporarily unavailable. Please try again.',
      }));
    }
  };
}

export function allowedMethod(req, res, methods) {
  if (methods.includes(req.method)) return;
  res.setHeader('Allow', methods.join(', '));
  throw new HttpError(405, 'This action is not supported.');
}

export function sameOrigin(req) {
  const scheme = process.env.VERCEL || req.socket.encrypted ? 'https://' : 'http://';
  if (req.headers.origin !== scheme + req.headers.host) throw new HttpError(403, 'Open the dashboard to continue.');
}

export async function readJson(req, limit = 8192) {
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
    throw new HttpError(415, 'Send the form as JSON.');
  }
  let value = req.body;
  if (value === undefined) {
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size <= limit) chunks.push(chunk);
    }
    if (size > limit) throw new HttpError(413, 'The photo is too large. Choose a smaller image.');
    value = Buffer.concat(chunks).toString('utf8');
  }
  try {
    if (typeof value === 'string' || Buffer.isBuffer(value)) value = JSON.parse(value);
  } catch {
    throw new HttpError(400, 'The submitted form is invalid.');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'The submitted form is invalid.');
  if (Buffer.byteLength(JSON.stringify(value)) > limit) throw new HttpError(413, 'The photo is too large. Choose a smaller image.');
  return value;
}
