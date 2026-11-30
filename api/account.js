import { accountStatus, signIn, signOut } from '../server/admin.js';
import { allowedMethod, endpoint, HttpError, readJson, sameOrigin } from '../server/http.js';

export default endpoint(async (req, res) => {
  allowedMethod(req, res, ['GET', 'POST']);
  if (req.method === 'GET') return accountStatus(req);
  sameOrigin(req);
  const body = await readJson(req);
  if (body.action === 'logout') return signOut(req, res);
  if (body.action === 'login' || body.action === 'setup') return signIn(req, res, body);
  throw new HttpError(400, 'Choose a valid sign-in action.');
});
