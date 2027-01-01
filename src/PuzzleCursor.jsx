import React, { useEffect, useRef } from 'react';
import { createFrameLoop } from './frameLoop';

// A lightweight screen-space pixel trail. Each particle is a square.
export default function PixelCursor({ enabled }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext('2d');
    if (!ctx || !enabled) return;
    const fine = matchMedia('(pointer: fine) and (hover: hover)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0, x = 0, y = 0, lastX = 0, lastY = 0, visible = false, particles = [], tick = 0;
    const allowed = () => enabled && fine.matches && !reduced.matches;
    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      el.width = innerWidth * dpr; el.height = innerHeight * dpr;
      el.style.width = innerWidth + 'px'; el.style.height = innerHeight + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const hide = () => {
      visible = false; loop.setActive(false); particles = []; ctx.clearRect(0, 0, innerWidth, innerHeight);
      document.documentElement.classList.remove('pixel-pointer');
    };
    const spawn = (px, py, count, burst = false) => {
      for (let i = 0; i < count && particles.length < 650; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = burst ? 2 + Math.random() * 4 : Math.random() * 1.5;
        particles.push({ x: px + (Math.random() - .5) * 6, y: py + (Math.random() - .5) * 6,
          vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
          size: 1 + Math.random() * 2, life: 1, decay: .018 + Math.random() * .035,
          hue: [205, 216, 245, 270, 345, 0][Math.floor(Math.random() * 6)] });
      }
    };
    const move = e => {
      if (!allowed() || e.pointerType === 'touch' || e.target.closest('input, textarea, [contenteditable], select')) { hide(); return; }
      x = e.clientX; y = e.clientY;
      if (!visible) { lastX = x; lastY = y; visible = true; tick = 0; loop.setActive(true); }
      document.documentElement.classList.add('pixel-pointer');
      const distance = Math.hypot(x - lastX, y - lastY);
      const steps = Math.min(18, Math.max(1, Math.ceil(distance / 3)));
      for (let i = 1; i <= steps; i++) spawn(lastX + (x - lastX) * i / steps, lastY + (y - lastY) * i / steps, 2);
      lastX = x; lastY = y;
      el.classList.toggle('over-control', !!e.target.closest('a, button, [role="button"]'));
    };
    const click = e => { if (allowed() && visible) spawn(e.clientX, e.clientY, 36, true); };
    const draw = ms => {
      if (!visible) return;
      const dt = Math.min(2, Math.max(.5, (ms - (tick || ms - 16)) / 16.7)); tick = ms;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      particles = particles.filter(p => {
        p.life -= p.decay * dt;
        if (p.life <= 0) return false;
        p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy *= .96;
        ctx.fillStyle = 'hsla(' + p.hue + ',100%,72%,' + p.life + ')';
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        return true;
      });
      ctx.fillStyle = '#b9eaff'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
      if (el.classList.contains('over-control')) {
        ctx.strokeStyle = '#bc9dff'; ctx.lineWidth = 1; ctx.strokeRect(x - 5, y - 5, 10, 10);
      }
    };
    const change = () => { if (!allowed()) hide(); };
    const loop = createFrameLoop(draw); loop.setActive(false);
    resize();
    window.addEventListener('resize', resize); window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', click); window.addEventListener('blur', hide);
    document.documentElement.addEventListener('pointerleave', hide);
    fine.addEventListener('change', change); reduced.addEventListener('change', change);
    return () => {
      hide(); loop.dispose(); window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', click);
      window.removeEventListener('blur', hide); document.documentElement.removeEventListener('pointerleave', hide);
      fine.removeEventListener('change', change); reduced.removeEventListener('change', change);
    };
  }, [enabled]);
  return <canvas ref={canvas} className="pixel-cursor" aria-hidden="true"/>;
}
