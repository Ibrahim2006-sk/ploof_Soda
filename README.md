# PLOOF
Full-stack sparkling-drinks store: React + Three.js + GSAP front end, Express + libSQL (SQLite) back end.

## Run it
    npm install
    ADMIN_PASSWORD=choose-something npm run dev     # http://localhost:5173

Windows PowerShell: `$env:ADMIN_PASSWORD="choose-something"; npm run dev`
Without ADMIN_PASSWORD, dev mode prints a random one in the terminal. Admin is at /admin.

## Production (any Node 20+ host with a disk)
    npm run build && ADMIN_PASSWORD=... npm start   # http://localhost:3001

## Deploy on Vercel
Vercel has no persistent disk, so create a free Turso database and set:
`DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `ADMIN_PASSWORD`, `NODE_ENV=production`. Then import the repo.
(The Vercel/Turso path has not been deployed or tested yet.)

## Make it yours
- `shared.js`: brand name, flavours, prices, pack discount, delivery fee. Rename "PLOOF" in `index.html`, `src/components/Chrome.jsx`, `src/three/label.js` and page copy too.
- `src/three/label.js`: can art and mascots, all drawn in code.

## Before selling for real
- Replace placeholder story and product claims; check the name is free to trademark.
- Add an online payment gateway if wanted (orders are currently cash/UPI on delivery).
- Add ingredients, FSSAI licence details, privacy, terms and refund pages.
- Rate limiting is in-memory, so per server instance.
