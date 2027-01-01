import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createFrameLoop } from './frameLoop';

const vertex = `
uniform float uTime;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
void main() {
  vec3 p = position;
  float wave = sin(p.x*4.0 + uTime*1.1 + sin(p.y*5.0)) * .045
             + sin(p.y*7.0 - p.z*5.0 - uTime*1.5) * .025;
  p += normal * wave;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vView = normalize(-mv.xyz);
  vPos = p;
  gl_Position = projectionMatrix * mv;
}`;
const fragment = `
uniform float uTime;
uniform float uPower;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vPos;
void main() {
  float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 2.2);
  float flow = sin(vPos.x*5.0 + vPos.y*4.0 + sin(vPos.z*7.0 + uTime))
             * sin(vPos.y*6.0 - uTime*1.2 + vPos.z*4.0);
  float mixVal = smoothstep(-1.0, 1.0, flow + .35*sin(vPos.x*3.0+uTime*.5));
  vec3 col = mix(vec3(.12,.43,.92), vec3(.44,.29,.95), mixVal);
  float light = .35 + .65*max(dot(normalize(vNormal),normalize(vec3(-.6,.8,1.0))),0.0);
  col *= light + .55*fresnel + .20*pow(abs(flow), 5.0);
  col += vec3(.36,.48,1.0)*fresnel*(.6+uPower*.3);
  gl_FragColor = vec4(col, .78 + .20*fresnel);
}`;

// Project the same 3D geometry onto Canvas when WebGL is unavailable.
function mountCanvasScene(el, power, reduced) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  el.appendChild(canvas);
  const geometry = new THREE.TorusKnotGeometry(1.02, .33, 128, 20, 2, 3);
  const pos = geometry.attributes.position, normal = geometry.attributes.normal;
  const indices = geometry.index.array;
  const vertices = Array.from({length:pos.count}, () => ({x:0,y:0,z:0,n:0}));
  const point = new THREE.Vector3(), n = new THREE.Vector3();
  const rotation = new THREE.Matrix4(), euler = new THREE.Euler();
  const faces = [];
  let w=1,h=1, frame=0,last=0,visible=true,px=0,py=0,rx=0,ry=0;
  const resize=() => {
    w=el.clientWidth || 1; h=el.clientHeight || 1;
    const d=Math.min(devicePixelRatio || 1, 1.5);
    canvas.width=w*d; canvas.height=h*d;
    canvas.style.width=w+'px'; canvas.style.height=h+'px';
    ctx.setTransform(d,0,0,d,0,0);
  };
  const ro=new ResizeObserver(resize); ro.observe(el); resize();
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; loop.setActive(visible);}); io.observe(el);
  const move=e=>{px=(e.clientX/innerWidth-.5)*.55; py=(e.clientY/innerHeight-.5)*.4;};
  window.addEventListener('pointermove',move,{passive:true});
  const draw=ms=>{
    if (!visible || document.hidden || ms-last<40) return;
    last=ms;
    const t=reduced.matches?0:ms*.001;
    rx+=((reduced.matches?0:py)-rx)*.1; ry+=((reduced.matches?0:px)-ry)*.1;
    euler.set(.35+rx+Math.sin(t*.35)*.12,-.35+ry+Math.sin(t*.27)*.25,-.22+t*.055);
    rotation.makeRotationFromEuler(euler);
    const scale=Math.min(w,h)*.26*(power.current?1.07:1);
    for(let i=0;i<pos.count;i++){
      point.fromBufferAttribute(pos,i);
      const flow=Math.sin(point.x*4+t*1.1+Math.sin(point.y*5))*.045;
      point.addScaledVector(n.fromBufferAttribute(normal,i),flow).applyMatrix4(rotation);
      n.fromBufferAttribute(normal,i).transformDirection(rotation);
      const perspective=5.8/(5.8-point.z);
      const v=vertices[i];
      v.x=w/2+point.x*scale*perspective;
      v.y=h/2-point.y*scale*perspective;
      v.z=point.z; v.n=n.x*(-.4)+n.y*.55+n.z*.72;
    }
    faces.length=0;
    for(let i=0;i<indices.length;i+=3){
      const a=vertices[indices[i]], b=vertices[indices[i+1]], c=vertices[indices[i+2]];
      faces.push({a,b,c,z:(a.z+b.z+c.z)/3});
    }
    faces.sort((a,b)=>a.z-b.z);
    ctx.clearRect(0,0,w,h);
    for(const {a,b,c,z} of faces){
      const light=Math.max(0,(a.n+b.n+c.n)/3);
      const mix=.5+.5*Math.sin((a.x/w)*12+(a.y/h)*8+t*.8);
      const rim=Math.pow(1-Math.abs((a.n+b.n+c.n)/3),2);
      const l=.30+.68*light+.22*rim;
      const color='rgb('+Math.min(255,Math.round((55+65*mix)*l+35*rim))+','+
        Math.min(255,Math.round((110-20*mix)*l+42*rim))+','+
        Math.min(255,Math.round(255*l+35*rim))+')';
      ctx.fillStyle=color; ctx.strokeStyle=color; ctx.lineWidth=.7;
      ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.lineTo(c.x,c.y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle='rgba(155,145,255,.65)';
    for(let i=0;i<160;i++){
      const a=i*2.399963+t*.08, r=scale*(1.9+((i*73)%97)/97*.65);
      ctx.fillRect(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r*.76,1.5,1.5);
    }
  };
  const loop=createFrameLoop(draw);
  return ()=>{loop.dispose(); ro.disconnect(); io.disconnect();
    window.removeEventListener('pointermove',move); geometry.dispose(); canvas.remove();};
}

export default function HeroScene({ expanded = false }) {
  const host = useRef(null);
  const power = useRef(expanded);
  useEffect(() => { power.current = expanded; }, [expanded]);
  useEffect(() => {
    const el = host.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({alpha:true, antialias:innerWidth >= 700, powerPreference:'default'});
    } catch {
      return mountCanvasScene(el, power, reduced);
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 1.5));
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(37, 1, .1, 50);
    camera.position.z = 5.8;
    const group = new THREE.Group();
    scene.add(group);
    const geo = new THREE.TorusKnotGeometry(1.02, .33, 256, 40, 2, 3);
    const mat = new THREE.ShaderMaterial({
      vertexShader:vertex, fragmentShader:fragment,
      uniforms:{uTime:{value:0},uPower:{value:0}},
      transparent:true, depthWrite:true, side:THREE.DoubleSide
    });
    group.add(new THREE.Mesh(geo, mat));
    const particleGeo = new THREE.BufferGeometry();
    const count = 900, coords = new Float32Array(count*3);
    for (let i=0; i<count; i++) {
      const a=i*2.399963, r=1.65+((i*73)%997)/997*1.25;
      coords[i*3]=Math.cos(a)*r;
      coords[i*3+1]=Math.sin(a)*r*.82;
      coords[i*3+2]=Math.sin(i*1.7)*.7;
    }
    particleGeo.setAttribute('position',new THREE.BufferAttribute(coords,3));
    const particlesMat = new THREE.PointsMaterial({color:0xa496ff,size:.022,transparent:true,opacity:.65,blending:THREE.AdditiveBlending,depthWrite:false});
    const particles = new THREE.Points(particleGeo,particlesMat);
    group.add(particles);
    const resize = () => {
      const w=el.clientWidth, h=el.clientHeight;
      if (!w || !h) return;
      camera.aspect=w/h; camera.updateProjectionMatrix();
      renderer.setSize(w,h);
    };
    const ro=new ResizeObserver(resize); ro.observe(el); resize();
    let visible=true, frame=0, px=0, py=0, rx=0, ry=0, intensity=0, last=0;
    const io=new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; loop.setActive(visible); });
    io.observe(el);
    const move=e => { px=(e.clientX/innerWidth-.5)*.55; py=(e.clientY/innerHeight-.5)*.4; };
    window.addEventListener('pointermove',move,{passive:true});
    const draw=ms => {
      if (!visible || document.hidden || ms-last<30) return;
      last=ms;
      const t=reduced.matches ? 0 : ms*.001;
      rx+=((reduced.matches?0:py)-rx)*.07;
      ry+=((reduced.matches?0:px)-ry)*.07;
      intensity+=((power.current?1:0)-intensity)*.06;
      group.rotation.set(.35+rx+Math.sin(t*.35)*.12, -.35+ry+Math.sin(t*.27)*.25, -.22+t*.055);
      group.scale.setScalar(1+intensity*.09);
      mat.uniforms.uTime.value=t;
      mat.uniforms.uPower.value=intensity;
      particles.rotation.z=t*.035;
      particlesMat.opacity=.55+intensity*.35;
      renderer.render(scene,camera);
    };
    const loop=createFrameLoop(draw);
    return () => {
      loop.dispose(); ro.disconnect(); io.disconnect();
      window.removeEventListener('pointermove',move);
      geo.dispose(); mat.dispose(); particleGeo.dispose(); particlesMat.dispose();
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);
  return <div ref={host} className="hero-scene" aria-hidden="true"/>;
}
