import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FLAVOURS, PACK } from '../../shared.js';
import { fontsReady } from '../three/label.js';
import { snapshot } from '../three/models.js';
import { fly, money, pop, useStore } from '../lib.jsx';

export function usePack(flavour, format) {
  const [src, setSrc] = useState('');
  useEffect(() => { let on = true; fontsReady.then(() => on && setSrc(snapshot(flavour, format))).catch(() => {}); return () => { on = false; }; }, [flavour, format]);
  return src;
}

function tilt(e) {
  const el = e.currentTarget, r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
  el.style.transform = `perspective(800px) rotateY(${x * 12}deg) rotateX(${-y * 12}deg) translateY(-6px)`;
}

export function Card({ product }) {
  const f = FLAVOURS.find((x) => x.id === product.flavour);
  const src = usePack(product.flavour, product.format);
  const { add } = useStore();
  const out = product.stock < 1;
  return (
    <article className="card reveal" onPointerMove={tilt} onPointerLeave={(e) => (e.currentTarget.style.transform = '')}>
      <Link to={`/drink/${product.slug}`} className="art" style={{ background: f.bg }}>
        <span className="chip">{f.word}</span>
        {src && <img src={src} alt={product.name} />}
      </Link>
      <h3>{product.name}</h3>
      <div className="buy">
        <div><strong>{money(product.price)}</strong><small>{product.ml} ml{out ? ' · sold out' : product.stock < 20 ? ` · only ${product.stock} left` : ''}</small></div>
        <button className="plus" disabled={out} aria-label={`Add ${product.name} to cart`} onClick={(e) => { add(product.slug); pop(); fly(e.currentTarget, src); }}>+</button>
      </div>
    </article>
  );
}

export function Shop() {
  const [format, setFormat] = useState('can');
  const { products } = useStore();
  return (
    <section className="section" id="shop">
      <h2 className="big reveal">PICK YOUR<br /><em>PLOOF ✺</em></h2>
      <div className="toggle" role="group" aria-label="Pack type">
        {['can', 'glass'].map((x) => <button key={x} aria-pressed={format === x} onClick={() => setFormat(x)}>{x === 'can' ? 'Cans' : 'Glass bottles'}</button>)}
      </div>
      <div className="grid">{products.filter((p) => p.format === format).map((p) => <Card key={p.slug} product={p} />)}</div>
    </section>
  );
}

function Slot({ slug, onRemove }) {
  const src = usePack(slug?.split('-')[0] || 'mango', 'can');
  return <button className={'slot' + (slug ? ' full' : '')} onClick={onRemove} disabled={!slug} aria-label={slug ? 'Remove from pack' : 'Empty slot'}>{slug ? <img src={src} alt="" /> : '+'}</button>;
}

export function PackBuilder() {
  const [items, setItems] = useState([]);
  const { bySlug, addPack, setOpen } = useStore();
  const sum = items.reduce((s, x) => s + bySlug(x).price, 0);
  const full = items.length === PACK.size;
  return (
    <section className="section pack" id="pack">
      <h2 className="big reveal">BUILD A <em>SIX-PACK</em></h2>
      <p className="lead">Tap flavours to fill the crate. A full crate takes {PACK.discount * 100}% off.</p>
      <div className="picker">
        {FLAVOURS.map((f) => <button key={f.id} className="pill" style={{ '--c': f.body }} disabled={full} onClick={() => { setItems([...items, `${f.id}-can`]); pop(); }}>{f.name}</button>)}
      </div>
      <div className="crate">{Array.from({ length: PACK.size }, (_, k) => <Slot key={k} slug={items[k]} onRemove={() => setItems(items.filter((_, j) => j !== k))} />)}</div>
      <div className="pack-foot">
        <strong>{full ? <><s>{money(sum)}</s> {money(sum - Math.round(sum * PACK.discount))}</> : `${items.length} / ${PACK.size} picked`}</strong>
        <button className="btn ghost" onClick={() => setItems(Array.from({ length: PACK.size }, () => `${FLAVOURS[Math.floor(Math.random() * FLAVOURS.length)].id}-can`))}>🎲 Surprise me</button>
        <button className="btn" disabled={!full} onClick={() => { addPack(items); setItems([]); setOpen(true); }}>Add pack to cart</button>
      </div>
    </section>
  );
}
