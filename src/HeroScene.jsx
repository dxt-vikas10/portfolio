import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

// A procedural toroidal field. The same surface is used by WebGL and the
// Canvas 2D renderer so the hero remains visible without GPU acceleration.
const TAU = Math.PI * 2;
const U = 160, V = 38;
function surface(u, v, t) {
  const wave = Math.sin(3 * u - 2 * v + t) * 0.12;
  const tube = 0.52 + wave + 0.045 * Math.cos(8 * u + 3 * v - t);
  const r = 1.28 + tube * Math.cos(v);
  return new THREE.Vector3(r * Math.cos(u), r * Math.sin(u), tube * Math.sin(v) * 1.35);
}
function colorAt(u, v) {
  const mix = Math.max(0, Math.min(1, 0.5 + 0.5 * Math.sin(u + v * 0.7)));
  return new THREE.Color().setRGB(0.36 + 0.35 * mix, 0.36 + 0.50 * mix, 1);
}
export default function HeroScene({ paused = false }) {
  const host = useRef(null);
  const pauseRef = useRef(paused);
  useEffect(() => { pauseRef.current = paused; }, [paused]);
  useEffect(() => {
    const el = host.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let renderer = null, canvas, context, frame = 0, visible = true, disposed = false;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.z = 6.4;
    camera.updateMatrixWorld();
    const group = new THREE.Group();
    scene.add(group);
    const positions = new Float32Array(U * V * 3);
    const colors = new Float32Array(U * V * 3);
    const geometry = new THREE.BufferGeometry();
    for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
      const c = colorAt(i / U * TAU, j / V * TAU);
      colors.set([c.r, c.g, c.b], (i * V + j) * 3);
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({ size: 0.023, vertexColors: true, transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending, depthWrite: false });
    group.add(new THREE.Points(geometry, material));
    const lineGeometry = new THREE.BufferGeometry();
    const linePositions = new Float32Array(U * V * 6);
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    const lineMaterial = new THREE.LineBasicMaterial({ color: 0x6e70ff, transparent: true, opacity: 0.20, blending: THREE.AdditiveBlending, depthWrite: false });
    group.add(new THREE.LineSegments(lineGeometry, lineMaterial));
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      canvas = renderer.domElement;
    } catch {
      canvas = document.createElement('canvas');
      context = canvas.getContext('2d');
    }
    canvas.setAttribute('aria-hidden', 'true');
    el.appendChild(canvas);
    let w = 1, h = 1;
    const resize = () => {
      w = el.clientWidth || 1; h = el.clientHeight || 1;
      camera.aspect = w / h; camera.updateProjectionMatrix();
      if (renderer) renderer.setSize(w, h);
      else {
        const dpr = Math.min(devicePixelRatio, 1.5);
        canvas.width = w * dpr; canvas.height = h * dpr;
        canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
        context?.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };
    const observer = new ResizeObserver(resize); observer.observe(el); resize();
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    intersection.observe(el);
    let px = 0, py = 0, rx = 0, ry = 0, scroll = 0, lastFrame = 0, frozenTime = 0;
    const pointer = e => { px = (e.clientX / innerWidth - .5) * .65; py = (e.clientY / innerHeight - .5) * .5; };
    const onScroll = () => { scroll = Math.min(1, scrollY / Math.max(1, el.clientHeight)); };
    window.addEventListener('pointermove', pointer, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    const projected = new Array(U * V);
    const temp = new THREE.Vector3();
    const matrix = new THREE.Matrix4();
    const euler = new THREE.Euler();
    function draw(ms) {
      if (disposed) return;
      if (visible && (!context || ms - lastFrame >= 32)) {
        lastFrame = ms;
        if (!reduced.matches && !pauseRef.current) frozenTime = ms * .00028;
        const t = frozenTime;
        rx += ((reduced.matches || pauseRef.current ? 0 : py) - rx) * .05;
        ry += ((reduced.matches || pauseRef.current ? 0 : px) - ry) * .05;
        group.rotation.set(0.85 + rx + Math.sin(t * .7) * .1, -0.38 + ry + Math.sin(t * .4) * .15, -.42 + (reduced.matches ? 0 : scroll * .5));
        group.scale.setScalar(1 - (reduced.matches ? 0 : scroll * .12));
        group.updateMatrixWorld();
        matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        const mvp = new THREE.Matrix4().multiplyMatrices(matrix, group.matrixWorld);
        let lineIndex = 0;
        for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
          const u = i / U * TAU, v = j / V * TAU;
          const p = surface(u, v, t);
          const k = (i * V + j) * 3;
          positions[k] = p.x; positions[k + 1] = p.y; positions[k + 2] = p.z;
          if (!renderer) {
            const depth = temp.copy(p).applyMatrix4(group.matrixWorld).z;
            temp.copy(p).applyMatrix4(mvp);
            projected[i * V + j] = [(temp.x * .5 + .5) * w, (-temp.y * .5 + .5) * h, depth];
          }
          if (i % 5 === 0 || j % 5 === 0) {
            // Sparse longitudinal filaments, updated with the point surface.
            const q = surface((i + 1) / U * TAU, v, t);
            if (lineIndex + 6 <= linePositions.length) {
              linePositions.set([p.x, p.y, p.z, q.x, q.y, q.z], lineIndex); lineIndex += 6;
            }
          }
        }
        geometry.attributes.position.needsUpdate = true;
        lineGeometry.setDrawRange(0, lineIndex / 3);
        lineGeometry.attributes.position.needsUpdate = true;
        if (renderer) renderer.render(scene, camera);
        else if (context) {
          context.clearRect(0, 0, w, h);
          context.globalCompositeOperation = 'lighter';
          for (let i = 0; i < U; i++) {
            const u = i / U * TAU;
            const hue = 232 + 35 * Math.sin(u * 2 + t * .4);
            for (let j = 0; j < V; j++) {
              const [x, y, z] = projected[i * V + j];
              const brightness = Math.max(.18, Math.min(.9, .55 + z * .20 + .16 * Math.cos(j / V * TAU)));
              const size = Math.max(.65, Math.min(2.1, w / 390 * brightness * 1.7));
              context.fillStyle = 'hsla(' + hue + ',95%,72%,' + brightness + ')';
              context.fillRect(x, y, size, size);
              if (j % 6 === 0) {
                const next = projected[((i + 1) % U) * V + j];
                context.strokeStyle = 'hsla(' + hue + ',90%,67%,.13)';
                context.lineWidth = .65; context.beginPath(); context.moveTo(x, y); context.lineTo(next[0], next[1]); context.stroke();
              }
            }
          }
          context.globalCompositeOperation = 'source-over';
        }
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect(); intersection.disconnect();
      window.removeEventListener('pointermove', pointer); window.removeEventListener('scroll', onScroll);
      geometry.dispose(); material.dispose(); lineGeometry.dispose(); lineMaterial.dispose(); renderer?.dispose(); canvas.remove();
    };
  }, []);
  return <div className="field-canvas" ref={host} aria-hidden="true" />;
}
