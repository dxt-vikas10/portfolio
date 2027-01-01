import React, { useEffect, useRef } from 'react';

// A cached, silent loop supplies the energy effects across the portfolio.
export default function EnergyVideo({ ambient = false, paused = false, expanded = false }) {
  const video = useRef(null);
  const base = import.meta.env.BASE_URL;
  useEffect(() => {
    const el = video.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = true;
    const sync = () => {
      if (paused || reduced.matches || navigator.connection?.saveData || document.hidden || !visible) {
        el.pause();
      } else {
        el.play().catch(() => {});
      }
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(el);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    sync();
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync);
      el.pause();
    };
  }, [paused]);
  useEffect(() => {
    if (video.current) video.current.playbackRate = expanded ? 1.2 : 1;
  }, [expanded]);
  return <div className={ambient ? 'energy-video-ambient' : 'energy-video-stage' + (expanded ? ' expanded' : '')} aria-hidden="true">
    <video ref={video} src={base + 'energy-atmosphere-v6.mp4'}
      poster={base + 'energy-atmosphere-poster-v6.jpg'} muted loop playsInline preload="metadata" />
  </div>;
}
