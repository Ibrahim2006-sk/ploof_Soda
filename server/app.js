import express from 'express';
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
import { db, ready } from './db.js';
import { FLAVOURS, PACK, quote } from '../shared.js';

export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '20kb' }));
app.use('/api', (req, res, next) => ready.then(() => next(), next));

const ADMIN = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : randomBytes(6).toString('hex'));
if (!process.env.ADMIN_PASSWORD) console.log(ADMIN ? `[dev] admin password: ${ADMIN}` : 'ADMIN_PASSWORD not set: admin is disabled');
const hash = (s) => createHash('sha256').update(String(s)).digest();
const admin = (req, res, next) =>
  ADMIN && timingSafeEqual(hash(req.get('x-admin-key') || ''), hash(ADMIN)) ? next() : res.status(401).json({ error: 'Wrong password' });

// Small in-memory limiter (per server instance).
const hits = new Map();
const limit = (max, ms = 60_000) => (req, res, next) => {
  const k = `${req.ip}:${req.route.path}`, now = Date.now();
  const list = (hits.get(k) || []).filter((t) => now - t < ms);
  if (list.length >= max) return res.status(429).json({ error: 'Too many tries. Wait a minute.' });
  hits.set(k, [...list, now]); next();
};

const bad = (msg) => Object.assign(new Error(msg), { status: 400 });
const str = (v, field, min, max) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s.length < min || s.length > max) throw bad(`Check the ${field} field`);
  return s;
};
const h = (fn) => (req, res, next) => fn(req, res).catch(next);

app.get('/api/products', h(async (req, res) => res.json((await db.execute('SELECT * FROM products')).rows)));

app.post('/api/orders', limit(8), h(async (req, res) => {
  const b = req.body || {};
  const c = {
    name: str(b.name, 'name', 2, 60), phone: str(b.phone, 'phone', 10, 10),
    address: str(b.address, 'address', 8, 200), city: str(b.city, 'city', 2, 40), pincode: str(b.pincode, 'pincode', 6, 6),
  };
  if (!/^[6-9]\d{9}$/.test(c.phone)) throw bad('Enter a 10-digit Indian mobile number');
  if (!/^\d{6}$/.test(c.pincode)) throw bad('Pincode must be 6 digits');
  if (!Array.isArray(b.lines) || !b.lines.length || b.lines.length > 30) throw bad('Your cart is empty');

  const catalogue = new Map((await db.execute('SELECT * FROM products')).rows.map((p) => [p.slug, p]));
  const need = new Map();
  const add = (slug, n) => { if (!catalogue.has(slug)) throw bad('Unknown product'); need.set(slug, (need.get(slug) || 0) + n); };
  const lines = b.lines.map((l) => {
    const qty = Number(l?.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 24) throw bad('Quantity must be 1 to 24');
    if (l.type === 'pack') {
      if (!Array.isArray(l.items) || l.items.length !== PACK.size) throw bad(`A pack needs ${PACK.size} drinks`);
      l.items.forEach((s) => add(s, qty));
      return { type: 'pack', items: l.items, qty };
    }
    add(l.slug, qty);
    return { type: 'item', slug: l.slug, qty };
  });
  const q = quote(lines, (s) => Number(catalogue.get(s).price));
  const id = 'PL-' + randomBytes(5).toString('hex').toUpperCase();
  try {
    // One atomic batch: the CHECK (stock >= 0) constraint rolls everything back if anything oversells.
    await db.batch([
      ...[...need].map(([slug, n]) => ({ sql: 'UPDATE products SET stock = stock - ? WHERE slug = ?', args: [n, slug] })),
      { sql: 'INSERT INTO orders (id,name,phone,address,city,pincode,lines,subtotal,discount,shipping,total) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
        args: [id, c.name, c.phone, c.address, c.city, c.pincode, JSON.stringify(lines), q.subtotal, q.discount, q.shipping, q.total] },
    ], 'write');
  } catch (e) {
    if (/CHECK/i.test(e.message)) throw bad('Sorry, one of those just sold out. Lower the quantity.');
    throw e;
  }
  res.status(201).json({ id, ...q });
}));

// Tracking needs both the order id and the phone number, and returns no address.
app.post('/api/orders/track', limit(15), h(async (req, res) => {
  const r = await db.execute({ sql: 'SELECT id,status,total,created,lines FROM orders WHERE id=? AND phone=?', args: [str(req.body?.id, 'order ID', 4, 20).toUpperCase(), str(req.body?.phone, 'phone', 10, 10)] });
  if (!r.rows.length) return res.status(404).json({ error: 'No order matches that ID and phone' });
  res.json({ ...r.rows[0], lines: JSON.parse(r.rows[0].lines) });
}));

app.get('/api/reviews', h(async (req, res) => res.json((await db.execute('SELECT name,flavour,rating,body FROM reviews WHERE approved=1 ORDER BY id DESC LIMIT 12')).rows)));
app.post('/api/reviews', limit(3), h(async (req, res) => {
  const b = req.body || {}, rating = Number(b.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw bad('Pick a rating');
  if (!FLAVOURS.some((f) => f.id === b.flavour)) throw bad('Pick a flavour');
  await db.execute({ sql: 'INSERT INTO reviews (name,flavour,rating,body) VALUES (?,?,?,?)', args: [str(b.name, 'name', 2, 40), b.flavour, rating, str(b.body, 'review', 10, 280)] });
  res.status(201).json({ ok: true });
}));

app.post('/api/subscribe', limit(5), h(async (req, res) => {
  const email = str(req.body?.email, 'email', 5, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw bad('That email looks off');
  await db.execute({ sql: 'INSERT OR IGNORE INTO subscribers (email) VALUES (?)', args: [email] });
  res.json({ ok: true });
}));

app.get('/api/admin/summary', limit(30), admin, h(async (req, res) => {
  const [orders, products, reviews, subs, rev] = await Promise.all([
    'SELECT * FROM orders ORDER BY created DESC LIMIT 100', 'SELECT * FROM products ORDER BY stock',
    'SELECT * FROM reviews ORDER BY approved, id DESC LIMIT 100', 'SELECT email FROM subscribers ORDER BY created DESC',
    "SELECT COUNT(*) n, COALESCE(SUM(total),0) t FROM orders WHERE status != 'cancelled'",
  ].map((q) => db.execute(q)));
  res.json({ orders: orders.rows.map((o) => ({ ...o, lines: JSON.parse(o.lines) })), products: products.rows, reviews: reviews.rows, subscribers: subs.rows.map((s) => s.email), count: rev.rows[0].n, revenue: rev.rows[0].t });
}));

const STATUSES = ['placed', 'packed', 'shipped', 'delivered', 'cancelled'];
app.patch('/api/admin/orders/:id', limit(60), admin, h(async (req, res) => {
  const { status } = req.body || {};
  if (!STATUSES.includes(status)) throw bad('Bad status');
  const o = (await db.execute({ sql: 'SELECT status,lines FROM orders WHERE id=?', args: [req.params.id] })).rows[0];
  if (!o) return res.status(404).json({ error: 'Not found' });
  if (o.status === 'cancelled') throw bad('Cancelled orders are final');
  const restock = status === 'cancelled'
    ? JSON.parse(o.lines).flatMap((l) => (l.type === 'pack' ? l.items : [l.slug]).map((slug) => ({ sql: "UPDATE products SET stock=stock+? WHERE slug=? AND (SELECT status FROM orders WHERE id=?)!='cancelled'", args: [l.qty, slug, req.params.id] })))
    : [];
  await db.batch([...restock, { sql: 'UPDATE orders SET status=? WHERE id=?', args: [status, req.params.id] }], 'write');
  res.json({ ok: true });
}));
app.patch('/api/admin/products/:slug', limit(60), admin, h(async (req, res) => {
  const price = Number(req.body?.price), stock = Number(req.body?.stock);
  if (![price, stock].every((n) => Number.isInteger(n) && n >= 0 && n < 100000) || price < 1) throw bad('Bad price or stock');
  await db.execute({ sql: 'UPDATE products SET price=?, stock=? WHERE slug=?', args: [price, stock, req.params.slug] });
  res.json({ ok: true });
}));
app.patch('/api/admin/reviews/:id', limit(60), admin, h(async (req, res) => {
  await db.execute({ sql: 'UPDATE reviews SET approved=? WHERE id=?', args: [req.body?.approved ? 1 : 0, req.params.id] });
  res.json({ ok: true });
}));
app.delete('/api/admin/reviews/:id', limit(60), admin, h(async (req, res) => {
  await db.execute({ sql: 'DELETE FROM reviews WHERE id=?', args: [req.params.id] });
  res.json({ ok: true });
}));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something broke on our side' });
});
