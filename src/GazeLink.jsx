import React, { useEffect, useState } from 'react';

const protocol = 'gazecontrol://portfolio-hand';
const preference = 'gaze-desktop-auto-launch';

export default function GazeLink() {
  const [auto, setAuto] = useState(() => {
    try { return localStorage.getItem(preference) === 'on'; } catch { return false; }
  });
  const [requested, setRequested] = useState(false);
  useEffect(() => {
    // An external application is requested only after the owner opts in.
    // Browsers may still require a confirmation or block automatic launches.
    if (!auto) return;
    const timer = setTimeout(() => {
      setRequested(true);
      window.location.href = protocol;
    }, 1200);
    return () => clearTimeout(timer);
  }, []); // Launch once per page load, never when toggling the preference.
  function changeAuto(event) {
    const value = event.target.checked;
    setAuto(value);
    try { localStorage.setItem(preference, value ? 'on' : 'off'); } catch {}
  }
  return <section id="gaze-control" className="gaze-link-panel" aria-label="Desktop finger control">
    <div><div className="panel-label">GAZECONTROL AI · DESKTOP</div>
      <h3>Finger control</h3>
      <p>Connect the desktop app to move your system pointer with your index finger.</p>
    </div>
    <div className="gaze-link-actions">
      <a className="button-secondary" href={protocol} onClick={()=>setRequested(true)}>Open desktop hand control ↗</a>
      <a href="https://github.com/dxt-vikas10/GazeControl-AI#portfolio-desktop-integration-windows" target="_blank" rel="noreferrer">Windows setup ↗</a>
      <label><input type="checkbox" checked={auto} onChange={changeAuto}/> Auto-launch on future visits</label>
    </div>
    <small role="status">{requested ? 'Launch requested. Approve the browser prompt if shown. Use F8 to pause and F9 to stop.' : 'Install the Windows protocol once. The browser may ask for permission to open the app.'}</small>
  </section>;
}
