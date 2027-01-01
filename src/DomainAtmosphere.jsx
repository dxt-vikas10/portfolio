import React, { useEffect, useRef } from 'react';

// Screen-space energy follows the orb in the illustrated scene.
export default function DomainAtmosphere({ expanded = false }) {
  const ref = useRef(null), power = useRef(expanded);
  useEffect(() => { power.current = expanded; }, [expanded]);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas.getContext('2d');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let w=1,h=1,frame=0,last=0,time=0,visible=true,px=0,py=0,tx=0,ty=0;
    const resize = () => {
      w=canvas.clientWidth; h=canvas.clientHeight;
      const d=Math.min(devicePixelRatio||1,1.25);
      canvas.width=w*d; canvas.height=h*d; ctx.setTransform(d,0,0,d,0,0);
    };
    const ro=new ResizeObserver(resize); ro.observe(canvas); resize();
    const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;}); io.observe(canvas);
    const move=e=>{tx=(e.clientX/innerWidth-.5)*8; ty=(e.clientY/innerHeight-.5)*8;};
    window.addEventListener('pointermove',move,{passive:true});
    const draw=ms=>{
      frame=requestAnimationFrame(draw);
      if (!visible || document.hidden || reduced.matches || ms-last<33) return;
      time+=Math.min(70,ms-last)*.001; last=ms;
      px+=(tx-px)*.08; py+=(ty-py)*.08;
      ctx.clearRect(0,0,w,h);
      const scale=Math.max(w/1672,h/941), ox=(w-1672*scale)/2, oy=(h-941*scale)/2;
      const x=ox+1048*scale+px, y=oy+360*scale+py, r=88*scale;
      ctx.globalCompositeOperation='lighter';
      for(let n=0;n<(power.current?7:3);n++){
        ctx.beginPath();
        for(let j=0;j<64;j++){
          const u=j/63, a=u*Math.PI*1.55+time*(n%2?-.55:.55)+n*1.7;
          const rr=r*(1.04+n*.065+.045*Math.sin(a*7+time*2+n));
          const xx=x+Math.cos(a)*rr, yy=y+Math.sin(a)*rr*.74+Math.cos(a)*r*.13;
          j?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);
        }
        ctx.strokeStyle=n%2?'rgba(124,82,255,.55)':'rgba(236,76,255,.48)';
        ctx.lineWidth=n===0?1.8:1; ctx.stroke();
      }
      for(let i=0;i<(power.current?90:36);i++){
        const a=i*2.39996+time*(.2+i%3*.08), f=(i*37%101)/101;
        const rr=r*(1.12+f*2.2), xx=x+Math.cos(a)*rr, yy=y+Math.sin(a)*rr*.66;
        ctx.fillStyle=i%3?'rgba(177,89,255,.65)':'rgba(70,164,255,.65)';
        ctx.fillRect(xx,yy,1+i%2,1+i%2);
      }
      ctx.globalCompositeOperation='source-over';
    };
    frame=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); window.removeEventListener('pointermove',move);};
  },[]);
  return <canvas ref={ref} className="domain-atmosphere" aria-hidden="true"/>;
}
