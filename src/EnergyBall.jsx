import React, { useEffect, useRef, useState } from 'react';
import { Vector3 } from 'three';

// Truncate an icosahedron to create the pentagonal and hexagonal ball panels.
function makePanels() {
  const g = (1 + Math.sqrt(5)) / 2;
  const v = [[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],
    [0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(a=>new Vector3(...a).normalize());
  const near = v.map(a=>v.map((b,i)=>a.distanceTo(b)<1.1 && a.distanceTo(b)>.1 ? i : -1).filter(i=>i>=0));
  const cut = (a,b)=>v[a].clone().multiplyScalar(2).add(v[b]).normalize();
  const faces = [];
  v.forEach((axis,a)=>{
    const basis = new Vector3(0,1,0);
    if (Math.abs(axis.dot(basis))>.9) basis.set(1,0,0);
    const u = basis.cross(axis).normalize(), w = axis.clone().cross(u);
    const points = near[a].map(b=>cut(a,b)).sort((p,q)=>Math.atan2(p.dot(w),p.dot(u))-Math.atan2(q.dot(w),q.dot(u)));
    faces.push({points, dark:true});
  });
  for (let a=0;a<12;a++) for (const b of near[a]) if (b>a)
    for (const c of near[b]) if (c>b && near[a].includes(c))
      faces.push({points:[cut(a,b),cut(b,a),cut(b,c),cut(c,b),cut(c,a),cut(a,c)],dark:false});
  return faces;
}
const panels = makePanels();
export default function EnergyBall({ paused }) {
  const host = useRef(null), canvas = useRef(null), strikeAt = useRef(-Infinity), pause = useRef(paused);
  const [striking,setStriking] = useState(false);
  useEffect(()=>{ pause.current = paused; },[paused]);
  const strike = () => {
    if (performance.now()-strikeAt.current<1700) return;
    strikeAt.current=performance.now(); setStriking(true);
  };
  useEffect(()=>{
    const el=host.current, cv=canvas.current, ctx=cv.getContext('2d');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let w=1,h=1,frame=0,angle=0,last=0,drawn=0,aimX=0,aimY=0,visible=true,finished=false;
    let slowFrames=0, target=60;
    const intro=()=>!!document.querySelector('.energy-intro[open]');
    const visiblePage=()=>document.visibilityState!=='hidden';
    const resize=()=>{
      w=el.clientWidth; h=el.clientHeight;
      const d=Math.min(devicePixelRatio||1,1.35);
      cv.width=w*d; cv.height=h*d; ctx.setTransform(d,0,0,d,0,0);
    };
    const ro=new ResizeObserver(resize); ro.observe(el); resize();
    const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;}); io.observe(el);
    const move=e=>{const r=el.getBoundingClientRect(); aimX=(e.clientX-r.left)/w-.5; aimY=(e.clientY-r.top)/h-.5;};
    const leave=()=>{aimX=0; aimY=0;};
    el.addEventListener('pointermove',move,{passive:true}); el.addEventListener('pointerleave',leave);
    const line=(pts,color,width,glow=0)=>{
      ctx.beginPath(); pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      if (glow) { ctx.strokeStyle='#309cff20'; ctx.lineWidth=width+4; ctx.stroke(); }
      ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();
    };
    const ring=(x,y,rx,ry,rotation,color,width,glow)=>{
      ctx.beginPath(); ctx.ellipse(x,y,Math.max(1,rx),Math.max(1,ry),rotation,0,Math.PI*2);
      if (glow) { ctx.strokeStyle='#309cff20'; ctx.lineWidth=width+4; ctx.stroke(); }
      ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();
    };
    const draw=ms=>{
      frame=requestAnimationFrame(draw);
      const interval=ms-(last||ms); last=ms;
      if (interval>24 && interval<100) slowFrames++; else slowFrames=Math.max(0,slowFrames-1);
      if (slowFrames>12) target=30;
      if (!visible || !visiblePage() || intro() || ms-drawn<1000/target-1) return;
      if (reduced.matches && drawn && strikeAt.current === -Infinity) return;
      const dt=Math.min(70,ms-(drawn||ms)); drawn=ms;
      if (!pause.current&&!reduced.matches) angle+=dt*.00045;
      const elapsed=ms-strikeAt.current;
      const t=reduced.matches ? 1 : Math.max(0,Math.min(1,elapsed/1100));
      const flight=t<.78 ? Math.pow(t/.78,1.6) : 1;
      const reset=t>=1 ? 0 : 1;
      const p=reset*flight;
      const baseX=w*.49, baseY=h*.48;
      const x=baseX+w*.29*p+aimX*w*.055, y=baseY-h*.20*Math.sin(p*Math.PI*.7)+aimY*h*.055;
      const r=Math.min(w,h)*.205*(1-p*.44);
      ctx.clearRect(0,0,w,h);
      const glow=ctx.createRadialGradient(x,y,1,x,y,r*2.5);
      glow.addColorStop(0,'#4fbcff65'); glow.addColorStop(.45,'#197eff30'); glow.addColorStop(1,'#126aff00');
      ctx.fillStyle=glow; ctx.fillRect(x-r*2.5,y-r*2.5,r*5,r*5);
      if (!reduced.matches) {
        for(let n=0;n<4;n++){
          const pts=[];
          for(let j=0;j<48;j++){
            const u=j/47, a=u*Math.PI*1.65+angle*(n%2?1:-1)+n*1.25;
            const rr=r*(1.12+n*.13+.035*Math.sin(j*2+angle*18));
            pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr*(.36+n*.06)+Math.cos(a)*r*.24]);
          }
          line(pts,n%2?'#54caffaa':'#367fff99',n===0?2:1,9);
        }
        for(let j=0;j<64;j++){
          const a=j*2.39996+angle*2, rr=r*(1.05+((j*37)%101)/101*.85);
          ctx.fillStyle=j%3?'#57baffaa':'#a6eaffbb';
          const size=1+j%3*.6;
          ctx.fillRect(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.65,size,size);
        }
      }
      if(p>.02 && t<1 && !reduced.matches){
        for(let n=0;n<7;n++){
          const pts=[];
          for(let j=0;j<30;j++){
            const u=j/29;
            pts.push([baseX+(x-baseX)*u-n*2,baseY+(y-baseY)*u+Math.sin(u*5+n)*r*.18*(1-u)+n*3]);
          }
          line(pts,'#4abaff99',1.4,12);
        }
      }
      const rotate=(v)=>{
        const a=angle+p*5, b=.4+angle*.6;
        const xx=v.x*Math.cos(a)-v.z*Math.sin(a), zz=v.x*Math.sin(a)+v.z*Math.cos(a);
        return new Vector3(xx,v.y*Math.cos(b)-zz*Math.sin(b),v.y*Math.sin(b)+zz*Math.cos(b));
      };
      const faces=panels.map(f=>({dark:f.dark,points:f.points.map(rotate)}))
        .map(f=>({...f,z:f.points.reduce((s,v)=>s+v.z,0)/f.points.length}))
        .sort((a,b)=>a.z-b.z);
      ctx.save(); ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.clip();
      for(const f of faces){
        if(f.z<-.18) continue;
        ctx.beginPath();
        f.points.forEach((v,i)=>{const k=1/(1-v.z*.12); const xx=x+v.x*r*k, yy=y+v.y*r*k; i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);});
        ctx.closePath();
        const grad=ctx.createLinearGradient(x-r,y-r,x+r,y+r);
        if(f.dark){grad.addColorStop(0,'#286aba'); grad.addColorStop(.5,'#102e60'); grad.addColorStop(1,'#06142c');}
        else {grad.addColorStop(0,'#d6f5ff'); grad.addColorStop(.4,'#7bc9ff'); grad.addColorStop(1,'#17447b');}
        ctx.fillStyle=grad; ctx.fill(); ctx.strokeStyle='#113466'; ctx.lineWidth=1.5; ctx.stroke();
      }
      ctx.restore();
      ring(x,y,r,r,0,'#70caff',1.4,12);
      if(t>.72 && t<1 && !reduced.matches){
        const q=(t-.72)/.28;
        for(let j=0;j<3;j++) ring(x,y,r*(1+q*2+j*.22),r*(.5+q+j*.12),-.3,'rgba(80,181,255,'+(1-q)*.65+')',2,12);
      }
      if(elapsed>=1700 && !finished){finished=true; setStriking(false);}
      if(elapsed<1700) finished=false;
    };
    frame=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); el.removeEventListener('pointermove',move); el.removeEventListener('pointerleave',leave);};
  },[]);
  return <div className="energy-ball" ref={host}>
    <canvas ref={canvas} aria-hidden="true"/>
    <button className="strike-button" onClick={strike} disabled={striking} aria-label="Strike the energy ball">{striking?'Striking…':'Strike ball ↗'}</button>
  </div>;
}
