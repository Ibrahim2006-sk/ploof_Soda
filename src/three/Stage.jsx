import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { makeRenderer } from './models.js';
import { fontsReady } from './label.js';

/** A canvas that runs `setup` once and only renders while on screen. */
export default function Stage({ setup, className, label, z = 10 }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    let dead = false, cleanup = () => {};
    fontsReady.then(() => {
      if (dead) return;
      let ctx;
      try { ctx = makeRenderer(canvas); } catch { canvas.classList.add('nogl'); return; }
      const { r, scene } = ctx;
      const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 100); cam.position.z = z;
      const api = setup({ scene, cam, canvas, renderer: r });
      const size = () => {
        const { clientWidth: w, clientHeight: h } = canvas;
        if (!w || !h) return;
        r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); api.resize?.(w, h);
      };
      const ro = new ResizeObserver(size); ro.observe(canvas); size();
      let visible = true;
      const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting)); io.observe(canvas);
      const clock = new THREE.Clock();
      r.setAnimationLoop(() => { const dt = Math.min(clock.getDelta(), 0.05); if (visible) { api.tick(clock.elapsedTime, dt); r.render(scene, cam); } });
      cleanup = () => { r.setAnimationLoop(null); ro.disconnect(); io.disconnect(); api.dispose?.(); r.dispose(); };
    });
    return () => { dead = true; cleanup(); };
  }, []);
  return <canvas ref={ref} className={className} aria-label={label} role="img" />;
}
