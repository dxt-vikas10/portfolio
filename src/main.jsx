import React, { useEffect, useRef, useState } from 'react';
import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import '@fontsource-variable/space-grotesk';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import EnergyIntro from './EnergyIntro';
import EnergyVideo from './EnergyVideo';
import GazeLink from './GazeLink';
import ProjectDemo from './ProjectDemo';
import PortfolioChat from './PortfolioChat';
import AnimatedNumber from './AnimatedNumber';
import ShimmerLink from './ShimmerLink';
import { useSpring, animated } from '@react-spring/web';
import PuzzleCursor from './PuzzleCursor';
import { profile } from './profile';
import './style.css';

const RiveLab = lazy(() => import('./RiveLab'));
gsap.registerPlugin(ScrollTrigger);
const sections = [
  { id: 'top', label: 'Overview', number: '00' },
  { id: 'work', label: 'Projects', number: '01' },
  { id: 'about', label: 'About', number: '02' },
  { id: 'credentials', label: 'Credentials', number: '03' },
  { id: 'contact', label: 'Contact', number: '04' }
];
function Icon({ name, size = 18 }) {
  const paths = {
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    diagonal: <><path d="M6 18 18 6M8 6h10v10" /></>,
    down: <><path d="M12 4v15M6 13l6 6 6-6" /></>,
    command: <><path d="M9 8V6a2 2 0 1 0-2 2h10a2 2 0 1 0-2-2v12a2 2 0 1 0 2-2H7a2 2 0 1 0 2 2z" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    code: <><path d="m8 7-5 5 5 5m8-10 5 5-5 5m-3-13-2 16" /></>,
    github: <path d="M9 19c-4 1-4-2-6-3m12 6v-4a3.5 3.5 0 0 0-1-2.7c3.3-.4 6.8-1.6 6.8-7.2A5.6 5.6 0 0 0 19.3 4 5.2 5.2 0 0 0 19.1 0S17.9-.4 15 1.5a14 14 0 0 0-7 0C5.1-.4 3.9 0 3.9 0a5.2 5.2 0 0 0-.2 4A5.6 5.6 0 0 0 2.2 8.1c0 5.6 3.5 6.8 6.8 7.2A3.5 3.5 0 0 0 8 18v4" />,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
function Mark() {
  return <svg className="mark" viewBox="0 0 40 40" aria-hidden="true"><path d="M4 8h7l9 20 9-20h7L23 34h-6L4 8Z" fill="currentColor"/><path d="M21 6h14l-3 5H19z" fill="currentColor" opacity=".55"/></svg>;
}
function ProjectVisual({ theme, index }) {
  return <div className={'project-visual ' + (theme || 'generic')} aria-hidden="true">
    <div className="visual-grid" />
    <div className="visual-top"><span>FIG / {String(index + 1).padStart(2, '0')}</span><span>● ● ●</span></div>
    {theme === 'gaze' ? <div className="gaze-art"><div className="eye-outline"><div className="eye-iris"><div /></div></div><span className="cross c1">+</span><span className="cross c2">+</span></div>
      : theme === 'cart' ? <div className="cart-art"><div className="cart-window"><i/><i/><i/><div className="cart-bars"><b/><b/><b/></div></div><div className="cart-tile">N<span>↗</span></div></div>
      : theme === 'nexus' ? <div className="nexus-art">
        <svg viewBox="0 0 240 140" fill="none"><g className="network-lines"><path d="M22 98 74 34 121 77 168 28 219 93 121 77 71 119 22 98M74 34l-3 85m97-91 4 91 47-26m-47 26-51-42"/></g>{[[22,98],[74,34],[121,77],[168,28],[219,93],[71,119],[172,119]].map(([x,y],j)=><g key={j}><circle className="network-pulse" cx={x} cy={y} r="9"/><circle cx={x} cy={y} r={j===2?5:3}/></g>)}</svg>
      </div> : theme === 'attend' ? <div className="attend-art"><div className="qr-frame"><div className="qr-pattern">{Array.from({length:81},(_,j)=><i key={j} className={(j*17+j*j*3)%11<5?'lit':''}/>)}</div><span className="scan-line"/></div></div>
      : <div className="generic-art"><Icon name="code" size={64}/></div>}
    <div className="visual-bottom">INTERFACE STUDY <span>↗</span></div>
  </div>;
}
function App() {
  const root = useRef(null), dialog = useRef(null), search = useRef(null);
  const reduce = useReducedMotion();
  const [introActive, setIntroActive] = useState(true);
  useEffect(() => {
    // Mobile browsers can restore a finished page from the back/forward cache.
    const onPageShow = event => {
      if (event.persisted) setIntroActive(true);
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);
  const [active, setActive] = useState('top');
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('Featured');
  const [repos, setRepos] = useState([]);
  const [feed, setFeed] = useState('Loading');
  const { scrollYProgress } = useScroll();
  const frameOpacity = useTransform(scrollYProgress, [0, 1], [.65, .90]);
  const [menu, setMenu] = useState(false);
  const [expandedDomain, setExpandedDomain] = useState(false);
  const [videoPaused, setVideoPaused] = useState(() => {
    try { return localStorage.getItem('energy-video') === 'off'; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem('energy-video', videoPaused ? 'off' : 'on'); } catch {}
  }, [videoPaused]);
  useEffect(() => {
    const escape = e => { if (e.key === 'Escape') setExpandedDomain(false); };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, []);
  const [cursorEnabled, setCursorEnabled] = useState(() => {
    try { return localStorage.getItem('pixel-cursor') !== 'off'; } catch { return true; }
  });
  const [projectQuery, setProjectQuery] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [demo, setDemo] = useState(null);
  const [motionLab, setMotionLab] = useState(false);
  const [springStyle, springApi] = useSpring(() => ({scale:1, config:{tension:220,friction:18}}));
  useEffect(() => {
    try { localStorage.setItem('pixel-cursor', cursorEnabled ? 'on' : 'off'); } catch {}
  }, [cursorEnabled]);
  useEffect(() => {
    const controller = new AbortController();
    const loadRepos = async () => {
      const all = [];
      for (let page = 1; ; page++) {
        const r = await fetch('https://api.github.com/users/' + profile.github + '/repos?sort=updated&per_page=100&page=' + page, { signal: controller.signal });
        if (!r.ok) throw Error();
        const data = await r.json();
        all.push(...data);
        if (data.length < 100) break;
      }
      setRepos(all.filter(r => !r.fork && !r.private && r.name.toLowerCase() !== 'portfolio'));
      setFeed('Synced');
    };
    loadRepos().catch(() => { if (!controller.signal.aborted) setFeed('Unavailable'); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const onKey = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(p => !p); setQuery(''); }
      if (e.key === 'Escape') { setPalette(false); setMenu(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => {
    if (palette) { dialog.current?.showModal(); search.current?.focus(); }
    else if (dialog.current?.open) dialog.current.close();
  }, [palette]);
  useEffect(() => {
    if (introActive) return;
    let lenis;
    const tick = time => lenis?.raf(time * 1000);
    if (!reduce) {
      lenis = new Lenis({ autoRaf: false, anchors: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(tick);
    }
    const context = gsap.context(() => {
      if (!reduce) {
        gsap.from('.intro-line', { y: 32, opacity: 0, stagger: .11, duration: .9, ease: 'power3.out' });
        gsap.fromTo('.field-stage', { opacity: 0, scale: .92 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'power2.out' });
        gsap.utils.toArray('.reveal').forEach(el => gsap.fromTo(el, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: .7, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 94%', once: true } }));
      }
      sections.forEach(s => ScrollTrigger.create({
        trigger: '#' + s.id, start: 'top 42%', end: 'bottom 42%',
        onEnter: () => setActive(s.id), onEnterBack: () => setActive(s.id)
      }));
    }, root);
    return () => { context.revert(); gsap.ticker.remove(tick); lenis?.destroy(); };
  }, [reduce, introActive]);
  useEffect(() => {
    if (reduce || introActive) return;
    const move = e => {
      const card = e.target.closest('.project-card, .about-panel, .contact-panel');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--light-x', (e.clientX - rect.left) + 'px');
      card.style.setProperty('--light-y', (e.clientY - rect.top) + 'px');
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, [reduce, introActive]);
  const go = id => {
    setPalette(false); setMenu(false);
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth' });
    history.replaceState(null, '', '#' + id);
  };
  const curated = [...profile.featured, ...profile.practice];
  const known = new Set(curated.filter(p => p.repo).map(p => p.repo.toLowerCase()));
  const privateShowcase = new Set(['hakathon-1.0']);
  const extra = repos.filter(r => !privateShowcase.has(r.name.toLowerCase()) && !known.has(r.html_url.toLowerCase())).map(r => ({
    name: r.name, description: r.description || 'Explore this repository on GitHub.',
    repo: r.html_url, url: /^https:\/\//.test(r.homepage || '') ? r.homepage : undefined,
    tag: (r.language || 'REPOSITORY').toUpperCase(), theme: 'practice', stack: r.language ? [r.language] : []
  }));
  const projects = (tab === 'Featured' ? profile.featured : [...curated, ...extra])
    .filter(p => (p.name + ' ' + p.tag + ' ' + p.description).toLowerCase().includes(projectQuery.toLowerCase().trim()));
  const actions = sections.map(s => ({ label: s.label, hint: 'Navigate', run: () => go(s.id) }));
  const matches = actions.filter(a => a.label.toLowerCase().includes(query.toLowerCase()));
  // Mount the portfolio only after the opening video finishes or is skipped.
  if (introActive) return <div className="app intro-only" ref={root}>
    <EnergyIntro onComplete={() => setIntroActive(false)}/>
  </div>;
  return <div className={expandedDomain ? "app domain-active" : "app"} ref={root}>
    <EnergyVideo ambient paused={videoPaused || !!reduce}/>
    <PuzzleCursor enabled={cursorEnabled && !reduce}/>
    <motion.div className="viewport-frame" aria-hidden="true"
      initial={false} style={{ opacity: reduce ? 0.45 : frameOpacity }}>
      <i/><i/><i/><i/>
    </motion.div>
    <motion.div className="reading-progress" style={{ scaleX: scrollYProgress }} />
    <header className="site-header">
      <a className="identity" href="#top" onClick={e => { e.preventDefault(); go('top'); }} aria-label="Vikas Dixit, home">
        <span className="logo-box"><Mark /></span><span className="identity-name">VIKAS DIXIT<small>PORTFOLIO / {new Date().getFullYear()}</small></span>
      </a>
      <nav className={menu ? 'nav open' : 'nav'} aria-label="Main navigation">
        {sections.slice(1).map(s => <a key={s.id} href={'#' + s.id} className={active === s.id ? 'active' : ''} onClick={e => { e.preventDefault(); go(s.id); }}>{s.label}</a>)}
      </nav>
      <div className="header-actions">
        <button className="command-button" onClick={() => { setQuery(''); setPalette(true); }} aria-label="Open navigation commands"><Icon name="command" size={16}/><span>K</span></button>
        <a className="header-link" href={profile.github && 'https://github.com/' + profile.github} target="_blank" rel="noreferrer"><Icon name="github" size={17}/> <span>GitHub</span> <Icon name="diagonal" size={14}/></a>
        <button className="menu-button" onClick={() => setMenu(m => !m)} aria-expanded={menu} aria-label="Toggle navigation">☰</button>
      </div>
    </header>
    <main>
      <section id="top" className="hero">
        <div className="hero-atmosphere" aria-hidden="true"/>
        <div className="hero-grid" aria-hidden="true"/>
        <div className="hero-inner">
          <div className="hero-content">
            <div className="eyebrow intro-line"><span className="signal"/> DEVELOPER PORTFOLIO <span className="eyebrow-line"/></div>
            <h1><span className="intro-line">Vikas</span><span className="intro-line gradient-text">Dixit<span className="period">.</span></span></h1>
            <div className="hero-description intro-line"><span className="role-pill"><span className="signal"/> AI & ML STUDENT</span>
              <p>{profile.tagline}<br/><span>Creative frontend · Python · AI experiments</span></p>
            </div>
            <div className="hero-actions intro-line">
              <ShimmerLink href="#work" onClick={e => { e.preventDefault(); go('work'); }}>Explore projects <Icon name="arrow"/></ShimmerLink>
              <a className="button-secondary" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn <Icon name="diagonal" size={16}/></a>
              <a className="button-secondary" href={import.meta.env.BASE_URL + "portfolio-showcase.pdf"} target="_blank" rel="noreferrer">Portfolio deck <Icon name="diagonal" size={16}/></a>
            </div>
          </div>
          <div className="field-stage domain-stage">
            <EnergyVideo expanded={expandedDomain} paused={videoPaused || !!reduce}/>
            <div className="scene-halo" aria-hidden="true"/>
            <div className="domain-stage-controls">
              <span className="domain-indicator"><i/> {expandedDomain ? 'DOMAIN ACTIVE' : 'DOMAIN STANDBY'}</span>
              <animated.button className="domain-trigger" style={reduce?{}:springStyle} onPointerDown={()=>springApi.start({scale:.96,immediate:!!reduce})} onPointerUp={()=>springApi.start({scale:1,immediate:!!reduce})} onPointerLeave={()=>springApi.start({scale:1,immediate:!!reduce})} aria-pressed={expandedDomain} onClick={()=>setExpandedDomain(v=>!v)}>{expandedDomain ? 'Close domain −' : 'Expand domain ↗'}</animated.button>
            </div>
          </div>
        </div>
        <div className="hero-footer"><a href="#work" onClick={e => { e.preventDefault(); go('work'); }}><span className="scroll-circle"><Icon name="down" size={15}/></span> SCROLL TO EXPLORE</a><button className="intro-replay" onClick={() => setIntroActive(true)}>Play intro ▶</button><span className="hero-coordinates">VD / DIGITAL SPACE <b>●</b></span></div>
      </section>
      <div className="skill-strip" aria-label="Technology focus"><span className="strip-title">TECH STACK</span><div className="strip-items">{profile.skills.map(s => <span key={s}><i>✳</i>{s}</span>)}</div></div>
      <GazeLink/>
      <section id="work" className="content-section work-section">
        <div className="section-top reveal"><div><div className="eyebrow"><span className="section-index">01</span> PROJECT ARCHIVE</div><h2>Selected work<span className="accent">.</span></h2></div>
          <div className="filter-group" aria-label="Project filter">{['Featured', 'GitHub'].map(t => <button key={t} className={tab === t ? 'selected' : ''} aria-pressed={tab === t} onClick={() => { setTab(t); setProjectQuery(''); }}>{t === 'GitHub' ? 'All projects' : t}</button>)}</div>
        </div>
        <div className="archive-tools">
          <p className="feed-status"><AnimatedNumber value={projects.length}/> projects · {feed === 'Synced' ? 'GitHub synced' : feed === 'Loading' ? 'Syncing GitHub…' : 'Curated archive available'}</p>
          <input aria-label="Search projects" placeholder="Search projects…" value={projectQuery} onChange={e => setProjectQuery(e.target.value)}/>
        </div>
        <div className="project-grid">
          {projects.map((p, i) => <motion.article className="project-card reveal" key={p.name} whileHover={reduce ? {} : { y: -5 }} transition={{ duration: .22 }}>
            {p.url || p.repo ? <a href={p.url || p.repo} className="visual-link" target="_blank" rel="noreferrer" aria-label={'Open ' + p.name}><ProjectVisual theme={p.theme} index={i}/></a> : <ProjectVisual theme={p.theme} index={i}/>}
            <div className="card-body"><div className="card-tag">{p.tag}</div><h3>{p.name}</h3><p>{p.description}</p>
              {!!p.stack?.length && <div className="project-stack">{p.stack.map(t => <span key={t}>{t}</span>)}</div>}
              <div className="card-links">{p.url && <a href={p.url} target="_blank" rel="noreferrer">Live demo <Icon name="diagonal" size={15}/></a>}{p.repo && <a href={p.repo} target="_blank" rel="noreferrer"><Icon name="code" size={16}/> Source</a>}
                {['nexus','attend','gaze','cart'].includes(p.theme) && <button className="details-button" aria-expanded={demo === p.name} onClick={()=>setDemo(demo === p.name ? null : p.name)}>{demo === p.name ? 'Close preview −' : 'Try preview ▶'}</button>}
                <button className="details-button" aria-expanded={expanded === p.name} onClick={() => setExpanded(expanded === p.name ? null : p.name)}>{expanded === p.name ? 'Less −' : 'Details +'}</button></div>
              {demo === p.name && <ProjectDemo key={p.name} project={p}/>}
              {expanded === p.name && <div className="project-detail"><b>Project record</b><span>Creator profile · {profile.name}</span>{p.repo && <a href={p.repo} target="_blank" rel="noreferrer">View repository and attribution ↗</a>}</div>}
            </div>
          </motion.article>)}
        </div>
        {!projects.length && <p className="feed-status">No matching projects. Try another search.</p>}
      </section>
      <section id="about" className="content-section about-section">
        <div className="section-top reveal"><div><div className="eyebrow"><span className="section-index">02</span> PROFILE</div><h2>Behind the code<span className="accent">.</span></h2></div></div>
        <div className="about-grid reveal"><div className="about-panel"><div className="panel-label"><Icon name="code"/> ABOUT ME</div><p>{profile.intro}</p><div className="skill-tags">{profile.skills.map(s => <span key={s}>{s}</span>)}</div></div>
          <div className="about-panel education-panel"><div className="panel-label">◇ &nbsp; EDUCATION</div>{profile.education.map(e => <div key={e.title}><h3>{e.title}</h3><p>{e.organization}</p><span className="education-period">{e.period}</span></div>)}</div></div>
      </section>
      <section id="credentials" className="content-section credentials-section">
        <div className="section-top reveal"><div><div className="eyebrow"><span className="section-index">03</span> CREDENTIALS</div><h2>Learning record<span className="accent">.</span></h2></div></div>
        <div className="credential-grid">
          {profile.certifications.map(c => <article className="about-panel" key={c.title}><div className="panel-label">CERTIFICATE · {c.date}</div><h3>{c.title}</h3><p>{c.organization}</p>{c.url && <a className="credential-link" href={c.url} target="_blank" rel="noreferrer">Verify credential ↗</a>}</article>)}
        </div>
      </section>
      <section id="contact" className="content-section contact-section">
        <div className="contact-panel reveal"><div className="eyebrow"><span className="section-index">04</span> CONTACT</div><h2>Let’s connect<span className="accent">.</span></h2><p>Find me on GitHub and LinkedIn.</p><div className="hero-actions"><a className="button-primary" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn <Icon name="diagonal"/></a><a className="button-secondary" href={'https://github.com/' + profile.github} target="_blank" rel="noreferrer">GitHub <Icon name="diagonal"/></a></div></div>
      </section>
    </main>
    <PortfolioChat/>
    {motionLab && <section className="content-section"><div className="about-panel"><Suspense fallback={<p>Loading motion preview…</p>}><RiveLab/></Suspense></div></section>}
    <footer><button aria-pressed={videoPaused} onClick={()=>setVideoPaused(v=>!v)}>{videoPaused?'Resume energy video':'Pause energy video'}</button><button aria-expanded={motionLab} onClick={()=>setMotionLab(v=>!v)}>{motionLab?'Close motion preview':'Rive motion preview'}</button><span>© {new Date().getFullYear()} {profile.name} · All rights reserved unless stated otherwise</span><button aria-pressed={cursorEnabled} onClick={() => setCursorEnabled(v => !v)}>Pixel cursor {cursorEnabled ? 'on' : 'off'}</button><button onClick={() => go('top')}>Back to top ↑</button></footer>
    <dialog ref={dialog} className="palette" onClose={() => setPalette(false)} onClick={e => { if (e.target === dialog.current) setPalette(false); }}>
      <div className="palette-inner"><div className="palette-head"><Icon name="command"/><span>Navigate portfolio</span><button onClick={() => setPalette(false)} aria-label="Close navigation"><Icon name="close"/></button></div>
        <input ref={search} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search sections…" onKeyDown={e => { if (e.key === 'Enter' && matches[0]) matches[0].run(); }}/>
        <div className="palette-results">{matches.map(a => <button key={a.label} onClick={a.run}>{a.label}<Icon name="arrow" size={16}/></button>)}{!matches.length && <p>No matching sections.</p>}</div>
        <small>ESC TO CLOSE</small>
      </div>
    </dialog>
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
