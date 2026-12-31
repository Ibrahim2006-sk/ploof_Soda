import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FLAVOURS, SHIPPING } from '../../shared.js';
import { api, money, useStore } from '../lib.jsx';
import Sky from '../three/Sky.jsx';
import { usePack } from './Shop.jsx';

export function Nav() {
  const { count, setOpen } = useStore();
  return (
    <nav className="nav">
      <Link to="/" className="logo">✺ PLOOF</Link>
      <div>{[['shop', 'Shop'], ['flavours', 'Flavours'], ['pack', 'Six-pack'], ['story', 'Story'], ['faq', 'FAQ']].map(([h, t]) => <Link key={h} to={`/#${h}`}>{t}</Link>)}<Link to="/track">Track order</Link></div>
      <button className="btn" data-cart onClick={() => setOpen(true)}>Cart <b key={count} className="badge">{count}</b></button>
    </nav>
  );
}

function Line({ line, index }) {
  const { bySlug, setQty } = useStore();
  const first = bySlug(line.slug || line.items[0]);
  const src = usePack(first.flavour, first.format);
  const price = line.items ? line.items.reduce((s, x) => s + bySlug(x).price, 0) : first.price;
  const name = line.items ? 'Custom six-pack' : first.name;
  return (
    <li>
      <img src={src} alt="" />
      <div><b>{name}</b>{line.items && <small>{[...new Set(line.items)].map((s) => `${line.items.filter((x) => x === s).length}× ${bySlug(s).name}`).join(', ')}</small>}<span>{money(price * line.qty)}</span></div>
      <div className="qty"><button onClick={() => setQty(index, line.qty - 1)} aria-label={`Less ${name}`}>−</button>{line.qty}<button onClick={() => setQty(index, line.qty + 1)} aria-label={`More ${name}`}>+</button></div>
    </li>
  );
}

export function Totals() {
  const { totals: t } = useStore();
  return (
    <dl className="totals">
      <dt>Subtotal</dt><dd>{money(t.subtotal)}</dd>
      {t.discount > 0 && <><dt>Six-pack discount</dt><dd>−{money(t.discount)}</dd></>}
      <dt>Delivery</dt><dd>{t.shipping ? money(t.shipping) : 'Free'}</dd>
      <dt><b>Total</b></dt><dd><b>{money(t.total)}</b></dd>
    </dl>
  );
}

export function Cart() {
  const { cart, open, setOpen, totals } = useStore();
  useEffect(() => { const k = (e) => e.key === 'Escape' && setOpen(false); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const left = SHIPPING.freeOver - (totals.subtotal - totals.discount);
  return (
    <>
      <div className={'scrim' + (open ? ' on' : '')} onClick={() => setOpen(false)} />
      <aside className={'drawer' + (open ? ' on' : '')} inert={!open} aria-label="Cart" data-lenis-prevent>
        <header><h2>Your crate</h2><button onClick={() => setOpen(false)} aria-label="Close cart">✕</button></header>
        {cart.length === 0 ? <p className="empty">Nothing here yet. Go pick a can.</p> : (
          <>
            <div className="meter"><i style={{ width: `${Math.min(100, 100 - (left / SHIPPING.freeOver) * 100)}%` }} /></div>
            <small>{left > 0 ? `${money(left)} more for free delivery` : 'Free delivery unlocked 🎉'}</small>
            <ul>{cart.map((l, i) => <Line key={l.slug || l.key} line={l} index={i} />)}</ul>
            <Totals />
            <Link className="btn wide" to="/checkout" onClick={() => setOpen(false)}>Checkout →</Link>
          </>
        )}
      </aside>
    </>
  );
}

export function Footer() {
  const [msg, setMsg] = useState('');
  async function sub(e) {
    e.preventDefault(); const form = e.currentTarget;
    try { await api('/subscribe', { method: 'POST', body: { email: form.email.value } }); form.reset(); setMsg("You're on the list."); } catch (x) { setMsg(x.message); }
  }
  return (
    <footer className="footer">
      <Sky scene="silk" />
      <div className="marquee small"><div>{[0, 1].map((k) => <span key={k}>{FLAVOURS.map((f) => `${f.word} ✺ `).join('').repeat(2)}</span>)}</div></div>
      <form onSubmit={sub}><input name="email" type="email" required placeholder="you@email.com" aria-label="Email address" /><button className="btn">Get drop alerts</button></form>
      <p role="status">{msg}</p>
      <div className="wordmark" aria-hidden="true">{'PLOOF'.split('').map((c, i) => <span key={i} style={{ '--d': i }}>{c}</span>)}</div>
      <p><Link to="/track">Track order</Link> · <Link to="/admin">Admin</Link> · © 2026 PLOOF</p>
    </footer>
  );
}
