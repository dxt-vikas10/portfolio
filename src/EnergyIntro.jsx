import { animate } from 'animejs';
import React, { useEffect, useRef, useState } from 'react';

export default function EnergyIntro() {
  const [open, setOpen] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [mobile] = useState(() => matchMedia('(max-width: 680px)').matches);
  const [saveData] = useState(() => !!navigator.connection?.saveData);
  const [status, setStatus] = useState('loading');
  const dialog = useRef(null);
  const video = useRef(null);
  const title = useRef(null);
  const close = () => setOpen(false);

  // Calling play from the button also covers browsers that require a gesture.
  const play = (retry = false) => {
    const el = video.current;
    if (!el) return;
    el.muted = true;
    el.defaultMuted = true;
    el.playsInline = true;
    if (retry && el.error) el.load();
    const request = el.play();
    request?.catch(() => {
      if (video.current === el && !el.ended) setStatus('blocked');
    });
  };

  useEffect(() => {
    const replay = () => { setStatus('loading'); setOpen(true); };
    window.addEventListener('replay-energy-intro', replay);
    return () => window.removeEventListener('replay-energy-intro', replay);
  }, []);

  useEffect(() => {
    if (!open) return;
    const modal = dialog.current;
    modal?.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // Slow connections get a visible play control instead of a timed-out intro.
    const wait = setTimeout(() => setStatus(s => s === 'loading' ? 'waiting' : s), 1800);
    play();
    const animation = title.current ? animate(title.current, { y: [20, 0], opacity: [0, 1], duration: 1200, ease: 'outExpo' }) : null;
    return () => { animation?.revert(); clearTimeout(wait); modal?.close(); document.body.style.overflow = old; };
  }, [open]);

  if (!open) return null;
  const base = import.meta.env.BASE_URL;
  const source = mobile ? 'energy-cinema-mobile-v7.mp4' : saveData ? 'energy-cinema-lite-v6.mp4' : 'energy-cinema-v6.mp4';
  const poster = mobile ? 'energy-mobile-poster-v6.jpg' : 'energy-cinema-poster-v6.jpg';
  return <dialog ref={dialog} className="energy-intro" aria-label="Portfolio opening animation" onCancel={e => { e.preventDefault(); close(); }}>
    <video ref={video} className="energy-video" src={base + source} poster={base + poster}
      muted autoPlay playsInline preload="auto" onPlaying={() => setStatus('playing')}
      onWaiting={() => setStatus(s => s === 'playing' ? 'waiting' : s)}
      onEnded={close} onError={() => setStatus('error')}/>
    <div className="intro-overlay" aria-hidden="true"><span>VIKAS DIXIT / PORTFOLIO</span><strong ref={title}>~DXT <span>DOMAIN</span></strong><small>DOMAIN EXPANSION</small></div>
    {['blocked', 'waiting', 'error'].includes(status) && <button className="intro-play" onClick={() => play(true)}>{status === 'error' ? 'Retry video' : 'Play animation'} ▶</button>}
    <button autoFocus className="intro-skip" onClick={close}>Skip intro ↗</button>
  </dialog>;
}
