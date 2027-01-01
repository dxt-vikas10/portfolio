// Suspend animation callbacks in background tabs and outside the viewport.
export function createFrameLoop(draw) {
  let frame = 0;
  let active = true;
  let disposed = false;
  const schedule = () => {
    if (!disposed && active && !document.hidden && !frame) {
      frame = requestAnimationFrame(tick);
    }
  };
  function tick(time) {
    frame = 0;
    if (disposed || !active || document.hidden) return;
    draw(time);
    schedule();
  }
  const sync = () => {
    if (!active || document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else schedule();
  };
  document.addEventListener('visibilitychange', sync);
  schedule();
  return {
    setActive(value) { active = value; sync(); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', sync);
    }
  };
}
