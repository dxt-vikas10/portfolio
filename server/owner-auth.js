import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const random = () => randomBytes(32).toString('hex');
const digest = value => createHash('sha256').update(value).digest();
const configuredKey = process.env.STUDIO_OWNER_KEY;
if (configuredKey && configuredKey.length < 16) throw Error('STUDIO_OWNER_KEY must be at least 16 characters.');
// A fresh key is printed only to the local terminal when no key is configured.
const generatedKey = configuredKey ? null : random();
const expectedDigest = digest(configuredKey || generatedKey);
export const startupOwnerKey = generatedKey;

const sessions = new Map();
const lifetime = 60 * 60 * 1000;
let attempts = 0, windowStart = Date.now();
const cookieName = 'portfolio_owner';
function cookieValue(req) {
  const cookie = (req.headers.cookie || '').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName + '='));
  const value = cookie?.slice(cookieName.length + 1);
  return value && /^[a-f0-9]{64}$/.test(value) ? value : null;
}
export function ownerSession(req) {
  const id = cookieValue(req);
  const session = id && sessions.get(id);
  if (!session || session.expires <= Date.now()) {
    if (id) sessions.delete(id);
    return null;
  }
  return session;
}
export function validHost(req, port) {
  const host = req.headers.host || '';
  return host === 'localhost:' + port || host === '127.0.0.1:' + port ||
    (port === 80 && (host === 'localhost' || host === '127.0.0.1'));
}
export function sameOrigin(req) {
  return req.headers.origin === 'http://' + req.headers.host &&
    (!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] === 'same-origin');
}
export function csrfValid(req, session) {
  const provided = req.headers['x-studio-token'];
  return Boolean(session && typeof provided === 'string' &&
    timingSafeEqual(digest(provided), digest(session.csrf)));
}
export function loginOwner(req, res, key) {
  const now = Date.now();
  if (now - windowStart >= 60000) { attempts = 0; windowStart = now; }
  if (++attempts > 10) return 429;
  if (typeof key !== 'string' || key.length > 512 ||
      !timingSafeEqual(digest(key), expectedDigest)) return 403;
  const old = cookieValue(req);
  if (old) sessions.delete(old);
  for (const [id, session] of sessions) if (session.expires <= now) sessions.delete(id);
  const id = random();
  sessions.set(id, {csrf:random(), expires:now + lifetime, oauth:null});
  res.setHeader('Set-Cookie', cookieName + '=' + id + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=3600');
  attempts = 0;
  return 200;
}
export function logoutOwner(req, res) {
  const id = cookieValue(req);
  if (id) sessions.delete(id);
  res.setHeader('Set-Cookie', cookieName + '=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
}
export function createOAuthState(session) {
  const state = random();
  session.oauth = {state, expires:Date.now() + 600000};
  return state;
}
export function consumeOAuthState(session, state) {
  if (!session?.oauth || session.oauth.expires <= Date.now() ||
      typeof state !== 'string' || !/^[a-f0-9]{64}$/.test(state) ||
      !timingSafeEqual(Buffer.from(state,'hex'), Buffer.from(session.oauth.state,'hex'))) return false;
  session.oauth = null;
  return true;
}
export async function readJson(req, limit = 4300000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Error('Request too large.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
