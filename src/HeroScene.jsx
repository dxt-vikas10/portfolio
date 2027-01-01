import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import fallback from './hero-fallback.svg';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export default function HeroScene() {
  const host = useRef(null);
  useEffect(() => {
    const el = host.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
    catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x10110f, 0);
    el.classList.add('webgl');
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0, 8);
    const group = new THREE.Group();
    scene.add(group);
    const geometry = new THREE.TorusKnotGeometry(1.25, 0.43, 240, 32, 2, 3);
    const material = new THREE.MeshStandardMaterial({ color: 0xb7ed59, metalness: 0.64, roughness: 0.27 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.set(0.3, -0.4, 0.2);
    group.add(mesh);
    // Thin machined rings separate along the camera axis as the hero scrolls.
    const ringGeometry = new THREE.TorusGeometry(1.8, 0.018, 12, 160);
    const ringMaterial = new THREE.MeshStandardMaterial({ color: 0x82915e, metalness: 0.8, roughness: 0.3 });
    const rings = [-1, 0, 1].map((layer) => {
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.rotation.set(0.7, -0.35, 0.1);
      ring.position.z = layer * 0.35;
      group.add(ring);
      return ring;
    });
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bokeh = new BokehPass(scene, camera, { focus: 8, aperture: 0.00015, maxblur: 0.006 });
    composer.addPass(bokeh);
    composer.addPass(new OutputPass());
    scene.add(new THREE.AmbientLight(0xb9c6ad, 0.55));
    const key = new THREE.DirectionalLight(0xf2ffcf, 3.5);
    key.position.set(2, 4, 4); scene.add(key);
    const rim = new THREE.PointLight(0x80b6ff, 24, 12);
    rim.position.set(-3, -1, -2); scene.add(rim);
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      composer.setSize(w, h);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el); resize();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let pointerX = 0, pointerY = 0, frame, disposed = false, scrollProgress = 0;
    const hero = el.closest('.hero');
    const onScroll = () => {
      const height = hero?.clientHeight || window.innerHeight;
      scrollProgress = Math.max(0, Math.min(1, -(hero?.getBoundingClientRect().top || 0) / height));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    const pointer = e => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 0.5;
      pointerY = (e.clientY / window.innerHeight - 0.5) * 0.4;
    };
    window.addEventListener('pointermove', pointer);
    const clock = new THREE.Clock();
    function draw() {
      if (disposed) return;
      const t = clock.getElapsedTime();
      if (!reduced.matches) {
        group.rotation.y += (pointerX - group.rotation.y) * 0.045;
        group.rotation.x += (-pointerY - group.rotation.x) * 0.045;
        mesh.rotation.z = 0.2 + Math.sin(t * 0.35) * 0.15;
      }
      const progress = reduced.matches ? 0 : scrollProgress;
      camera.position.z += (8 - progress * 1.5 - camera.position.z) * 0.06;
      rings.forEach((ring, i) => {
        ring.position.z += ((i - 1) * (0.35 + progress * 2.3) - ring.position.z) * 0.08;
      });
      bokeh.uniforms.focus.value = camera.position.z;
      if (el.clientWidth < 500) renderer.render(scene, camera);
      else composer.render();
      frame = requestAnimationFrame(draw);
    }
    draw();
    return () => {
      disposed = true; cancelAnimationFrame(frame);
      observer.disconnect(); window.removeEventListener('pointermove', pointer);
      window.removeEventListener('scroll', onScroll);
      ringGeometry.dispose(); ringMaterial.dispose(); bokeh.dispose(); composer.dispose();
      geometry.dispose(); material.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, []);
  return <div className="scene" ref={host} aria-hidden="true"><img className="scene-illustration" src={fallback} alt="" /></div>;
}
