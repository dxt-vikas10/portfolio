import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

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
    scene.add(new THREE.AmbientLight(0xb9c6ad, 0.55));
    const key = new THREE.DirectionalLight(0xf2ffcf, 3.5);
    key.position.set(2, 4, 4); scene.add(key);
    const rim = new THREE.PointLight(0x80b6ff, 24, 12);
    rim.position.set(-3, -1, -2); scene.add(rim);
    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el); resize();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let pointerX = 0, pointerY = 0, frame, disposed = false;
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
      renderer.render(scene, camera);
      frame = requestAnimationFrame(draw);
    }
    draw();
    return () => {
      disposed = true; cancelAnimationFrame(frame);
      observer.disconnect(); window.removeEventListener('pointermove', pointer);
      geometry.dispose(); material.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, []);
  return <div className="scene" ref={host} aria-hidden="true"><div className="scene-fallback" /></div>;
}
