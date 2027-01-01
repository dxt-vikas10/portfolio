import { studioRoute } from './studio.js';
import http from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, extname, join } from 'node:path';
import { validHost, ownerSession, consumeOAuthState, startupOwnerKey } from './owner-auth.js';

const port = Number(process.env.PORT || 3001);
const redirectUri = process.env.LINKEDIN_REDIRECT_URI || 'http://localhost:3001/auth/linkedin/callback';
const secretDir = resolve('.secrets');
const tokenFile = join(secretDir, 'linkedin.json');
const dist = resolve('dist');
let cache = { until: 0, data: null };
const configured = Boolean(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET);
const json = (res, status, value) => {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(value));
};
async function linkedInProfile() {
  try {
    const token = JSON.parse(await readFile(tokenFile, 'utf8'));
    if (token.expires_at < Date.now()) return null;
    const response = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: 'Bearer ' + token.access_token }, signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) return null;
    const data = await response.json();
    return { name: data.name, picture: data.picture };
  } catch { return null; }
}
async function profileData() {
  if (cache.until > Date.now()) return cache.data;
  let repositories = [];
  try {
    const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio' };
    if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
    const response = await fetch('https://api.github.com/users/' + encodeURIComponent(process.env.GITHUB_USERNAME || 'dxt-vikas10') + '/repos?sort=updated&per_page=30', { headers, signal: AbortSignal.timeout(8000) });
    if (response.ok) repositories = (await response.json()).filter(r => !r.fork && !r.private).map(({ name, description, html_url, language }) => ({ name, description, html_url, language }));
  } catch {}
  const linkedin = await linkedInProfile();
  const data = { repositories, linkedin, linkedinConnected: Boolean(linkedin) };
  cache = { until: Date.now() + 300000, data };
  return data;
}
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
async function handle(req, res) {
  if (!validHost(req, port)) return json(res, 403, { error:'Local host required' });
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  const url = new URL(req.url, 'http://localhost');
  if (await studioRoute(req, res, url, json)) return;
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed' });
  if (url.pathname === '/api/profile') {
    if (!ownerSession(req)) return json(res, 401, {error:'Owner login required'});
    return json(res, 200, await profileData());
  }
  // OAuth is deliberately restricted to the local owner setup flow.
  if (url.pathname.startsWith('/auth/')) {
    const remote = req.socket.remoteAddress;
    if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remote) || !configured || !['localhost', '127.0.0.1'].includes(new URL(redirectUri).hostname))
      return json(res, 403, { error: 'Local OAuth setup is not configured' });
    if (url.pathname === '/auth/linkedin/callback') {
      const state = url.searchParams.get('state') || '';
      if (!url.searchParams.get('code') || !consumeOAuthState(ownerSession(req), state))
        return json(res, 400, { error: 'Invalid or expired authorization' });
      try {
        const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
          method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ grant_type: 'authorization_code', code: url.searchParams.get('code'), redirect_uri: redirectUri, client_id: process.env.LINKEDIN_CLIENT_ID, client_secret: process.env.LINKEDIN_CLIENT_SECRET }),
          signal: AbortSignal.timeout(10000)
        });
        const token = await response.json();
        if (!response.ok || !token.access_token) throw new Error('Authorization failed');
        await mkdir(secretDir, { recursive: true, mode: 0o700 });
        await writeFile(tokenFile, JSON.stringify({ access_token: token.access_token, share_enabled: process.env.LINKEDIN_SHARE_ENABLED === 'true', expires_at: Date.now() + Number(token.expires_in || 3600) * 1000 }), { mode: 0o600 });
        cache = { until: 0, data: null };
        return json(res, 200, { connected: true, message: 'LinkedIn connected. You may close this tab.' });
      } catch { return json(res, 502, { error: 'LinkedIn authorization failed' }); }
    }
    return json(res, 404, { error: 'Not found' });
  }
  try {
    const path = resolve(dist, '.' + decodeURIComponent(url.pathname));
    if (path !== dist && !path.startsWith(dist + '/')) return json(res, 403, { error: 'Forbidden' });
    const file = path === dist ? join(dist, 'index.html') : path;
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' }); res.end(body);
  } catch { json(res, 404, { error: 'Build the site with npm run build first.' }); }
}
http.createServer((req, res) => {
  handle(req, res).catch(() => {
    if (!res.headersSent && !res.destroyed) json(res, 400, {error:'Request could not be processed'});
    else if (!res.writableEnded) res.destroy();
  });
}).listen(port, '127.0.0.1', () => {
  console.log('Portfolio server listening on http://localhost:' + port + '/studio');
  if (startupOwnerKey) console.log('Temporary Studio owner key (valid until restart): ' + startupOwnerKey);
});
