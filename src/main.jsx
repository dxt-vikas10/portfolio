import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, useReducedMotion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import HeroScene from './HeroScene';
import { profile } from './profile';
import './style.css';

gsap.registerPlugin(ScrollTrigger);

function Arrow({ diagonal = false }) {
  return <span aria-hidden="true" className="arrow">{diagonal ? '↗' : '→'}</span>;
}
function ProfileTimeline({ number, title, entries }) {
  if (!entries?.length) return null;
  return <section className="section profile-timeline">
    <div className="section-heading reveal"><div><div className="eyebrow"><span className="index">{number}</span> PROFILE</div><h2>{title}<span className="accent">.</span></h2></div></div>
    <div className="timeline-list">{entries.map((entry, i) => <article className="timeline-entry" key={i}>
      <div className="project-tag">{entry.period}</div>
      <div><h3>{entry.title}</h3><p className="timeline-org">{entry.organization}</p>{entry.description && <p>{entry.description}</p>}</div>
    </article>)}</div>
  </section>;
}
function App() {
  const root = useRef(null);
  const reduce = useReducedMotion();
  const [repos, setRepos] = useState([]);
  const [liveProfile, setLiveProfile] = useState(null);
  const [sync, setSync] = useState('Connecting');
  const [filter, setFilter] = useState('Featured');
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/profile', { signal: controller.signal });
        if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error('API unavailable');
        const data = await response.json();
        setRepos(data.repositories || []);
        setLiveProfile(data.linkedin || null);
        setSync(data.linkedinConnected ? 'Profile API connected' : 'GitHub synced');
      } catch {
        if (!controller.signal.aborted) {
          try {
            const response = await fetch('https://api.github.com/users/' + encodeURIComponent(profile.github) + '/repos?sort=updated&per_page=12', { signal: controller.signal });
            if (!response.ok) throw new Error('GitHub unavailable');
            const data = await response.json();
            setRepos(data.filter(r => !r.fork)); setSync('GitHub synced');
          } catch { if (!controller.signal.aborted) setSync('Offline'); }
        }
      }
    }
    load();
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (reduce) return;
    const lenis = new Lenis({ autoRaf: false, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = time => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    const context = gsap.context(() => {
      gsap.fromTo('.hero-copy', { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out' });
      gsap.to('.scene-wrap', { y: 100, opacity: 0.35, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.utils.toArray('.reveal').forEach(el => {
        gsap.fromTo(el, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.65, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      });
    }, root);
    return () => { context.revert(); gsap.ticker.remove(tick); lenis.destroy(); };
  }, [reduce]);
  const displayName = liveProfile?.name || profile.name;
  const nameParts = displayName.trim().split(/\s+/);
  const timelineSections = [
    { title: 'Experience', entries: profile.experience },
    { title: 'Education', entries: profile.education },
    { title: 'Certifications', entries: profile.certifications }
  ].filter(section => section.entries?.length);
  const sectionNumber = n => String(n).padStart(2, '0');
  const projects = filter === 'Featured' ? profile.featured : repos.map(r => ({
    name: r.name, description: r.description || 'GitHub repository', url: r.html_url, tag: r.language || 'REPOSITORY'
  }));
  return <div ref={root}>
    <header className="header">
      <a className="brand" href="#top" aria-label="Back to top"><span className="brand-mark">{profile.initials}<i>.</i></span><span className="brand-name">VIKAS DIXIT</span></a>
      <nav aria-label="Main navigation"><a href="#work">Work</a><a href="#about">About</a><a href="#contact">Contact</a></nav>
      <a className="header-cta" href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn <Arrow diagonal /></a>
    </header>
    <main>
      <section className="hero" id="top">
        <div className="hero-grid" aria-hidden="true" />
        <div className="scene-wrap"><HeroScene /></div>
        <div className="hero-copy">
          <div className="eyebrow"><span className="dot" /> PERSONAL PORTFOLIO</div>
          <h1>{nameParts.length > 1 ? <>{nameParts.slice(0, -1).join(" ")}<br /><span>{nameParts.at(-1)}.</span></> : <span>{displayName}.</span>}</h1>
          <p className="hero-role">{profile.role}</p>
          <p className="hero-intro">{profile.intro}</p>
          <div className="hero-actions">
            <motion.a className="primary" href="#work" whileHover={reduce ? {} : { y: -3 }} whileTap={{ scale: 0.97 }}>Explore work <Arrow /></motion.a>
            <a className="text-link" href={`https://github.com/${profile.github}`} target="_blank" rel="noreferrer">GitHub <Arrow diagonal /></a>
          </div>
        </div>
        <div className="scene-caption"><span>FIG. 01</span><span>INTERACTIVE FORM</span></div>
        <div className="hero-bottom"><a href="#work"><span className="scroll-icon">↓</span> SCROLL TO EXPLORE</a><span>PORTFOLIO / 01</span></div>
      </section>
      <section className="work section" id="work">
        <div className="section-heading reveal"><div><div className="eyebrow"><span className="index">01</span> SELECTED WORK</div><h2>Projects<span className="accent">.</span></h2></div><span className="sync"><span className="dot" /> {sync}</span></div>
        <div className="tabs" role="group" aria-label="Project selection">
          {['Featured', 'GitHub repos'].map(item => <button key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}
        </div>
        <div className="project-grid">
          {projects.map((project, i) => <motion.a key={project.name} className="project" href={project.url} target="_blank" rel="noreferrer" whileHover={reduce ? {} : { y: -4 }} transition={{ duration: 0.2 }}>
            <div className={`project-art art-${i % 4}`} aria-hidden="true"><div className="art-grid" /><div className="art-shape" /><span className="art-number">{String(i + 1).padStart(2, '0')}</span></div>
            <div className="project-info"><div className="project-tag">{project.tag}</div><h3>{project.name} <Arrow diagonal /></h3><p>{project.description}</p></div>
          </motion.a>)}
        </div>
        {filter === 'GitHub repos' && repos.length === 0 && <p className="muted">{sync === 'Connecting' ? 'Loading repositories…' : 'Repositories are unavailable right now. Visit GitHub to see the latest work.'}</p>}
      </section>
      <section className="about section" id="about">
        <div className="section-heading reveal"><div><div className="eyebrow"><span className="index">02</span> ABOUT</div><h2>Behind the work<span className="accent">.</span></h2></div></div>
        <div className="about-content reveal">{liveProfile?.picture && <img className="profile-photo" src={liveProfile.picture} alt="" />}<p>{profile.intro}</p><div className="skills">{profile.skills.map(skill => <span key={skill}>{skill}</span>)}</div></div>
      </section>
      {timelineSections.map((section, i) => <ProfileTimeline key={section.title} number={sectionNumber(i + 3)} {...section} />)}
      <section className="contact section" id="contact">
        <div className="eyebrow"><span className="index">{sectionNumber(3 + timelineSections.length)}</span> CONTACT</div>
        <h2>Let’s connect<span className="accent">.</span></h2>
        <a className="primary" href={profile.linkedin} target="_blank" rel="noreferrer">Find me on LinkedIn <Arrow diagonal /></a>
      </section>
    </main>
    <footer><span>© {new Date().getFullYear()} {profile.name}</span><a href="#top">Back to top ↑</a></footer>
  </div>;
}
createRoot(document.getElementById('root')).render(<App />);
