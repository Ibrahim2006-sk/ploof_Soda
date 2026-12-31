import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FLAVOURS } from '../../shared.js';
import { api, fly, money, pop, useStore } from '../lib.jsx';
import { Card, usePack } from '../components/Shop.jsx';
import { Totals } from '../components/Chrome.jsx';
import Sky from '../three/Sky.jsx';

export function Drink() {
  const { slug } = useParams();
  const { bySlug, add, products } = useStore();
  const p = bySlug(slug);
  const src = usePack(p?.flavour || 'mango', p?.format || 'can');
  if (!p) return <main className="page"><h1>That drink doesn't exist.</h1><Link className="btn" to="/">Back home</Link></main>;
  const f = FLAVOURS.find((x) => x.id === p.flavour);
  const same = products.filter((x) => x.format === p.format), k = same.findIndex((x) => x.slug === slug);
  const prev = same[(k + same.length - 1) % same.length], next = same[(k + 1) % same.length];
  return (
    <main className="detail" style={{ background: f.bg, color: f.ink }}>
      <div className="detail-card">
        <div className="detail-art">{src && <img key={src} src={src} alt={p.name} />}</div>
        <div>
          <span className="chip">{f.sub}</span>
          <h1>{p.name}</h1>
          <p>{f.blurb}</p>
          <ul className="facts"><li><small>Price</small>{money(p.price)}</li><li><small>Volume</small>{p.ml} ml</li><li><small>Stock</small>{p.stock > 0 ? 'Available' : 'Sold out'}</li></ul>
          <button className="btn" disabled={p.stock < 1} onClick={(e) => { add(p.slug); pop(); fly(e.currentTarget, src); }}>Add to cart</button>
        </div>
      </div>
      <div className="pager"><Link to={`/drink/${prev.slug}`}>← {prev.name}</Link><Link to={`/drink/${next.slug}`}>{next.name} →</Link></div>
      <div className="grid three">{same.filter((x) => x.slug !== slug).slice(0, 3).map((x) => <Card key={x.slug} product={x} />)}</div>
    </main>
  );
}

const FIELDS = [['name', 'Full name', { minLength: 2, autoComplete: 'name' }], ['phone', 'Mobile (10 digits)', { pattern: '[6-9][0-9]{9}', inputMode: 'numeric', autoComplete: 'tel-national' }], ['address', 'Flat, building, street', { minLength: 8, autoComplete: 'street-address' }], ['city', 'City', { minLength: 2, autoComplete: 'address-level2' }], ['pincode', 'Pincode', { pattern: '[0-9]{6}', inputMode: 'numeric', autoComplete: 'postal-code' }]];

export function Checkout() {
  const { cart, clear, refresh } = useStore();
  const [done, setDone] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const order = await api('/orders', { method: 'POST', body: { ...Object.fromEntries(new FormData(e.currentTarget)), lines: cart } });
      setDone(order); clear(); refresh(); pop(); scrollTo(0, 0);
    } catch (x) { setErr(x.message); }
    setBusy(false);
  }
  if (done) return (
    <main className="page center">
      <div className="confetti" aria-hidden="true">{Array.from({ length: 60 }, (_, i) => <i key={i} style={{ '--x': `${(i * 37) % 100}vw`, '--d': `${(i % 10) * 0.12}s`, background: FLAVOURS[i % 5].body }} />)}</div>
      <h1>PLOOF! Order placed.</h1>
      <p>Your order ID is <b className="code">{done.id}</b>. Keep it to track delivery.</p>
      <p>Pay {money(done.total)} by cash or UPI when it arrives.</p>
      <Link className="btn" to="/track">Track it</Link>
    </main>
  );
  if (!cart.length) return <main className="page center"><h1>Your cart is empty.</h1><Link className="btn" to="/#shop">Shop drinks</Link></main>;
  return (
    <main className="page">
      <h1>Checkout</h1>
      <div className="checkout">
        <form className="panel" onSubmit={submit}>
          {FIELDS.map(([n, label, props]) => <label key={n}>{label}<input name={n} required {...props} /></label>)}
          <p className="err" role="alert">{err}</p>
          <button className="btn wide" disabled={busy}>{busy ? 'Placing…' : 'Place order · pay on delivery'}</button>
        </form>
        <div className="panel"><h3>Summary</h3><Totals /></div>
      </div>
    </main>
  );
}

const STEPS = ['placed', 'packed', 'shipped', 'delivered'];
export function Track() {
  const [o, setO] = useState(null), [err, setErr] = useState('');
  async function submit(e) {
    e.preventDefault(); setErr(''); setO(null);
    try { setO(await api('/orders/track', { method: 'POST', body: Object.fromEntries(new FormData(e.currentTarget)) })); } catch (x) { setErr(x.message); }
  }
  return (
    <main className="page">
      <h1>Track order</h1>
      <form className="panel narrow" onSubmit={submit}>
        <label>Order ID<input name="id" required placeholder="PL-XXXXXXXXXX" /></label>
        <label>Mobile<input name="phone" required inputMode="numeric" /></label>
        <button className="btn">Find it</button>
        <p className="err" role="alert">{err}</p>
      </form>
      {o && (o.status === 'cancelled' ? <p>Order {o.id} was cancelled.</p> : (
        <div className="panel narrow"><h3>{o.id} · {money(o.total)}</h3>
          <ol className="steps">{STEPS.map((s, i) => <li key={s} className={i <= STEPS.indexOf(o.status) ? 'on' : ''}>{s}</li>)}</ol>
        </div>))}
    </main>
  );
}

export function Admin() {
  const [key, setKey] = useState(''), [data, setData] = useState(null), [err, setErr] = useState(''), [tab, setTab] = useState('orders');
  const load = (k = key) => api('/admin/summary', { key: k }).then((d) => { setData(d); setErr(''); }).catch((x) => setErr(x.message));
  const act = (path, method, body) => api('/admin' + path, { method, body, key }).then(() => load()).catch((x) => setErr(x.message));
  useEffect(() => { if (!data) return; const t = setInterval(load, 15000); return () => clearInterval(t); }, [!!data, key]);
  if (!data) return (
    <main className="page"><h1>Admin</h1>
      <form className="panel narrow" onSubmit={(e) => { e.preventDefault(); load(); }}>
        <label>Password<input type="password" value={key} onChange={(e) => setKey(e.target.value)} required /></label>
        <button className="btn">Sign in</button><p className="err" role="alert">{err}</p>
      </form>
    </main>
  );
  return (
    <main className="page admin">
      <h1>Dashboard</h1>
      <div className="stats">{[[money(data.revenue), 'order value'], [data.count, 'orders'], [data.subscribers.length, 'subscribers'], [data.reviews.filter((r) => !r.approved).length, 'reviews waiting']].map(([a, b]) => <div key={b}><b>{a}</b><span>{b}</span></div>)}</div>
      <div className="toggle">{['orders', 'stock', 'reviews', 'emails'].map((t) => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>
      <p className="err" role="alert">{err}</p>
      <div className="table">
        {tab === 'orders' && (data.orders.length ? data.orders.map((o) => (
          <div key={o.id} className="row"><b>{o.id}</b><span>{o.name} · {o.phone}<br /><small>{o.address}, {o.city} {o.pincode}<br />{o.lines.map((l) => `${l.qty}× ${l.type === 'pack' ? `six-pack (${l.items.join(', ')})` : l.slug}`).join('; ')}</small></span><b>{money(o.total)}</b>
            <select value={o.status} disabled={o.status === 'cancelled'} onChange={(e) => act(`/orders/${o.id}`, 'PATCH', { status: e.target.value })} aria-label="Status">{[...STEPS, 'cancelled'].map((s) => <option key={s}>{s}</option>)}</select></div>)) : <p>No orders yet.</p>)}
        {tab === 'stock' && data.products.map((p) => (
          <form key={p.slug + p.price + p.stock} className="row" onSubmit={(e) => { e.preventDefault(); act(`/products/${p.slug}`, 'PATCH', { price: Number(e.target.price.value), stock: Number(e.target.stock.value) }); }}>
            <b>{p.name}</b><label>₹<input name="price" type="number" min="1" defaultValue={p.price} /></label><label>Stock<input name="stock" type="number" min="0" defaultValue={p.stock} /></label><button className="btn">Save</button></form>))}
        {tab === 'reviews' && (data.reviews.length ? data.reviews.map((r) => (
          <div key={r.id} className="row"><b>{r.name} {'★'.repeat(r.rating)}</b><span>{r.body}</span>
            <button className="btn" onClick={() => act(`/reviews/${r.id}`, 'PATCH', { approved: !r.approved })}>{r.approved ? 'Hide' : 'Approve'}</button>
            <button className="btn ghost" onClick={() => act(`/reviews/${r.id}`, 'DELETE')}>Delete</button></div>)) : <p>No reviews yet.</p>)}
        {tab === 'emails' && <p>{data.subscribers.join(', ') || 'No subscribers yet.'}</p>}
      </div>
    </main>
  );
}
