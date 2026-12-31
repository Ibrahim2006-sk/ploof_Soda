import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import Stage from '../three/Stage.jsx';
import Sky from '../three/Sky.jsx';
import { makeCan } from '../three/models.js';
import { FLAVOURS } from '../../shared.js';

const MOODS = ['Chaos at 4pm', 'Post-commute reset', 'Deadline fuel', 'Sea-face sunset', 'Slow Sunday'];

const wrapMod = (v, n) => ((v % n) + n) % n;

function wrapAngle(a) {
  const twoPi = Math.PI * 2;
  let r = (a + Math.PI) % twoPi;
  if (r < 0) r += twoPi;
  return r - Math.PI;
}

export default function Ring() {
  const [i, setI] = useState(0);
  const ctlRef = useRef({ target: 0, goTo: null, step: null });
  const n = FLAVOURS.length;

  const go = (d) => ctlRef.current.step?.(d);
  const goTo = (k) => ctlRef.current.goTo?.(k);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest('input, textarea, select')) return;
      const el = document.getElementById('moods');
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.top > innerHeight * 0.6 || rect.bottom < innerHeight * 0.4) return;
      if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const setup = ({ scene, cam, canvas }) => {
    const cans = FLAVOURS.map((f, idx) => {
      const c = makeCan(f.id);
      c.userData.index = idx;
      scene.add(c);
      return c;
    });

    const stepAngle = (Math.PI * 2) / n;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    let cur = 0;
    let prevCur = 0;
    let target = 0;
    let springVel = 0;
    let rx = 3.8;
    let hoverX = 0;
    let drag = null;
    const spinBoost = new Array(n).fill(0);

    const syncIndex = (nextTarget) => {
      const nextIdx = wrapMod(Math.round(nextTarget), n);
      setI(nextIdx);
    };

    ctlRef.current.step = (d) => {
      target = Math.round(target) + d;
      syncIndex(target);
    };

    ctlRef.current.goTo = (idx) => {
      const curMod = wrapMod(Math.round(target), n);
      let delta = idx - curMod;
      if (delta > n / 2) delta -= n;
      if (delta < -n / 2) delta += n;
      target = Math.round(target) + delta;
      syncIndex(target);
    };

    const getHitIndex = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, cam);
      const hits = raycaster.intersectObjects(cans, true);
      if (!hits.length) return -1;
      let obj = hits[0].object;
      while (obj && obj.userData.index === undefined) obj = obj.parent;
      return obj ? obj.userData.index : -1;
    };

    const onDown = (e) => {
      drag = {
        x: e.clientX,
        y: e.clientY,
        lastX: e.clientX,
        lastTime: performance.now(),
        moved: 0,
        vx: 0,
      };
      springVel = 0;
      canvas.setPointerCapture(e.pointerId);
    };

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      hoverX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;

      if (!drag) {
        if (e.pointerType === 'mouse') {
          canvas.style.cursor = getHitIndex(e.clientX, e.clientY) >= 0 ? 'pointer' : 'grab';
        }
        return;
      }

      const now = performance.now();
      const dx = e.clientX - drag.lastX;
      const dtMs = Math.max(8, now - drag.lastTime);
      drag.moved += Math.abs(dx) + Math.abs(e.clientY - drag.y) * 0.25;
      drag.y = e.clientY;
      drag.lastX = e.clientX;
      drag.lastTime = now;

      const sensitivity = 1 / Math.max(150, rect.width * 0.21);
      const deltaCur = -dx * sensitivity;
      cur += deltaCur;
      target = cur;

      const instVel = deltaCur / (dtMs / 1000);
      drag.vx = drag.vx * 0.55 + instVel * 0.45;
      syncIndex(cur);
    };

    const finishDrag = (e) => {
      if (!drag) return;
      const wasTap = drag.moved < 8;
      const releaseVx = THREE.MathUtils.clamp(drag.vx, -10, 10);
      const clientX = e.clientX;
      const clientY = e.clientY;
      drag = null;

      if (wasTap) {
        const hit = getHitIndex(clientX, clientY);
        if (hit >= 0) {
          const active = wrapMod(Math.round(target), n);
          if (hit === active) {
            if (!reduced) spinBoost[hit] += Math.PI * 2;
          } else {
            ctlRef.current.goTo(hit);
          }
          return;
        }
        // Fallback: click left/right half of stage steps one can
        const rect = canvas.getBoundingClientRect();
        const rel = (clientX - rect.left) / Math.max(1, rect.width);
        if (rel < 0.35) ctlRef.current.step(-1);
        else if (rel > 0.65) ctlRef.current.step(1);
        else target = Math.round(cur);
        return;
      }

      // Momentum-assisted snap to nearest can
      const projected = cur + releaseVx * 0.14;
      target = Math.round(projected);
      springVel = releaseVx * 0.72;
      syncIndex(target);
    };

    const onLeave = () => { hoverX = 0; };

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', finishDrag);
    canvas.addEventListener('pointercancel', finishDrag);
    canvas.addEventListener('pointerleave', onLeave);

    cam.position.set(0, 0.2, 13.8);
    cam.lookAt(0, -0.05, 0);

    return {
      resize: (w, h) => {
        const aspect = w / Math.max(1, h);
        cam.position.z = aspect < 0.8 ? 17.5 : aspect < 1.2 ? 15.2 : 13.8;
        rx = THREE.MathUtils.clamp(aspect * 2.85, 2.6, 5.1);
      },
      tick: (t, dt) => {
        if (!drag) {
          if (reduced) {
            cur = target;
            springVel = 0;
          } else {
            // Critically damped spring for silky, framerate-independent glides
            const omega = 7.4;
            const diff = cur - target;
            const exp = Math.exp(-omega * dt);
            const temp = (springVel + omega * diff) * dt;
            springVel = (springVel - omega * temp) * exp;
            cur = target + (diff + temp) * exp;
          }
        }

        const safeDt = Math.max(0.001, dt);
        const curVel = THREE.MathUtils.clamp((cur - prevCur) / safeDt, -12, 12);
        prevCur = cur;

        cans.forEach((c, k) => {
          const a = wrapAngle((k - cur) * stepAngle);
          const front = (Math.cos(a) + 1) / 2;

          // Smooth crescent arc: center front, flanking mid, outer cans cleanly wide (never tucked behind mid)
          const xArc = Math.sin(a) - 0.36 * Math.sin(2 * a) + 0.05 * Math.sin(3 * a);
          const x = xArc * rx;
          const z = Math.cos(a) * 2.25 - 0.25;
          const bob = reduced ? 0 : Math.sin(t * 1.45 + k * 1.35) * (0.032 + front * 0.025);
          const y = -0.14 + (1 - front) * 0.05 + bob;

          c.position.set(x, y, z);

          // Scale preserves strong hierarchy while keeping outer cans crisp & readable
          const sc = 0.72 + Math.pow(front, 1.15) * 0.34;
          c.scale.setScalar(sc);

          // Smooth decay for interactive front-can twirl
          if (spinBoost[k] > 0.001) {
            const stepSpin = spinBoost[k] * (1 - Math.exp(-7 * dt));
            spinBoost[k] -= stepSpin;
          } else {
            spinBoost[k] = 0;
          }

          const idleSway = !reduced && front > 0.85 ? Math.sin(t * 0.85) * 0.14 * ((front - 0.85) / 0.15) : 0;
          const parallax = !reduced ? hoverX * 0.14 * front : 0;
          c.rotation.y = -Math.sin(a) * 0.26 + idleSway + parallax + spinBoost[k];
          c.rotation.x = 0.05 + (1 - front) * 0.04;
          c.rotation.z = reduced ? 0 : THREE.MathUtils.clamp(-curVel * 0.032 * (0.35 + front * 0.65), -0.14, 0.14);
        });
      },
      dispose: () => {
        canvas.removeEventListener('pointerdown', onDown);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerup', finishDrag);
        canvas.removeEventListener('pointercancel', finishDrag);
        canvas.removeEventListener('pointerleave', onLeave);
      },
    };
  };

  const active = FLAVOURS[i];

  return (
    <section className="ring" id="moods">
      <Sky />
      <div
        className="ring-glow"
        aria-hidden="true"
        style={{ background: `radial-gradient(circle at 50% 53%, ${active.body}66 0%, ${active.body}22 28%, transparent 60%)` }}
      />
      <div className="ring-head reveal">
        <span className="ring-kicker">Pick your vibe</span>
        <h2 className="big">ONE CAN, PER MOOD</h2>
      </div>
      <Stage setup={setup} className="ring-canvas" label="Interactive 3D carousel of all five cans. Drag or click a can to focus." />
      <div className="ring-ui">
        <button className="ring-arrow" onClick={() => go(-1)} aria-label="Previous flavour">←</button>
        <div className="ring-meta">
          <p key={i} className="ring-caption" aria-live="polite">
            <b>{MOODS[i]}</b>
            <span>{active.name} · {active.sub}</span>
          </p>
          <div className="ring-dots" role="tablist" aria-label="Choose mood">
            {FLAVOURS.map((f, k) => (
              <button
                key={f.id}
                role="tab"
                aria-selected={k === i}
                aria-label={`${MOODS[k]} — ${f.name}`}
                className={k === i ? 'on' : ''}
                onClick={() => goTo(k)}
              />
            ))}
          </div>
        </div>
        <button className="ring-arrow" onClick={() => go(1)} aria-label="Next flavour">→</button>
      </div>
    </section>
  );
}
