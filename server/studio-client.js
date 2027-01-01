const el = id => document.getElementById(id);
let token = '', plan = '';
const status = text => { el('status').textContent = text; };
async function request(path, body) {
  const res = await fetch(path, body ? {method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':token},body:JSON.stringify(body)} : {});
  const data = await res.json();
  if (!res.ok) throw Error(data.error || 'Request failed');
  return data;
}
async function loadSession() {
  try {
    const s=await request('/api/studio/session');
    token=s.token; el('login-panel').hidden=true; el('workspace').hidden=false;
    el('ai-draft').disabled=!s.aiConfigured;
    el('ai-status').textContent=s.aiConfigured?'AI drafting enabled.':'Set OPENAI_API_KEY in your local .env to enable AI drafting.';
    el('share').disabled=!s.linkedinConfigured; el('connect').hidden=s.linkedinConfigured;
    if (!s.githubConfigured) status('Configure GITHUB_TOKEN in local .env to preview and publish.');
  } catch { token=''; el('login-panel').hidden=false; el('workspace').hidden=true; }
}
loadSession();
el('login-form').addEventListener('submit',async e=>{
  e.preventDefault();
  try {
    await request('/api/studio/login',{key:el('owner-key').value});
    el('owner-key').value=''; el('login-status').textContent=''; await loadSession();
  } catch(error) { el('login-status').textContent=error.message; }
});
el('logout').addEventListener('click',async()=>{
  try { await request('/api/studio/logout',{}); invalidate(); await loadSession(); }
  catch(error) { status(error.message); }
});
el('connect').addEventListener('click',async()=>{
  try { const result=await request('/api/studio/linkedin-start',{}); location.assign(result.url); }
  catch(error) { status(error.message); }
});
document.querySelectorAll('[data-command]').forEach(b=>b.addEventListener('click',()=>{el('command').value=b.dataset.command; invalidate();}));
function invalidate(){ plan=''; el('review').hidden=true; }
el('command').addEventListener('input',invalidate);
el('attachment').addEventListener('change',invalidate);
el('publish-file').addEventListener('change',invalidate);
async function attachment() {
  const file=el('attachment').files[0];
  if (!file) return null;
  if (file.size>3145728 || !['image/png','image/jpeg','image/webp','application/pdf'].includes(file.type))
    throw Error('Choose a PNG, JPEG, WebP or PDF up to 3 MB.');
  const data=await new Promise((resolve,reject)=>{
    const reader=new FileReader(); reader.onload=()=>resolve(reader.result.split(',')[1]);
    reader.onerror=reject; reader.readAsDataURL(file);
  });
  return {type:file.type,base64:data};
}
el('ai-draft').addEventListener('click',async()=>{
  el('ai-draft').disabled=true; invalidate(); el('ai-status').textContent='Preparing draft…';
  try {
    const {draft}=await request('/api/studio/ai-draft',{message:el('request').value,file:await attachment()});
    if (draft.kind==='question') { el('ai-status').textContent=draft.reply; return; }
    let command='';
    if (draft.kind==='certificate') command='add certificate '+draft.name+' | '+draft.description+' | '+(draft.url || 'https://');
    else if (draft.kind==='project') command='add project '+draft.name+' | '+draft.description+' | '+(draft.url || 'https://github.com/');
    else if (draft.kind==='skills') command='set skills to '+draft.skills.join(', ');
    else command='set '+draft.kind+' to '+draft.description;
    el('command').value=command;
    el('ai-status').textContent=(draft.reply || 'Draft prepared.')+' Review the editable command below. Add a verification URL or choose to publish the attached certificate.';
  } catch(e) {el('ai-status').textContent=e.message;} finally {el('ai-draft').disabled=false;}
});
el('preview').addEventListener('click',async()=>{
  invalidate(); el('preview').disabled=true;
  try {
    const publishFile=el('publish-file').checked && /^add certificate /i.test(el('command').value.trim());
    const file=publishFile?await attachment():null;
    if (publishFile && !file) throw Error('Select a certificate file first.');
    const result=await request('/api/studio/preview',{command:el('command').value,publishFile,file});
    plan=result.id; el('summary').textContent=result.summary; el('data').textContent=JSON.stringify(result.data,null,2);
    el('draft').value=result.draft; el('review').hidden=false; el('publish').disabled=false; status(result.assetPath?'Preview ready. This certificate file will be public: '+result.assetPath:'Preview ready. Review before publishing.');
  } catch(e){status(e.message);} finally {el('preview').disabled=false;}
});
el('publish').addEventListener('click',async()=>{
  if(!plan || !confirm('Publish this reviewed change to the public GitHub repository?')) return;
  el('publish').disabled=true;
  try { const r=await request('/api/studio/publish',{id:plan,confirm:true}); plan=''; status(r.message);
    const a=document.createElement('a'); a.href=r.url; a.textContent=' View commit ↗'; a.target='_blank'; a.rel='noreferrer'; el('status').append(a);
  } catch(e){status(e.message); el('publish').disabled=false;}
});
el('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(el('draft').value); status('LinkedIn draft copied.');}catch{el('draft').focus();el('draft').select();status('Select and copy the draft.');}});

el('share').addEventListener('click',async()=>{
  const draft=el('draft').value.trim();
  if(!draft || !confirm('Publish this exact text as a public LinkedIn post?\n\n' + draft)) return;
  el('share').disabled=true;
  try {const r=await request('/api/studio/linkedin',{draft,confirm:true}); status(r.message);}
  catch(e){status(e.message + ' Check LinkedIn before retrying if the request timed out.'); el('share').disabled=false;}
});
