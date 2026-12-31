import { useEffect, useState } from 'react';
import Sky from '../three/Sky.jsx';
import { mascot, fontsReady } from '../three/label.js';
import { api } from '../lib.jsx';
import { FLAVOURS } from '../../shared.js';

export function Mascot({ id, size = 220 }) {
  return <canvas className="mascot" width={440} height={440} style={{ width: size, height: size }} aria-hidden="true"
    ref={(c) => { if (c) fontsReady.then(() => { const g = c.getContext('2d'); g.clearRect(0, 0, 440, 440); mascot(g, id, 220, 215, 1); }); }} />;
}

const STEPS = [['01', 'Real fruit', 'Each flavour starts from the fruit it is named after.'], ['02', 'Cold and slow', 'Pressed and chilled so it keeps its bite.'], ['03', 'Then bubbles', 'Carbonated last, sealed loud.']];

export function Story() {
  const [step, setStep] = useState(0);
  useEffect(() => { const t = setInterval(() => setStep((s) => (s + 1) % STEPS.length), 3500); return () => clearInterval(t); }, []);
  const [num, title, text] = STEPS[step];
  return (
    <section className="section" id="story">
      <div className="bento">
        <div className="tile hero-tile reveal"><p>BORN SWEATY.<br />SERVED FROSTY.</p><Mascot id="mango" size={280} /></div>
        <div className="tile lime reveal">
          <h2>FRUIT<br />FIRST.</h2>
          <div className="marquee small"><div>{[0, 1].map((k) => <span key={k}>{FLAVOURS.map((f) => `● ${f.sub} `).join('')}</span>)}</div></div>
          <p>Aam, nimbu, jamun, kokum and litchi. The fruit you grew up with, with fizz.</p>
        </div>
        <button className="tile dark reveal" onClick={() => setStep((step + 1) % STEPS.length)}>
          <b>{num}</b><h3>{title}</h3><p>{text}</p>
          <span className="dots">{STEPS.map((_, k) => <i key={k} className={k === step ? 'on' : ''} />)}</span>
        </button>
        <a className="tile red reveal" href="#flavours"><span>MEET THE<br />FLAVOURS ↗</span></a>
      </div>
      <div className="stats">
        {[['5', 'flavours'], ['2', 'pack types'], ['300 ml', 'every pack'], ['6', 'to a crate']].map(([a, b]) => <div key={b} className="reveal"><b>{a}</b><span>{b}</span></div>)}
      </div>
    </section>
  );
}

export function Origin() {
  return <section className="origin"><Sky /><div className="reveal"><span className="chip">Origin</span><h2>FROM THE<br />SAHYADRIS</h2><p>A brand story that starts where the monsoon does. Swap this paragraph for your real sourcing story.</p></div></section>;
}

export function Reviews() {
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState('');
  useEffect(() => { api('/reviews').then(setList).catch(() => {}); }, []);
  async function send(e) {
    e.preventDefault(); const form = e.currentTarget;
    const b = Object.fromEntries(new FormData(form)); b.rating = Number(b.rating);
    try { await api('/reviews', { method: 'POST', body: b }); form.reset(); setMsg('Thanks! It shows up once we approve it.'); } catch (x) { setMsg(x.message); }
  }
  return (
    <section className="section reviews" id="reviews">
      <h2 className="big reveal">SIP &amp; <em>TELL</em></h2>
      <div className="review-wrap">
        <div className="review-list">
          {list.length === 0 && <div className="quote empty"><Mascot id="litchi" size={150} /><p>No reviews yet. Yours could be the first.</p></div>}
          {list.map((r, k) => <blockquote key={k} className="quote"><span aria-label={`${r.rating} of 5`}>{'★'.repeat(r.rating)}</span><p>{r.body}</p><footer>{r.name} · {FLAVOURS.find((f) => f.id === r.flavour)?.name}</footer></blockquote>)}
        </div>
        <form onSubmit={send} className="panel">
          <input name="name" placeholder="Your name" aria-label="Your name" required minLength={2} maxLength={40} />
          <select name="flavour" aria-label="Flavour">{FLAVOURS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
          <select name="rating" aria-label="Rating">{[5, 4, 3, 2, 1].map((r) => <option key={r} value={r}>{'★'.repeat(r)}</option>)}</select>
          <textarea name="body" placeholder="How was it?" aria-label="Your review" required minLength={10} maxLength={280} rows={3} />
          <button className="btn">Post review</button>
          <p role="status">{msg}</p>
        </form>
      </div>
    </section>
  );
}

const FAQ = [
  ['Which flavours are there?', 'Mango Mirchi, Nimbu Pudina, Jamun Jolt, Kokum Cola and Litchi Rose, each in a can or a glass bottle.'],
  ['How much is delivery?', 'A flat ₹60, free once your order reaches ₹599 after discounts.'],
  ['How do I pay?', 'Cash or UPI on delivery.'],
  ['How does the six-pack work?', 'Pick any six cans, repeats allowed, and 15% comes off that pack.'],
  ['How do I track my order?', 'Open Track order and enter your order ID with the phone number you used.'],
];
export function Faq() {
  return <section className="section faq" id="faq"><h2 className="big reveal">ASK <em>AWAY</em></h2>{FAQ.map(([q, a], k) => <details key={q} name="faq" className="reveal"><summary><small>0{k + 1}</small>{q}<span>+</span></summary><p>{a}</p></details>)}</section>;
}
