import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import net from 'node:net';
import http from 'node:http';
import { createCertificateBlob } from '../server/studio-publish.js';
import { validateAttachment } from '../server/studio-ai.js';

test('binary certificate is sent as an encoded Git blob', async () => {
  const bytes=Buffer.from('%PDF-1.7\n\x00\xff','latin1');
  const file=validateAttachment({type:'application/pdf',base64:bytes.toString('base64')});
  const sha='a'.repeat(40);
  const result=await createCertificateBlob(async (path,options)=>{
    assert.equal(path,'git/blobs');
    const body=JSON.parse(options.body);
    assert.equal(body.encoding,'base64');
    assert.deepEqual(Buffer.from(body.content,'base64'),bytes);
    return {sha};
  },file);
  assert.equal(result,sha);
  assert.throws(()=>validateAttachment({type:'application/pdf',base64:Buffer.from('not pdf').toString('base64')}));
});

test('owner authentication, host checks and OAuth malformed state', async t => {
  const socket=net.createServer().listen(0,'127.0.0.1');
  await once(socket,'listening');
  const port=socket.address().port;
  await new Promise(resolve=>socket.close(resolve));
  const key='test-owner-key-with-enough-entropy';
  const child=spawn(process.execPath,['server/index.js'],{env:{...process.env,PORT:String(port),
    STUDIO_OWNER_KEY:key,LINKEDIN_CLIENT_ID:'test',LINKEDIN_CLIENT_SECRET:'test',
    LINKEDIN_REDIRECT_URI:'http://localhost:'+port+'/auth/linkedin/callback'},stdio:['ignore','pipe','pipe']});
  t.after(()=>child.kill());
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Server exited');})]);
  const base='http://localhost:'+port;
  const post=(path,body,headers={})=>fetch(base+path,{method:'POST',headers:{
    Origin:base,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
  assert.equal((await fetch(base+'/api/studio/session')).status,401);
  assert.equal((await post('/api/studio/publish',{confirm:true})).status,403);
  assert.equal((await post('/api/studio/login',{key},{Origin:'https://attacker.example'})).status,403);
  assert.equal((await post('/api/studio/login',{key:'wrong'})).status,403);
  const login=await post('/api/studio/login',{key});
  assert.equal(login.status,200);
  const cookie=login.headers.get('set-cookie').split(';')[0];
  assert.match(login.headers.get('set-cookie'),/HttpOnly/);
  const session=await (await fetch(base+'/api/studio/session',{headers:{Cookie:cookie}})).json();
  assert.ok(session.token);
  assert.equal((await post('/api/studio/publish',{confirm:true},{Cookie:cookie})).status,403);
  const hostStatus=await new Promise((resolve,reject)=>{
    http.get(base+'/studio',{headers:{Host:'attacker.example'}},r=>{r.resume();resolve(r.statusCode);}).on('error',reject);
  });
  assert.equal(hostStatus,403);
  const headers={Cookie:cookie,'X-Studio-Token':session.token};
  const start=await post('/api/studio/linkedin-start',{},headers);
  assert.equal(start.status,200);
  const malformed=await fetch(base+'/auth/linkedin/callback?code=test&state='+encodeURIComponent('é'.repeat(64)),{headers:{Cookie:cookie}});
  assert.equal(malformed.status,400);
  assert.equal((await fetch(base+'/studio')).status,200);
  assert.equal((await post('/api/studio/logout',{},headers)).status,200);
  assert.equal((await fetch(base+'/api/studio/session',{headers:{Cookie:cookie}})).status,401);
});
