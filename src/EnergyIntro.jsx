import React, { useEffect, useRef, useState } from 'react';
import DomainAtmosphere from './DomainAtmosphere';

export default function EnergyIntro() {
  const [open, setOpen] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [lite] = useState(() => window.innerWidth < 700 || navigator.connection?.saveData);
  const dialog = useRef(null);
  const video = useRef(null);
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
    const timeout = setTimeout(close, 8500);
    video.current?.play().catch(() => {});
    return () => { clearTimeout(timeout); modal?.close(); document.body.style.overflow = old; };
  }, [open]);
  if (!open) return null;
  return <dialog ref={dialog} className="energy-intro" aria-label="Portfolio opening animation" onCancel={e => { e.preventDefault(); close(); }}>
    <video ref={video} className="energy-video" src={import.meta.env.BASE_URL + (lite ? 'energy-opening-lite-v3.mp4' : 'energy-opening-v3.mp4')} muted autoPlay playsInline onEnded={close} onError={close}/>
    <DomainAtmosphere expanded/>
    <div className="intro-overlay" aria-hidden="true"><span>VIKAS DIXIT / PORTFOLIO</span><strong>Domain<span>.</span></strong><small>EXPANSION SEQUENCE</small></div>
    <button autoFocus className="intro-skip" onClick={close}>Skip intro ↗</button>
  </dialog>;
}
