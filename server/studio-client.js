const el = id => document.getElementById(id);
let token = '', plan = '';
const status = text => { el('status').textContent = text; };
async function request(path, body) {
  const res = await fetch(path, body ? {method:'POST',headers:{'Content-Type':'application/json','X-Studio-Token':token},body:JSON.stringify(body)} : {});
  const data = await res.json();
  if (!res.ok) throw Error(data.error || 'Request failed');
  return data;
}
request('/api/studio/session').then(s=>{token=s.token; el('share').disabled=!s.linkedinConfigured; el('connect').hidden=s.linkedinConfigured; if (!s.githubConfigured) status('Configure GITHUB_TOKEN in local .env to preview and publish.');}).catch(e=>status(e.message));
document.querySelectorAll('[data-command]').forEach(b=>b.addEventListener('click',()=>{el('command').value=b.dataset.command; invalidate();}));
function invalidate(){ plan=''; el('review').hidden=true; }
el('command').addEventListener('input',invalidate);
el('preview').addEventListener('click',async()=>{
  invalidate(); el('preview').disabled=true;
  try {
    const result=await request('/api/studio/preview',{command:el('command').value});
    plan=result.id; el('summary').textContent=result.summary; el('data').textContent=JSON.stringify(result.data,null,2);
    el('draft').value=result.draft; el('review').hidden=false; el('publish').disabled=false; status('Preview ready. Review before publishing.');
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
