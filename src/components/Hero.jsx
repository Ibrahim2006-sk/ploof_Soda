import { useState } from 'react';
import gsap from 'gsap';
import * as THREE from 'three';
import Stage from '../three/Stage.jsx';
import Sky from '../three/Sky.jsx';
import { makeCan, labelTexture } from '../three/models.js';
import { pop, unlockAudio } from '../lib.jsx';
import { FLAVOURS } from '../../shared.js';

function makeSpriteTexture(type) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (type === 'mist') {
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.35, 'rgba(245,250,255,0.55)');
    grad.addColorStop(0.75, 'rgba(235,245,255,0.16)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  } else {
    // Crisp glossy droplet/bubble sprite
    const grad = g.createRadialGradient(26, 24, 3, 32, 32, 26);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.45)');
    grad.addColorStop(0.85, 'rgba(255,255,255,0.85)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(32, 32, 26, 0, Math.PI * 2);
    g.fill();
  }
  return new THREE.CanvasTexture(c);
}

function createParticleLayer(count, texture) {
  const pos = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const alpha = new Float32Array(count);
  pos.fill(999);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: texture } },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      varying float vAlpha;
      void main() {
        vAlpha = aAlpha;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (420.0 / max(1.0, -mv.z));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        float a = tex.a * vAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(tex.rgb, a);
      }
    `,
    transparent: true,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  const pool = Array.from({ length: count }, () => ({
    life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, s0: 0.2, s1: 0.5, a0: 0.8, grav: 0, drag: 1,
  }));
  return { points, geo, pos, size, alpha, pool, cursor: 0 };
}

export default function Hero() {
  const [i, setI] = useState(0);
  const [hero] = useState(() => ({}));

  const setup = ({ scene, cam, canvas }) => {
    const root = new THREE.Group();
    const can = makeCan(FLAVOURS[0].id);
    root.add(can);
    scene.add(root);

    const tab = can.getObjectByName('tab');
    const flap = can.getObjectByName('flap');
    const mouth = can.getObjectByName('mouth');
    const spout = can.getObjectByName('spout');

    const mistTex = makeSpriteTexture('mist');
    const bubbleTex = makeSpriteTexture('bubble');
    const mist = createParticleLayer(150, mistTex);
    const fizz = createParticleLayer(190, bubbleTex);
    scene.add(mist.points, fizz.points);

    const origin = new THREE.Vector3();
    const upDir = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const tmp = new THREE.Vector3();

    const emitFromSpout = (mistCount, fizzCount) => {
      root.updateMatrixWorld(true);
      spout.getWorldPosition(origin);
      can.getWorldQuaternion(quat);
      upDir.set(0, 1, 0).applyQuaternion(quat).normalize();

      for (let n = 0; n < mistCount; n++) {
        const k = mist.cursor;
        mist.cursor = (mist.cursor + 1) % mist.pool.length;
        const p = mist.pool[k];
        const idx = k * 3;
        mist.pos[idx] = origin.x + (Math.random() - 0.5) * 0.08;
        mist.pos[idx + 1] = origin.y + (Math.random() - 0.5) * 0.04;
        mist.pos[idx + 2] = origin.z + (Math.random() - 0.5) * 0.08;

        const speed = 1.05 + Math.random() * 1.65;
        tmp.set((Math.random() - 0.5) * 0.9, 0.75 + Math.random() * 0.55, (Math.random() - 0.5) * 0.9).normalize();
        tmp.lerp(upDir, 0.65).normalize().multiplyScalar(speed);
        p.vx = tmp.x; p.vy = tmp.y; p.vz = tmp.z;
        p.maxLife = 0.38 + Math.random() * 0.38;
        p.life = p.maxLife;
        p.s0 = 0.34 + Math.random() * 0.24;
        p.s1 = 0.95 + Math.random() * 0.65;
        p.a0 = 0.52 + Math.random() * 0.30;
        p.grav = -0.25;
        p.drag = 4.2;
      }

      for (let n = 0; n < fizzCount; n++) {
        const k = fizz.cursor;
        fizz.cursor = (fizz.cursor + 1) % fizz.pool.length;
        const p = fizz.pool[k];
        const idx = k * 3;
        fizz.pos[idx] = origin.x + (Math.random() - 0.5) * 0.06;
        fizz.pos[idx + 1] = origin.y + (Math.random() - 0.5) * 0.04;
        fizz.pos[idx + 2] = origin.z + (Math.random() - 0.5) * 0.06;

        const speed = 3.2 + Math.random() * 4.4;
        tmp.set((Math.random() - 0.5) * 1.35, 0.8 + Math.random() * 0.8, (Math.random() - 0.5) * 1.35).normalize();
        tmp.lerp(upDir, 0.62).normalize().multiplyScalar(speed);
        p.vx = tmp.x; p.vy = tmp.y; p.vz = tmp.z;
        p.maxLife = 0.65 + Math.random() * 0.65;
        p.life = p.maxLife;
        p.s0 = 0.06 + Math.random() * 0.11;
        p.s1 = p.s0 * 1.25;
        p.a0 = 0.78 + Math.random() * 0.22;
        p.grav = 5.4;
        p.drag = 0.65;
      }
    };

    const stepParticles = (layer, dt) => {
      let dirty = false;
      for (let k = 0; k < layer.pool.length; k++) {
        const p = layer.pool[k];
        if (p.life <= 0) continue;
        dirty = true;
        p.life -= dt;
        if (p.life <= 0) {
          layer.alpha[k] = 0;
          layer.pos[k * 3] = 999;
          continue;
        }
        const damp = Math.exp(-p.drag * dt);
        p.vx *= damp;
        p.vy = p.vy * damp - p.grav * dt;
        p.vz *= damp;
        const idx = k * 3;
        layer.pos[idx] += p.vx * dt;
        layer.pos[idx + 1] += p.vy * dt;
        layer.pos[idx + 2] += p.vz * dt;
        const progress = 1 - p.life / p.maxLife;
        layer.size[k] = p.s0 + (p.s1 - p.s0) * progress;
        layer.alpha[k] = p.a0 * Math.pow(1 - progress, 1.35);
      }
      if (dirty) {
        layer.geo.attributes.position.needsUpdate = true;
        layer.geo.attributes.aSize.needsUpdate = true;
        layer.geo.attributes.aAlpha.needsUpdate = true;
      }
    };

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const anim = {
      introSpin: reduced ? 0 : -Math.PI * 2.15,
      showcaseSpin: 0,
      pitch: 0,
      roll: -0.07,
      liftY: 0,
      scaleBoost: 1,
      sprayRate: 0,
    };

    let spin = 0, vx = 0, drag = null, px = 0, py = 0, baseScale = 1;
    let activeTl = null;
    let swapTimer = null;

    const down = (e) => { drag = { x: e.clientX, moved: 0 }; canvas.setPointerCapture(e.pointerId); };
    const move = (e) => {
      px = e.clientX / innerWidth - 0.5;
      py = e.clientY / innerHeight - 0.5;
      if (drag) {
        const d = e.clientX - drag.x;
        drag.x = e.clientX;
        drag.moved += Math.abs(d);
        spin += d * 0.01;
        vx = d * 0.01;
      }
    };
    const up = () => { if (drag && drag.moved < 6) hero.crack(); drag = null; };
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', () => (drag = null));

    const addCrackPhase = (tl, startAt, silent) => {
      // Pitch can forward so lid & pull tab face viewer
      tl.to(anim, { pitch: 0.88, liftY: 0.14, scaleBoost: 1.07, roll: 0.02, duration: 0.52, ease: 'power2.inOut' }, startAt);

      const popAt = startAt + 0.44;
      tl.call(() => {
        if (!silent) pop();
        mouth.visible = true;
        emitFromSpout(24, 38);
      }, null, popAt);

      // Pull tab lifts, scored flap folds into can, recoil bounce
      tl.to(tab.rotation, { x: -0.84, duration: 0.14, ease: 'power2.out' }, popAt);
      tl.to(tab.rotation, { x: -0.24, duration: 0.28, ease: 'power2.inOut' }, popAt + 0.18);
      tl.to(flap.rotation, { x: -1.08, duration: 0.12, ease: 'power2.out' }, popAt);
      tl.to(anim, { liftY: 0.03, duration: 0.09, ease: 'power2.out' }, popAt);
      tl.to(anim, { liftY: 0.15, duration: 0.35, ease: 'elastic.out(1, 0.4)' }, popAt + 0.09);

      // Pressurized fizz spray stream
      tl.set(anim, { sprayRate: 1 }, popAt);
      tl.to(anim, { sprayRate: 0, duration: 0.42, ease: 'power1.out' }, popAt + 0.16);

      // Tilt smoothly back upright
      tl.to(anim, { pitch: 0, liftY: 0, scaleBoost: 1, roll: -0.07, duration: 0.65, ease: 'power2.inOut' }, popAt + 0.72);
    };

    hero.crack = (silent = false) => {
      if (activeTl) activeTl.kill();
      if (!silent) pop();

      // Align front of can smoothly toward viewer before tilting forward
      const targetSpin = Math.round((spin + anim.showcaseSpin) / (Math.PI * 2)) * Math.PI * 2 - anim.showcaseSpin;
      vx = 0;

      // Reset lid briefly if already open so the crack motion plays cleanly
      mouth.visible = false;
      tab.rotation.x = 0;
      flap.rotation.x = 0;

      const tl = gsap.timeline();
      activeTl = tl;
      tl.to({ s: spin }, {
        s: targetSpin,
        duration: 0.4,
        ease: 'power2.out',
        onUpdate() { spin = this.targets()[0].s; },
      }, 0);
      addCrackPhase(tl, 0.04, true); // sound already triggered immediately on user click
    };

    hero.set = (id) => {
      clearTimeout(swapTimer);
      gsap.to(can.rotation, { y: can.rotation.y + Math.PI * 2, duration: 0.9, ease: 'power3.inOut' });
      swapTimer = setTimeout(() => {
        can.getObjectByName('label').material.map = labelTexture(id);
        mouth.visible = false;
        tab.rotation.x = 0;
        flap.rotation.x = 0;
      }, 420);
    };

    // Choreographed intro on page load (spin from back -> tilt forward -> crack & fizz -> tilt back -> showcase)
    unlockAudio();
    if (!reduced) {
      const intro = gsap.timeline();
      activeTl = intro;
      intro.fromTo(anim, { liftY: -4.2 }, { liftY: 0, duration: 1.05, ease: 'back.out(1.05)' }, 0);
      intro.to(anim, { introSpin: 0, duration: 1.2, ease: 'power3.out' }, 0);
      addCrackPhase(intro, 1.08, false);
    }

    let sprayAcc = 0;
    return {
      resize: (w, h) => {
        baseScale = Math.min(1, (w / h) * 1.15);
        cam.position.y = 0.1;
      },
      tick: (t, dt) => {
        if (!drag) {
          spin += vx;
          vx *= 0.94;
          // Gentle continuous showcase rotation when upright & idle
          if (anim.pitch < 0.05 && Math.abs(vx) < 0.005) {
            anim.showcaseSpin += dt * 0.28;
          }
        }
        const s = Math.min(1, scrollY / innerHeight);
        root.scale.setScalar(baseScale * anim.scaleBoost);
        root.position.y = anim.liftY;
        root.rotation.set(
          0.08 + anim.pitch + py * 0.24 * (1 - anim.pitch * 0.6) + s * 0.55,
          spin + anim.introSpin + anim.showcaseSpin + px * 0.45 + s * 4,
          anim.roll + Math.sin(t * 1.1) * 0.025 + s * 0.35,
        );
        can.position.y = Math.sin(t * 1.4) * 0.07 * (1 - Math.min(1, anim.pitch));

        if (anim.sprayRate > 0.02) {
          sprayAcc += dt * 95 * anim.sprayRate;
          const emitM = Math.floor(sprayAcc);
          if (emitM > 0) {
            sprayAcc -= emitM;
            emitFromSpout(emitM, Math.ceil(emitM * 1.3));
          }
        }
        stepParticles(mist, dt);
        stepParticles(fizz, dt);
      },
      dispose: () => {
        activeTl?.kill();
        clearTimeout(swapTimer);
        mistTex.dispose();
        bubbleTex.dispose();
        mist.geo.dispose();
        mist.points.material.dispose();
        fizz.geo.dispose();
        fizz.points.material.dispose();
      },
    };
  };

  const row = (text, cls) => (
    <div className={'marquee ' + cls} aria-hidden="true"><div>{[0, 1].map((k) => <span key={k}>{text.repeat(3)}</span>)}</div></div>
  );
  return (
    <header className="hero" id="top">
      <Sky />
      <h1 className="sr">PLOOF: sparkling drinks made from Indian fruit</h1>
      {row('CRACK ONE OPEN ✺ ', 'm1')}
      {row('DESI FRUIT, LOUD BUBBLES ✺ ', 'm2')}
      <Stage setup={setup} className="hero-can" label="3D can of PLOOF. Drag to spin, click to open." />
      <div className="hero-ui">
        <button className="btn light" onClick={() => hero.crack?.(false)}>Crack it open 🔊</button>
        <div className="swatches" role="group" aria-label="Choose flavour">
          {FLAVOURS.map((f, k) => (
            <button key={f.id} style={{ background: f.body }} aria-label={f.name} aria-pressed={k === i} onClick={() => { setI(k); hero.set?.(f.id); }} />
          ))}
        </div>
        <a className="btn" href="#shop">Shop the range →</a>
      </div>
    </header>
  );
}
