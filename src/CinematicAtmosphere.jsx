import React, { useEffect, useRef } from 'react';
import { createFrameLoop } from './frameLoop';

// Original procedural smoke and embers, rendered at low resolution for a soft glow.
export default function CinematicAtmosphere() {
  const ref=useRef(null);
  useEffect(()=>{
    const canvas=ref.current, ctx=canvas.getContext('2d');
    if(!ctx) return;
    const mobile=matchMedia('(max-width: 700px), (pointer: coarse)').matches;
    const smoke=document.createElement('canvas'), sw=mobile?80:144, sh=mobile?45:81;
    smoke.width=sw; smoke.height=sh;
    const sc=smoke.getContext('2d'), image=sc.createImageData(sw,sh);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    if(reduced.matches || navigator.connection?.saveData) return;
    let seed=73;
    const random=()=>{seed=(seed*16807)%2147483647; return (seed-1)/2147483646;};
    const size=64, noise=Float32Array.from({length:size*size},random);
    const smooth=x=>x*x*(3-2*x);
    function sample(x,y){
      const ix=Math.floor(x), iy=Math.floor(y), fx=smooth(x-ix), fy=smooth(y-iy);
      const at=(a,b)=>noise[((b%size+size)%size)*size+(a%size+size)%size];
      return (at(ix,iy)*(1-fx)+at(ix+1,iy)*fx)*(1-fy)+(at(ix,iy+1)*(1-fx)+at(ix+1,iy+1)*fx)*fy;
    }
    const embers=Array.from({length:65},()=>({x:random(),y:random(),r:.6+random()*1.5,s:.012+random()*.022,p:random()*6.28}));
    let w=1,h=1,d=1,frame=0,last=0,t=0,px=0,py=0,tx=0,ty=0,scroll=0;
    const resize=()=>{
      w=innerWidth; h=innerHeight; d=Math.min(devicePixelRatio||1,1.5);
      canvas.width=w*d; canvas.height=h*d; ctx.setTransform(d,0,0,d,0,0);
    };
    const move=e=>{tx=e.clientX/w-.5;ty=e.clientY/h-.5;};
    const onScroll=()=>{scroll=scrollY*.001;};
    resize(); onScroll();
    addEventListener('resize',resize); addEventListener('pointermove',move,{passive:true});
    addEventListener('scroll',onScroll,{passive:true});
    function draw(ms){
      if(document.hidden || ms-last<(mobile?125:85)) return;
      const dt=Math.min(100,ms-last); last=ms;
      if(!reduced.matches) t+=dt*.001;
      px+=(tx-px)*.08; py+=(ty-py)*.08;
      const motion=reduced.matches?0:scroll*.18;
      for(let y=0;y<sh;y++) for(let x=0;x<sw;x++){
        const u=x/sw, v=y/sh;
        // Keep the reading area clear and concentrate smoke along the edges.
        const edge=Math.max(Math.exp(-((u-.98)**2*26+(v-.30)**2*3)),
          Math.exp(-((u-.02)**2*30+(v-.86)**2*6)));
        if(edge<.015){image.data[(y*sw+x)*4+3]=0;continue;}
        const a=u*4+px*.35+Math.sin(v*4+t*.28)*.35;
        const b=v*3+t*.13+motion+py*.3;
        const warp=sample(a*1.4+t*.06,b*1.4);
        const n=sample(a+warp*1.8,b+warp)*.55+
          sample(a*2.1+warp*2,b*2.1-t*.09)*.29+
          sample(a*4.3,b*4.3+t*.08)*.16;
        const density=Math.max(0,Math.min(1,(n-.35)*2.25))*edge;
        const i=(y*sw+x)*4;
        image.data[i]=125+Math.round(n*75);
        image.data[i+1]=21+Math.round(n*25);
        image.data[i+2]=18+Math.round(n*18);
        image.data[i+3]=Math.round(density*85);
      }
      sc.putImageData(image,0,0);
      ctx.clearRect(0,0,w,h);
      ctx.globalCompositeOperation='source-over';
      ctx.drawImage(smoke,0,0,w,h);
      ctx.globalCompositeOperation='lighter';
      for(const e of embers){
        const y=((e.y-t*e.s)%1+1)%1*h;
        const x=(e.x+Math.sin(t*.5+e.p)*.018+px*.012)*w;
        const edge=Math.max(0,1-Math.min(x/w,1-x/w)*5);
        if(edge<=0) continue;
        const alpha=edge*(.35+.25*Math.sin(t*2+e.p));
        ctx.fillStyle='rgba(242,123,99,'+alpha+')';
        ctx.shadowColor='#f27b63'; ctx.shadowBlur=7;
        ctx.beginPath();ctx.arc(x,y,e.r,0,Math.PI*2);ctx.fill();
      }
      ctx.shadowBlur=0; ctx.globalCompositeOperation='source-over';
    }
    const loop=createFrameLoop(draw);
    return ()=>{loop.dispose(); removeEventListener('resize',resize);
      removeEventListener('pointermove',move);removeEventListener('scroll',onScroll);};
  },[]);
  return <canvas className="cinematic-atmosphere" ref={ref} aria-hidden="true"/>;
}
