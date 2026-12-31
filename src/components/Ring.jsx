import { useState } from 'react';
import * as THREE from 'three';
import Stage from '../three/Stage.jsx';
import Sky from '../three/Sky.jsx';
import { makeCan } from '../three/models.js';
import { FLAVOURS } from '../../shared.js';

const MOODS = ['Chaos at 4pm', 'Post-commute reset', 'Deadline fuel', 'Sea-face sunset', 'Slow Sunday'];

export default function Ring() {
  const [i, setI] = useState(0);
  const [ctl] = useState(() => ({ target: 0 }));
  const n = FLAVOURS.length, step = (Math.PI * 2) / n;
  const go = (d) => { ctl.target += d; setI(((ctl.target % n) + n) % n); };

  const setup = ({ scene, cam, canvas }) => {
    const cans = FLAVOURS.map((f) => makeCan(f.id));
    cans.forEach((c) => scene.add(c));
    let cur = 0, rx = 4.2, x0 = null;
    canvas.addEventListener('pointerdown', (e) => (x0 = e.clientX));
    canvas.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 30) go(e.clientX < x0 ? 1 : -1); x0 = null; });
    cam.position.set(0, 0.8, 11.5); cam.lookAt(0, 0, 0);
    return {
      resize: (w, h) => (rx = Math.min(5, (w / h) * 3.2)),
      tick: (t) => {
        cur += (ctl.target - cur) * 0.08;
        cans.forEach((c, k) => {
          const a = (k - cur) * step, front = (Math.cos(a) + 1) / 2;
          c.position.set(Math.sin(a) * rx, Math.sin(t * 1.3 + k) * 0.06 - 0.2, Math.cos(a) * 3 - 1);
          c.rotation.y = a * 0.2 + (front > 0.98 ? Math.sin(t * 0.8) * 0.25 : 0);
          c.scale.setScalar(0.72 + front * 0.33);
        });
      },
    };
  };
  return (
    <section className="ring" id="moods">
      <Sky />
      <h2 className="big reveal">ONE CAN<br />PER MOOD</h2>
      <Stage setup={setup} className="ring-canvas" label="Rotating carousel of all five cans" />
      <div className="ring-ui">
        <button onClick={() => go(-1)} aria-label="Previous flavour">←</button>
        <p aria-live="polite"><b>{MOODS[i]}</b><span>{FLAVOURS[i].name}</span></p>
        <button onClick={() => go(1)} aria-label="Next flavour">→</button>
      </div>
    </section>
  );
}
