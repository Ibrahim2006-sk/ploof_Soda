import { createClient } from '@libsql/client';
import { mkdirSync } from 'node:fs';
import { PRODUCTS } from '../shared.js';

const url = process.env.DATABASE_URL || 'file:data/ploof.db';
if (url.startsWith('file:')) mkdirSync('data', { recursive: true });
export const db = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });

async function init() {
  await db.batch([
    `CREATE TABLE IF NOT EXISTS products (slug TEXT PRIMARY KEY, flavour TEXT, format TEXT, name TEXT, ml INT, price INT, stock INT CHECK (stock >= 0))`,
    `CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, name TEXT, phone TEXT, address TEXT, city TEXT, pincode TEXT, lines TEXT, subtotal INT, discount INT, shipping INT, total INT, status TEXT DEFAULT 'placed', created TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS reviews (id INTEGER PRIMARY KEY, name TEXT, flavour TEXT, rating INT, body TEXT, approved INT DEFAULT 0, created TEXT DEFAULT (datetime('now')))`,
    `CREATE TABLE IF NOT EXISTS subscribers (email TEXT PRIMARY KEY, created TEXT DEFAULT (datetime('now')))`,
  ], 'write');
  // Seed new products only, so admin edits to stock and price survive restarts.
  await db.batch(PRODUCTS.map((p) => ({
    sql: 'INSERT OR IGNORE INTO products VALUES (?,?,?,?,?,?,?)',
    args: [p.slug, p.flavour, p.format, p.name, p.ml, p.price, p.stock],
  })), 'write');
}
export const ready = init();
