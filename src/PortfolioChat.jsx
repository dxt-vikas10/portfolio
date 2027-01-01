import React, { useEffect, useRef, useState } from 'react';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import { profile } from './profile';

export default function PortfolioChat() {
  const [open,setOpen]=useState(false);
  const [input,setInput]=useState('');
  const [messages,setMessages]=useState([{from:'guide',text:'Hi! Ask me about projects, skills or certificates.'}]);
  const end=useRef(null);
  const [messagesRef]=useAutoAnimate({duration:220});
  useEffect(()=>{if(open) end.current?.scrollIntoView({block:'nearest'});},[messages,open]);
  const projects=[...profile.featured,...profile.practice];
  function answer(q) {
    const text=q.toLowerCase();
    const project=projects.find(p=>text.includes(p.name.toLowerCase()));
    if(project) return project.name+' — '+project.description+' Skills: '+(project.stack?.join(', ')||'Web development')+'. '+(project.theme!=='practice'?'Open its card and choose Try preview. ':'')+(project.url?'Live demo: '+project.url:'');
    if(/cert|license|credential/.test(text)) return profile.certifications.map(c=>c.title+' · '+c.organization).join('\n');
    if(/skill|stack|technology/.test(text)) return profile.skills.join(', ')+'.';
    if(/project|demo|work|portfolio/.test(text)) return 'Featured projects: '+profile.featured.map(p=>p.name).join(', ')+'. Open Projects to see skills and try available previews.';
    if(/contact|linkedin|github/.test(text)) return 'LinkedIn: '+profile.linkedin+'\nGitHub: https://github.com/'+profile.github;
    return 'I can help with projects, skills, certificates and contact links. Try a project name.';
  }
  function send(q) {
    const value=q.trim().slice(0,300); if(!value) return;
    setMessages(m=>[...m,{from:'visitor',text:value},{from:'guide',text:answer(value)}]); setInput('');
  }
  return <aside className="portfolio-chat">
    {open && <section className="chat-panel" aria-label="Portfolio guide">
      <header><strong>Portfolio guide</strong><button onClick={()=>setOpen(false)} aria-label="Close chat">×</button></header>
      <div className="chat-messages" ref={messagesRef} aria-live="polite">{messages.map((m,i)=><div className={'chat-message '+m.from} key={i}>{m.text}</div>)}<div ref={end}/></div>
      <div className="chat-suggestions">{['Projects','Skills','Certificates'].map(q=><button key={q} onClick={()=>send(q)}>{q}</button>)}</div>
      <form onSubmit={e=>{e.preventDefault();send(input);}}><input aria-label="Ask portfolio guide" placeholder="Ask a question…" value={input} maxLength={300} onChange={e=>setInput(e.target.value)}/><button type="submit">Send</button></form>
      <small>Visitor guide · Answers from portfolio data</small>
      <a className="studio-link" href="http://localhost:3001/studio" target="_blank" rel="noreferrer">Owner Studio · local setup ↗</a>
    </section>}
    <button className="chat-toggle" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Close guide':'Chat with portfolio'}</button>
  </aside>;
}
