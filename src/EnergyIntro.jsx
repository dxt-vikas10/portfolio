import { animate } from 'animejs';
import React, { useEffect, useRef, useState } from 'react';

export default function EnergyIntro() {
  const [open, setOpen] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [mobile] = useState(() => matchMedia('(max-width: 680px)').matches);
  const [saveData] = useState(() => !!navigator.connection?.saveData);
  const [needsPlay, setNeedsPlay] = useState(false);
  const [failed, setFailed] = useState(false);
  const dialog = useRef(null);
  const video = useRef(null);
  const title = useRef(null);
  const close = () => setOpen(false);
  const play = () => {
    const el = video.current;
    if (!el) return;
    el.muted = true;
    el.playsInline = true;
    el.play().then(() => setNeedsPlay(false)).catch(() => setNeedsPlay(true));
  };

  useEffect(() => {
    const replay = () => { setNeedsPlay(false); setFailed(false); setOpen(true); };
    window.addEventListener('replay-energy-intro', replay);
    return () => window.removeEventListener('replay-energy-intro', replay);
  }, []);

  useEffect(() => {
    if (!open) return;
    const modal = dialog.current;
    modal?.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timeout = setTimeout(close, 9500);
    play();
    const animation = title.current ? animate(title.current, { y: [20, 0], opacity: [0, 1], duration: 1200, ease: 'outExpo' }) : null;
    return () => { animation?.revert(); clearTimeout(timeout); modal?.close(); document.body.style.overflow = old; };
  }, [open]);

  if (!open) return null;
  const base = import.meta.env.BASE_URL;
  const source = mobile && !saveData ? 'energy-cinema-mobile-v6.mp4' : saveData ? 'energy-cinema-lite-v6.mp4' : 'energy-cinema-v6.mp4';
  const poster = mobile ? 'energy-mobile-poster-v6.jpg' : 'energy-cinema-poster-v6.jpg';
  return <dialog ref={dialog} className="energy-intro" aria-label="Portfolio opening animation" onCancel={e => { e.preventDefault(); close(); }}>
    {!failed && <video ref={video} className="energy-video" src={base + source} poster={base + poster}
      muted autoPlay playsInline preload="auto" onPlaying={() => setNeedsPlay(false)}
      onEnded={close} onError={() => { setFailed(true); setNeedsPlay(false); }}/>}
    {failed && <img className="energy-video" src={base + poster} alt="" />}
    <div className="intro-overlay" aria-hidden="true"><span>VIKAS DIXIT / PORTFOLIO</span><strong ref={title}>~DXT <span>DOMAIN</span></strong><small>DOMAIN EXPANSION</small></div>
    {needsPlay && !failed && <button className="intro-play" onClick={play}>Play animation ▶</button>}
    <button autoFocus className="intro-skip" onClick={close}>Skip intro ↗</button>
  </dialog>;
}
