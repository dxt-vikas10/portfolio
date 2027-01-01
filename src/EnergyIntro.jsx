import { animate } from 'animejs';
import React, { useLayoutEffect, useRef, useState } from 'react';

export default function EnergyIntro({ onComplete }) {
  const [mobile] = useState(() => matchMedia('(max-width: 680px)').matches);
  const [reduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [saveData] = useState(() => !!navigator.connection?.saveData);
  const [status, setStatus] = useState(reduced ? 'paused' : 'loading');
  const dialog = useRef(null);
  const video = useRef(null);
  const title = useRef(null);
  const visiblePlayback = useRef(false);

  const play = (retry = false) => {
    const el = video.current;
    if (!el) return;
    el.muted = true;
    el.defaultMuted = true;
    el.playsInline = true;
    if (retry && el.error) el.load();
    setStatus('loading');
    el.play()?.catch(() => {
      if (video.current === el && !el.ended) setStatus('blocked');
    });
  };

  useLayoutEffect(() => {
    const modal = dialog.current;
    modal?.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const wait = setTimeout(() => setStatus(s => s === 'loading' ? 'waiting' : s), 1800);
    if (!reduced) play();
    const animation = !reduced && title.current
      ? animate(title.current, { y: [20, 0], opacity: [0, 1], duration: 1200, ease: 'outExpo' })
      : null;
    return () => { animation?.revert(); clearTimeout(wait); modal?.close(); document.body.style.overflow = old; };
  }, [reduced]);

  useLayoutEffect(() => {
    const el = video.current;
    if (!el) return;
    const visibility = () => {
      if (document.hidden) {
        el.pause();
      } else if (el.ended) {
        visiblePlayback.current = false;
        el.currentTime = 0;
        play(true);
      } else if (!reduced && el.paused && !el.ended) {
        play(true);
      }
    };
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, [reduced]);

  const finish = () => {
    const el = video.current;
    if (document.hidden || !visiblePlayback.current) return;
    onComplete();
  };

  const base = import.meta.env.BASE_URL;
  const source = mobile ? 'energy-cinema-mobile-v7.mp4' : saveData ? 'energy-cinema-lite-v6.mp4' : 'energy-cinema-v6.mp4';
  const poster = mobile ? 'energy-mobile-poster-v6.jpg' : 'energy-cinema-poster-v6.jpg';
  return <dialog ref={dialog} className="energy-intro" aria-label="Portfolio opening animation"
    onCancel={e => { e.preventDefault(); onComplete(); }}>
    <video ref={video} className="energy-video" src={base + source} poster={base + poster}
      muted autoPlay={!reduced} playsInline preload={reduced ? 'none' : 'auto'}
      onPlaying={() => { if (!document.hidden) visiblePlayback.current = true; setStatus('playing'); }}
      onWaiting={() => setStatus(s => s === 'playing' ? 'waiting' : s)}
      onEnded={finish} onError={() => setStatus('error')}/>
    <div className="intro-overlay" aria-hidden="true"><span>VIKAS DIXIT / PORTFOLIO</span><strong ref={title}>~DXT <span>DOMAIN</span></strong><small>DOMAIN EXPANSION</small></div>
    {['paused', 'blocked', 'waiting', 'error'].includes(status) &&
      <button className="intro-play" onClick={() => play(true)}>{status === 'error' ? 'Retry video' : 'Play animation'} ▶</button>}
    <button autoFocus className="intro-skip" onClick={onComplete}>Skip intro ↗</button>
  </dialog>;
}
