import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import * as THREE from 'three';
import Stage from '../three/Stage.jsx';
import { makeCan, labelTexture } from '../three/models.js';
import { FLAVOURS } from '../../shared.js';
import { fly, pop, useStore, money } from '../lib.jsx';
import { snapshot } from '../three/models.js';
gsap.registerPlugin(ScrollTrigger);

export default function Flip() {
  const wrap = useRef(null), progress = useRef(0);
  const [i, setI] = useState(0);
  const { add, bySlug } = useStore();
  const f = FLAVOURS[i], n = FLAVOURS.length;

  useEffect(() => {
    const st = ScrollTrigger.create({
      trigger: wrap.current, start: 'top top', end: 'bottom bottom',
      onUpdate: (s) => { progress.current = s.progress; setI(Math.round(s.progress * (n - 1))); wrap.current.style.setProperty('--p', s.progress); },
    });
    return () => st.kill();
  }, []);

  const setup = ({ scene }) => {
    const can = makeCan(FLAVOURS[0].id); scene.add(can);
    let p = 0, shown = 0;
    return {
      resize: (w, h) => can.scale.setScalar(Math.min(1, (w / h) * 1.3)),
      tick: (t) => {
        p += (progress.current * (n - 1) - p) * 0.1;
        const k = Math.round(p);
        // One full turn per flavour; the label swaps while the back faces you.
        can.rotation.y = p * Math.PI * 2;
        can.rotation.z = Math.sin(p * Math.PI) * 0.22 - 0.05;
        can.position.y = Math.sin(t * 1.5) * 0.07;
        if (k !== shown) { shown = k; can.getObjectByName('label').material.map = labelTexture(FLAVOURS[k].id); }
      },
    };
  };

  const half = Math.ceil(f.word.length / 2);
  return (
    <section ref={wrap} className="flip" id="flavours" style={{ height: `${n * 90}vh` }}>
      <div className="flip-pin" style={{ background: f.bg, color: f.ink }}>
        <div className="flip-top"><span>Flavour flip · scroll</span><b>{String(i + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}</b></div>
        <h2 className="flip-word" key={f.id} aria-label={f.name}><span aria-hidden="true">{f.word.slice(0, half)}</span><i /><span aria-hidden="true">{f.word.slice(half)}</span></h2>
        <Stage setup={setup} className="flip-can" label={`${f.name} can`} />
        <div className="flip-bottom">
          <p><b>{f.sub}</b><br />{f.blurb}</p>
          <div className="bars" aria-hidden="true">{FLAVOURS.map((x, k) => <i key={x.id} style={{ '--fill': `clamp(0, calc(var(--p, 0) * ${n} - ${k}), 1)` }} />)}</div>
          <button className="btn" style={{ background: f.ink, color: f.bg }} onClick={(e) => { add(`${f.id}-can`); pop(); fly(e.currentTarget, snapshot(f.id, 'can')); }}>
            Add can · {money(bySlug(`${f.id}-can`).price)}
          </button>
        </div>
      </div>
    </section>
  );
}
