import React, { useEffect, useRef } from 'react';

// Matching edges share the same curve when the pieces meet.
export default function PuzzleCursor({ enabled }) {
  const cursor = useRef(null);
  useEffect(() => {
    const fine = window.matchMedia('(pointer: fine) and (hover: hover)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, visible = false, hover = false, down = false;
    let x = 0, y = 0, sx = 0, sy = 0, join = 0;
    const el = cursor.current;
    if (!el) return;
    const hide = () => {
      visible = false;
      el.style.opacity = '0';
      document.documentElement.classList.remove('puzzle-pointer');
    };
    const allowed = () => enabled && fine.matches && !reduced.matches;
    const move = e => {
      if (!allowed() || e.pointerType === 'touch' || e.target.closest('input, textarea, [contenteditable], select')) { hide(); return; }
      x = e.clientX; y = e.clientY;
      hover = !!e.target.closest('a, button, [role="button"]');
      if (!visible) { sx = x; sy = y; visible = true; }
      el.style.opacity = '1';
      document.documentElement.classList.add('puzzle-pointer');
    };
    const press = () => { down = true; };
    const release = () => { down = false; };
    const render = () => {
      if (visible) {
        sx += (x - sx) * .32; sy += (y - sy) * .32;
        join += ((hover || down ? 1 : 0) - join) * .19;
        el.style.transform = 'translate3d(' + sx + 'px,' + sy + 'px,0)';
        el.style.setProperty('--split', (1 - join).toFixed(3));
        el.classList.toggle('pressed', down);
      }
      frame = requestAnimationFrame(render);
    };
    const change = () => { if (!allowed()) hide(); };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', press);
    window.addEventListener('pointerup', release);
    document.documentElement.addEventListener('pointerleave', hide);
    window.addEventListener('blur', hide);
    fine.addEventListener('change', change); reduced.addEventListener('change', change);
    frame = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frame); hide();
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', press);
      window.removeEventListener('pointerup', release); document.documentElement.removeEventListener('pointerleave', hide);
      window.removeEventListener('blur', hide); fine.removeEventListener('change', change); reduced.removeEventListener('change', change);
    };
  }, [enabled]);
  return <div ref={cursor} className="puzzle-cursor" aria-hidden="true">
    <svg viewBox="0 0 64 48" width="56" height="42">
      <g className="piece-left"><path d="M5 8h23v9c8-5 12 0 12 5s-4 10-12 5v12H5z"/></g>
      <g className="piece-right"><path d="M28 8h27v31H28V27c8 5 12 0 12-5s-4-10-12-5z"/></g>
    </svg>
  </div>;
}
