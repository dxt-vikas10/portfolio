import { animate } from 'animejs';
import React, { useEffect, useRef, useState } from 'react';

export default function EnergyIntro() {
  const [open, setOpen] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [lite] = useState(() => window.innerWidth < 700 || navigator.connection?.saveData);
  const dialog = useRef(null);
  const video = useRef(null);
  const title = useRef(null);
  const close = () => setOpen(false);
  useEffect(() => {
    const replay = () => setOpen(true);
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
    video.current?.play().catch(() => {});
    const animation = title.current ? animate(title.current, { y: [20, 0], opacity: [0, 1], duration: 1200, ease: 'outExpo' }) : null;
    return () => { animation?.revert(); clearTimeout(timeout); modal?.close(); document.body.style.overflow = old; };
  }, [open]);
  if (!open) return null;
  return <dialog ref={dialog} className="energy-intro" aria-label="Portfolio opening animation" onCancel={e => { e.preventDefault(); close(); }}>
    <video ref={video} className="energy-video" src={import.meta.env.BASE_URL + (lite ? 'energy-cinema-lite-v5.mp4' : 'energy-cinema-v5.mp4')} muted autoPlay playsInline onEnded={close} onError={close}/>
    <div className="intro-overlay" aria-hidden="true"><span>VIKAS DIXIT / PORTFOLIO</span><strong ref={title}>~DXT <span>DOMAIN</span></strong><small>DOMAIN EXPANSION</small></div>
    <button autoFocus className="intro-skip" onClick={close}>Skip intro ↗</button>
  </dialog>;
}
