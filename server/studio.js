import { randomBytes } from 'node:crypto';
import { validateAttachment, draftWithAI } from './studio-ai.js';
import { createCertificateBlob } from './studio-publish.js';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { ownerSession, sameOrigin, csrfValid, loginOwner, logoutOwner, readJson, createOAuthState } from './owner-auth.js';

const repo = 'dxt-vikas10/portfolio';
const path = 'src/profile-data.json';
const plans = new Map();
const gh = async (suffix, options = {}) => {
  if (!process.env.GITHUB_TOKEN) throw Error('Set GITHUB_TOKEN in your local .env first.');
  const res = await fetch('https://api.github.com/repos/' + repo + '/' + suffix, {
    ...options, headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + process.env.GITHUB_TOKEN,
      'User-Agent': 'portfolio-studio', 'Content-Type': 'application/json', ...options.headers },
    signal: AbortSignal.timeout(15000)
  });
  if (!res.ok) throw Error('GitHub returned ' + res.status + '. Check repository access and Contents permission.');
  return res.json();
};
async function linkedToken() {
  try {
    const token = JSON.parse(await readFile(resolve('.secrets/linkedin.json'),'utf8'));
    return process.env.LINKEDIN_SHARE_ENABLED === 'true' && token.share_enabled && token.expires_at > Date.now() ? token.access_token : null;
  } catch { return null; }
}
async function publishLinkedIn(text) {
  const token = await linkedToken();
  if (!token) throw Error('Connect LinkedIn with sharing permission first.');
  const headers = { Authorization:'Bearer ' + token, 'Content-Type':'application/json', 'X-Restli-Protocol-Version':'2.0.0' };
  const me = await fetch('https://api.linkedin.com/v2/userinfo',{headers,signal:AbortSignal.timeout(10000)});
  if (!me.ok) throw Error('LinkedIn authorization expired. Reconnect your account.');
  const { sub } = await me.json();
  if (!sub) throw Error('LinkedIn member ID unavailable.');
  const response = await fetch('https://api.linkedin.com/v2/ugcPosts',{method:'POST',headers,signal:AbortSignal.timeout(15000),
    body:JSON.stringify({ author:'urn:li:person:' + sub, lifecycleState:'PUBLISHED',
      specificContent:{'com.linkedin.ugc.ShareContent':{shareCommentary:{text},shareMediaCategory:'NONE'}},
      visibility:{'com.linkedin.ugc.MemberNetworkVisibility':'PUBLIC'} }) });
  if (response.status !== 201) throw Error('LinkedIn returned ' + response.status + '. Check Share on LinkedIn permission.');
  return response.headers.get('x-restli-id');
}
function parseCommand(command, source) {
  const data = structuredClone(source);
  const text = command.trim();
  const field = text.match(/^(?:set|update|change)\s+(tagline|intro|role)\s+(?:to\s+)?([\s\S]+)$/i)
    || text.match(/^(tagline|intro|role)\s*:\s*([\s\S]+)$/i);
  if (field) {
    data[field[1].toLowerCase()] = field[2].trim();
    return { data, summary: 'Update ' + field[1].toLowerCase() };
  }
  const skills = text.match(/^(?:set|update|change)\s+skills\s+(?:to\s+)?(.+)$/i) || text.match(/^skills\s*:\s*(.+)$/i);
  if (skills) {
    data.skills = [...new Set(skills[1].split(',').map(s=>s.trim()).filter(Boolean))];
    if (!data.skills.length || data.skills.length > 30) throw Error('Provide 1–30 comma-separated skills.');
    return { data, summary: 'Update portfolio skills' };
  }
  const item = text.match(/^add\s+(project|certificate)\s+(.+)$/i);
  if (item) {
    const parts = item[2].split('|').map(s=>s.trim());
    if (parts.length !== 3 || parts.some(s=>!s)) throw Error('Use name | description or organization | https://link');
    const [name, description, url] = parts;
    let link;
    try { link = new URL(url); } catch { throw Error('Provide a valid HTTPS link.'); }
    if (link.protocol !== 'https:' || link.username || link.password) throw Error('Use a public HTTPS link.');
    if (item[1].toLowerCase() === 'project') {
      if (link.hostname !== 'github.com' || link.pathname.split('/').filter(Boolean).length !== 2)
        throw Error('Use a GitHub repository URL for the project.');
      if ([...data.featured, ...data.practice].some(p=>p.repo?.toLowerCase()===url.toLowerCase())) throw Error('That repository is already listed.');
      data.featured.push({ name, description, repo:url, tag:'PROJECT', theme:'practice', stack:[] });
    } else {
      if (data.certifications.some(c=>c.title===name)) throw Error('That certificate is already listed.');
      data.certifications.push({ title:name, organization:description, url });
    }
    return { data, summary:'Add ' + name };
  }
  throw Error('Try “set tagline to …”, “set intro to …”, “set skills to HTML, CSS”, or “add project Name | Description | https://github.com/owner/repo”.');
}
export async function studioRoute(req, res, url, json) {
  if (!url.pathname.startsWith('/studio') && !url.pathname.startsWith('/api/studio/')) return false;
  const host = req.headers.host || '';
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) { json(res,403,{error:'Local access only'}); return true; }
  if (req.method === 'GET' && ['/studio','/studio.js','/studio.css'].includes(url.pathname)) {
    const file = { '/studio':'studio.html', '/studio.js':'studio-client.js', '/studio.css':'studio.css' }[url.pathname];
    const type = file.endsWith('.html') ? 'text/html' : file.endsWith('.css') ? 'text/css' : 'text/javascript';
    res.writeHead(200, { 'Content-Type':type, 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'" });
    res.end(await readFile(new URL('./' + file, import.meta.url))); return true;
  }
  if (req.method === 'GET' && url.pathname === '/api/studio/session') {
    if (req.headers['sec-fetch-site'] && !['same-origin','none'].includes(req.headers['sec-fetch-site'])) json(res,403,{error:'Forbidden'});
    else if (!ownerSession(req)) json(res,401,{error:'Owner login required'});
    else json(res,200,{token:ownerSession(req).csrf, githubConfigured:!!process.env.GITHUB_TOKEN, linkedinConfigured:!!(await linkedToken()), aiConfigured:!!process.env.OPENAI_API_KEY});
    return true;
  }
  if (req.method !== 'POST' || !sameOrigin(req) ||
      !req.headers['content-type']?.startsWith('application/json')) {
    json(res,403,{error:'Local studio authorization required'}); return true;
  }
  try {
    if (url.pathname === '/api/studio/login') {
      const input = await readJson(req, 2048);
      const status = loginOwner(req, res, input.key);
      json(res,status,{message:status === 200 ? 'Signed in' : status === 429 ? 'Too many attempts. Try again in a minute.' : 'Invalid owner key.'});
      return true;
    }
    const session = ownerSession(req);
    if (!csrfValid(req, session)) { json(res,403,{error:'Owner session required. Sign in again.'}); return true; }
    const input = await readJson(req);
    if (url.pathname === '/api/studio/logout') {
      logoutOwner(req,res); json(res,200,{message:'Signed out'}); return true;
    }
    if (url.pathname === '/api/studio/linkedin-start') {
      if (!process.env.LINKEDIN_CLIENT_ID || !process.env.LINKEDIN_CLIENT_SECRET)
        throw Error('Configure LinkedIn credentials in your local .env first.');
      const redirect = process.env.LINKEDIN_REDIRECT_URI || 'http://localhost:3001/auth/linkedin/callback';
      const redirectUrl = new URL(redirect);
      if (redirectUrl.protocol !== 'http:' || redirectUrl.host !== req.headers.host ||
          redirectUrl.pathname !== '/auth/linkedin/callback' || redirectUrl.search || redirectUrl.hash)
        throw Error('Open Studio using the same localhost address as LINKEDIN_REDIRECT_URI.');
      const auth = new URL('https://www.linkedin.com/oauth/v2/authorization');
      auth.search = new URLSearchParams({response_type:'code',client_id:process.env.LINKEDIN_CLIENT_ID,
        redirect_uri:redirect,state:createOAuthState(session),
        scope:process.env.LINKEDIN_SHARE_ENABLED === 'true' ? 'openid profile w_member_social' : 'openid profile'});
      json(res,200,{url:auth.toString()}); return true;
    }
    if (url.pathname === '/api/studio/ai-draft') {
      const message = String(input.message || '').trim().slice(0,4000);
      const file = validateAttachment(input.file);
      if (!message && !file) throw Error('Enter a request or attach a certificate.');
      const draft = await draftWithAI(message || 'Read this certificate and prepare a portfolio entry.', file);
      json(res,200,{draft});
    } else if (url.pathname === '/api/studio/preview') {
      const command = String(input.command || '').slice(0,4000);
      const remote = await gh('contents/' + path + '?ref=main');
      const source = JSON.parse(Buffer.from(remote.content,'base64').toString('utf8'));
      const file = input.publishFile === true ? validateAttachment(input.file) : null;
      const assetPath = file ? 'public/certificates/' + randomBytes(12).toString('hex') + '.' + file.extension : null;
      let finalCommand = command;
      if (file) {
        if (!/^add certificate /i.test(command)) throw Error('Attachments can be published with a certificate entry only.');
        const publicUrl = 'https://dxt-vikas10.github.io/portfolio/' + assetPath.slice('public/'.length);
        finalCommand = command.split('|').slice(0,2).join('|') + ' | ' + publicUrl;
      }
      const { data, summary } = parseCommand(finalCommand, source);
      const id = randomBytes(24).toString('hex');
      for (const [key,plan] of plans) if (plan.expires < Date.now()) plans.delete(key);
      plans.set(id,{ data, summary, sha:remote.sha, assetPath, file, expires:Date.now()+600000 });
      json(res,200,{ id, summary, data, assetPath, draft:'Portfolio update: ' + summary + '.\nhttps://dxt-vikas10.github.io/portfolio/' });
    } else if (url.pathname === '/api/studio/linkedin') {
      const draft = String(input.draft || '').trim();
      if (input.confirm !== true || !draft || draft.length > 3000) throw Error('Confirm a post of 1–3000 characters.');
      const id = await publishLinkedIn(draft);
      json(res,200,{message:'LinkedIn post published.',id});
    } else if (url.pathname === '/api/studio/publish') {
      const plan = plans.get(input.id);
      if (!plan || plan.expires < Date.now()) throw Error('Preview expired. Create a new preview.');
      if (input.confirm !== true) throw Error('Confirm the preview before publishing.');
      const content = Buffer.from(JSON.stringify(plan.data,null,2)+'\n').toString('base64');
      let commitUrl;
      if (plan.file) {
        // Publish the certificate and profile together in one Git commit.
        const ref = await gh('git/ref/heads/main');
        const head = await gh('git/commits/' + ref.object.sha);
        const current = await gh('contents/' + path + '?ref=' + ref.object.sha);
        if (current.sha !== plan.sha) throw Error('Profile changed on GitHub. Create a fresh preview.');
        const blobSha = await createCertificateBlob(gh, plan.file);
        const tree = await gh('git/trees', {method:'POST',body:JSON.stringify({
          base_tree:head.tree.sha, tree:[
            {path,mode:'100644',type:'blob',content:JSON.stringify(plan.data,null,2)+'\n'},
            {path:plan.assetPath,mode:'100644',type:'blob',sha:blobSha}
          ]
        })});
        const commit = await gh('git/commits',{method:'POST',body:JSON.stringify({message:plan.summary,tree:tree.sha,parents:[ref.object.sha]})});
        await gh('git/refs/heads/main',{method:'PATCH',body:JSON.stringify({sha:commit.sha,force:false})});
        commitUrl = commit.html_url;
      } else {
        const result = await gh('contents/' + path, { method:'PUT', body:JSON.stringify({
          message:plan.summary, branch:'main', sha:plan.sha, content
        }) });
        commitUrl = result.commit.html_url;
      }
      plans.delete(input.id);
      json(res,200,{ url:commitUrl, message:'GitHub commit created. Pages will deploy automatically.' });
    } else json(res,404,{error:'Not found'});
  } catch (e) { json(res,400,{error:e.message || 'Request failed'}); }
  return true;
}
