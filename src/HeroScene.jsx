import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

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
  vec3 col = mix(vec3(.08,.36,1.0), vec3(.67,.12,1.0), mixVal);
  float light = .35 + .65*max(dot(normalize(vNormal),normalize(vec3(-.6,.8,1.0))),0.0);
  col *= light + .55*fresnel + .20*pow(abs(flow), 5.0);
  col += vec3(.36,.48,1.0)*fresnel*(.6+uPower*.3);
  gl_FragColor = vec4(col, .78 + .20*fresnel);
}`;

export default function HeroScene({ expanded = false }) {
  const host = useRef(null);
  const power = useRef(expanded);
  useEffect(() => { power.current = expanded; }, [expanded]);
  useEffect(() => {
    const el = host.current;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({alpha:true, antialias:true, powerPreference:'high-performance'});
    } catch {
      el.classList.add('scene-fallback');
      return () => el.classList.remove('scene-fallback');
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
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
    const io=new IntersectionObserver(([entry]) => { visible=entry.isIntersecting; });
    io.observe(el);
    const move=e => { px=(e.clientX/innerWidth-.5)*.55; py=(e.clientY/innerHeight-.5)*.4; };
    window.addEventListener('pointermove',move,{passive:true});
    const draw=ms => {
      frame=requestAnimationFrame(draw);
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
    frame=requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame); ro.disconnect(); io.disconnect();
      window.removeEventListener('pointermove',move);
      geo.dispose(); mat.dispose(); particleGeo.dispose(); particlesMat.dispose();
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);
  return <div ref={host} className="hero-scene" aria-hidden="true"/>;
}
