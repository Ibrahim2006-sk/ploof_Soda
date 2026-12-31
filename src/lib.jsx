import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { BRAND, PRODUCTS, quote } from '../shared.js';

export const money = (n) => BRAND.currency + Number(n).toLocaleString('en-IN');

export async function api(path, { method = 'GET', body, key } = {}) {
  const res = await fetch('/api' + path, { method, headers: { ...(body && { 'content-type': 'application/json' }), ...(key && { 'x-admin-key': key }) }, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({ error: 'Server is not responding' }));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// Synthesised "pssht" so there is no audio file to ship.
let ac;
let unlockBound = false;

function getAudioContext() {
  if (!ac) ac = new AudioContext();
  return ac;
}

export function unlockAudio() {
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (unlockBound) return;
    unlockBound = true;
    const resume = () => {
      try {
        if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      } catch { /* ignore */ }
      if (ac && ac.state === 'running') {
        ['pointerdown', 'touchstart', 'keydown'].forEach((ev) => removeEventListener(ev, resume));
      }
    };
    ['pointerdown', 'touchstart', 'keydown'].forEach((ev) => addEventListener(ev, resume, { passive: true }));
  } catch { /* audio is a bonus */ }
}

function playPop(ctx) {
  const t = ctx.currentTime, len = ctx.sampleRate * 0.9, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (i < 900 ? 1 : 0.35 * Math.pow(1 - i / len, 2) * (Math.random() > 0.4 ? 1 : 0.2));
  const src = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf; hp.type = 'highpass'; hp.frequency.value = 2600; g.gain.value = 0.5;
  src.connect(hp).connect(g).connect(ctx.destination); src.start(t);
  const o = ctx.createOscillator(), og = ctx.createGain();
  o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.12);
  og.gain.setValueAtTime(0.5, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  o.connect(og).connect(ctx.destination); o.start(t); o.stop(t + 0.15);
}

export function pop() {
  try {
    const ctx = getAudioContext();
    if (ctx.state === 'running') {
      playPop(ctx);
      return;
    }
    const calledAt = Date.now();
    ctx.resume().then(() => {
      // Avoid playing a stale intro pop long after the animation if autoplay was blocked.
      if (ctx.state === 'running' && Date.now() - calledAt < 1000) playPop(ctx);
    }).catch(() => {});
  } catch { /* audio is a bonus */ }
}

export function fly(fromEl, src) {
  const to = document.querySelector('[data-cart]');
  if (!to || !fromEl || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = fromEl.getBoundingClientRect(), b = to.getBoundingClientRect();
  const img = new Image(); img.src = src; img.className = 'flyer';
  img.style.left = a.left + a.width / 2 - 40 + 'px'; img.style.top = a.top + 'px';
  document.body.append(img);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top - a.top - 40;
  img.animate([{ transform: 'none' }, { transform: `translate(${dx / 2}px,${Math.min(dy, 0) - 120}px) rotate(180deg) scale(.8)` }, { transform: `translate(${dx}px,${dy}px) rotate(360deg) scale(.1)`, opacity: 0.5 }], { duration: 750, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => img.remove();
}

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

function load() {
  try {
    const known = new Set(PRODUCTS.map((p) => p.slug));
    return JSON.parse(localStorage.getItem('ploof-cart') || '[]').filter((l) => (l.items || [l.slug]).every((s) => known.has(s)));
  } catch { return []; }
}

export function Store({ children }) {
  const [products, setProducts] = useState(PRODUCTS);
  const [cart, setCart] = useState(load);
  const [open, setOpen] = useState(false);
  const refresh = () => api('/products').then((rows) => setProducts(PRODUCTS.map((p) => ({ ...p, ...rows.find((r) => r.slug === p.slug) })))).catch(() => {});
  useEffect(() => { refresh(); }, []);
  useEffect(() => { try { localStorage.setItem('ploof-cart', JSON.stringify(cart)); } catch { /* private mode */ } }, [cart]);
  const value = useMemo(() => {
    const bySlug = (s) => products.find((p) => p.slug === s);
    return {
      products, bySlug, cart, open, setOpen, refresh,
      count: cart.reduce((s, l) => s + l.qty * (l.items?.length || 1), 0),
      totals: quote(cart, (s) => bySlug(s).price),
      add: (slug) => setCart((c) => c.some((l) => l.slug === slug) ? c.map((l) => (l.slug === slug ? { ...l, qty: Math.min(24, l.qty + 1) } : l)) : [...c, { type: 'item', slug, qty: 1 }]),
      addPack: (items) => setCart((c) => [...c, { type: 'pack', items, qty: 1, key: Date.now() }]),
      setQty: (i, qty) => setCart((c) => qty < 1 ? c.filter((_, j) => j !== i) : c.map((l, j) => (j === i ? { ...l, qty: Math.min(24, qty) } : l))),
      clear: () => setCart([]),
    };
  }, [products, cart, open]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
