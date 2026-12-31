// All packaging art is drawn here in code: original mascots, one per fruit.
const INK = '#2b1145';
export const fontsReady = Promise.all([document.fonts.load("100px 'Bagel Fat One'"), document.fonts.load("700 40px 'Figtree Variable'")]);

function blob(g, fill, path, lw = 12) {
  g.beginPath(); path(); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke();
}
function face(g, mood) {
  g.fillStyle = INK; g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 11;
  if (mood === 'cool') {
    g.beginPath(); g.roundRect(-78, -34, 68, 44, 18); g.roundRect(10, -34, 68, 44, 18); g.fill(); g.fillRect(-20, -26, 40, 10);
  } else for (const x of [-42, 42]) {
    g.beginPath(); g.ellipse(x, -18, 17, 24, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 6, -28, 7, 0, 7); g.fill(); g.fillStyle = INK;
  }
  g.beginPath(); g.moveTo(-38, 32); g.quadraticCurveTo(0, 92, 38, 32); g.closePath(); g.fill();
  g.fillStyle = '#ff5d73'; g.beginPath(); g.ellipse(4, 55, 17, 9, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,80,110,.55)'; for (const x of [-82, 82]) { g.beginPath(); g.ellipse(x, 26, 20, 12, 0, 0, 7); g.fill(); }
}
function limbs(g) {
  g.strokeStyle = INK; g.lineWidth = 14; g.lineCap = 'round';
  for (const [a, b, c, d] of [[-120, 30, -185, -40], [120, 30, 188, 60], [-45, 125, -65, 190], [45, 125, 80, 185]]) {
    g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2 + 20, (b + d) / 2 + 20, c, d); g.stroke();
    blob(g, '#fff4e0', () => g.arc(c, d, 19, 0, 7), 8);
  }
}
export function mascot(g, id, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); limbs(g);
  const leaf = (lx, ly, r) => { g.save(); g.translate(lx, ly); g.rotate(r); blob(g, '#2fae55', () => { g.moveTo(0, 0); g.quadraticCurveTo(40, -45, 95, 0); g.quadraticCurveTo(40, 45, 0, 0); }, 8); g.restore(); };
  if (id === 'mango') {
    blob(g, '#ffd23f', () => { g.moveTo(10, -140); g.bezierCurveTo(130, -150, 165, 20, 100, 100); g.bezierCurveTo(30, 180, -140, 140, -135, 20); g.bezierCurveTo(-130, -80, -80, -135, 10, -140); });
    leaf(15, -140, -0.5);
  } else if (id === 'nimbu') {
    blob(g, '#e9f73c', () => { g.moveTo(-160, 0); g.bezierCurveTo(-110, -30, -110, -135, 0, -135); g.bezierCurveTo(110, -135, 110, -30, 160, 0); g.bezierCurveTo(110, 30, 110, 135, 0, 135); g.bezierCurveTo(-110, 135, -110, 30, -160, 0); });
    leaf(0, -135, -1.1); leaf(0, -135, -2.4);
  } else if (id === 'jamun') {
    blob(g, '#9b6bff', () => g.ellipse(0, 0, 115, 148, 0.18, 0, 7));
    leaf(20, -142, -0.9);
  } else if (id === 'kokum') {
    blob(g, '#ff4d6d', () => g.arc(0, 8, 135, 0, 7));
    for (let i = -2; i <= 2; i++) blob(g, '#2fae55', () => g.ellipse(i * 28, -126 + Math.abs(i) * 7, 17, 34, i * 0.45, 0, 7), 7);
  } else {
    blob(g, '#ff8fab', () => { for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI * 2, n = a + Math.PI / 22; if (!i) g.moveTo(135, 0); else g.quadraticCurveTo(Math.cos(a - Math.PI / 22) * 162, Math.sin(a - Math.PI / 22) * 162, Math.cos(a) * 135, Math.sin(a) * 135); void n; } });
    leaf(0, -138, -0.8);
  }
  face(g, id === 'kokum' ? 'cool' : 'happy');
  g.restore();
}
function sparkle(g, x, y, r, c) {
  g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r);
  for (const [dx, dy] of [[r, 0], [0, r], [-r, 0], [0, -r]]) g.quadraticCurveTo(x, y, x + dx, y + dy);
  g.fill();
}
const title = (g, t, x, y, size, fill, max) => {
  g.font = `${size}px 'Bagel Fat One'`; g.textAlign = 'center'; g.lineJoin = 'round';
  g.lineWidth = size * 0.12; g.strokeStyle = INK; g.strokeText(t, x, y, max); g.fillStyle = fill; g.fillText(t, x, y, max);
};

const CAN_META = {
  mango: { num: '01', hero: 'Mango', sub: '& Chilli Kick', notes: 'ALPHONSO MANGO  ·  GREEN CHILLI', bg: ['#3b1603', '#7a3306', '#b04d0a', '#2b1002'], glow: 'rgba(255,190,75,0.26)', ink: '#fff4e0' },
  nimbu: { num: '02', hero: 'Nimbu', sub: '& Black Salt', notes: 'SHARP LIME  ·  MINT  ·  KALA NAMAK', bg: ['#082411', '#144d23', '#227031', '#061a0c'], glow: 'rgba(181,227,27,0.22)', ink: '#f1f8e6' },
  jamun: { num: '03', hero: 'Jamun', sub: '& Sea Salt', notes: 'BLACK PLUM  ·  SEA SALT', bg: ['#0d0924', '#1d174d', '#2b226b', '#0a071c'], glow: 'rgba(140,120,255,0.22)', ink: '#f2eff7' },
  kokum: { num: '04', hero: 'Kokum', sub: '& Warm Spice', notes: 'KONKAN KOKUM  ·  CINNAMON  ·  CLOVE', bg: ['#2c0510', '#630d24', '#8a1333', '#21030b'], glow: 'rgba(255,95,130,0.22)', ink: '#faf0f3' },
  litchi: { num: '05', hero: 'Litchi', sub: '& Rose Petal', notes: 'MUZAFFARPUR LITCHI  ·  ROSE', bg: ['#33081c', '#6e1640', '#962057', '#260515'], glow: 'rgba(255,135,185,0.24)', ink: '#fbf0f5' },
};

function trackedText(g, text, cx, y, spacing) {
  const chars = [...text];
  const widths = chars.map((ch) => g.measureText(ch).width);
  const total = widths.reduce((s, w) => s + w, 0) + spacing * Math.max(0, chars.length - 1);
  let x = cx - total / 2;
  g.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    g.fillText(chars[i], x, y);
    x += widths[i] + spacing;
  }
}

function hairline(g, cx, y, width, color) {
  const grad = g.createLinearGradient(cx - width / 2, y, cx + width / 2, y);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.15, color);
  grad.addColorStop(0.85, color);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.strokeStyle = grad;
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(cx - width / 2, y);
  g.lineTo(cx + width / 2, y);
  g.stroke();
}

/** Wrap-around craft beverage label, 2048x1024. The front of the pack is at the centre. */
export function labelCanvas(f) {
  const m = CAN_META[f.id] || CAN_META.jamun;
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024;
  const g = c.getContext('2d');

  // Rich deep metallic-ink base gradient (left & right edges match seamlessly)
  const bg = g.createLinearGradient(0, 0, 0, 1024);
  bg.addColorStop(0, m.bg[0]);
  bg.addColorStop(0.32, m.bg[1]);
  bg.addColorStop(0.55, m.bg[2]);
  bg.addColorStop(1, m.bg[3]);
  g.fillStyle = bg;
  g.fillRect(0, 0, 2048, 1024);

  // Soft studio center illumination on front face
  const glow = g.createRadialGradient(1024, 520, 40, 1024, 520, 460);
  glow.addColorStop(0, m.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow;
  g.fillRect(500, 0, 1048, 1024);

  // Subtle horizontal brushed-aluminum micro-grain under the ink
  for (let y = 0; y < 1024; y += 2) {
    const a = (Math.sin(y * 1.7) * 0.5 + 0.5) * 0.028;
    g.fillStyle = y % 4 === 0 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a * 1.2})`;
    g.fillRect(0, y, 2048, 1);
  }

  // Delicate concentric ripple arcs behind front flavour typography
  g.save();
  const arcFade = g.createRadialGradient(1024, 610, 60, 1024, 610, 420);
  arcFade.addColorStop(0, 'rgba(255,255,255,0.14)');
  arcFade.addColorStop(0.65, 'rgba(255,255,255,0.08)');
  arcFade.addColorStop(1, 'rgba(255,255,255,0)');
  g.strokeStyle = arcFade;
  g.lineWidth = 1.8;
  for (let r = 110; r <= 440; r += 34) {
    g.beginPath();
    g.arc(1024, 610, r, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();

  // Top & bottom subtle contact shading where label meets raw brushed aluminum
  const topShade = g.createLinearGradient(0, 0, 0, 42);
  topShade.addColorStop(0, 'rgba(0,0,0,0.42)');
  topShade.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = topShade; g.fillRect(0, 0, 2048, 42);
  const botShade = g.createLinearGradient(0, 982, 0, 1024);
  botShade.addColorStop(0, 'rgba(0,0,0,0)');
  botShade.addColorStop(1, 'rgba(0,0,0,0.48)');
  g.fillStyle = botShade; g.fillRect(0, 982, 2048, 42);

  // Silver-ivory foil ink gradient for primary typography
  const foil = g.createLinearGradient(0, 180, 0, 720);
  foil.addColorStop(0, '#ffffff');
  foil.addColorStop(0.45, m.ink);
  foil.addColorStop(1, '#d8d2e0');

  // --- FRONT PANEL (centered at x = 1024) ---
  g.fillStyle = 'rgba(245,241,234,0.82)';
  g.font = "600 22px 'Figtree Variable', system-ui, sans-serif";
  trackedText(g, `EST. 2026  ·  N° ${m.num}`, 1024, 146, 6.5);

  hairline(g, 1024, 174, 390, 'rgba(245,241,234,0.42)');

  // Brand wordmark
  g.save();
  g.translate(1024, 258);
  g.scale(0.93, 1);
  g.fillStyle = foil;
  g.font = "600 78px Georgia, 'Times New Roman', serif";
  g.shadowColor = 'rgba(0,0,0,0.35)';
  g.shadowBlur = 10;
  g.shadowOffsetY = 3;
  trackedText(g, 'PLOOF', 0, 0, 19);
  g.restore();

  hairline(g, 1024, 290, 390, 'rgba(245,241,234,0.42)');

  // Flavour Hero Serif
  g.save();
  g.translate(1024, 514);
  g.scale(0.92, 1);
  g.fillStyle = foil;
  g.font = "400 152px Georgia, 'Times New Roman', serif";
  g.textAlign = 'center';
  g.shadowColor = 'rgba(0,0,0,0.42)';
  g.shadowBlur = 16;
  g.shadowOffsetY = 5;
  g.fillText(m.hero, 0, 0, 560);
  g.restore();

  // Italic Flavour Pair
  g.save();
  g.translate(1024, 602);
  g.scale(0.93, 1);
  g.fillStyle = 'rgba(245,241,234,0.92)';
  g.font = "italic 52px Georgia, 'Times New Roman', serif";
  g.textAlign = 'center';
  g.shadowColor = 'rgba(0,0,0,0.35)';
  g.shadowBlur = 10;
  g.fillText(m.sub, 0, 0, 520);
  g.restore();

  // Botanical notes line
  g.fillStyle = 'rgba(245,241,234,0.88)';
  g.font = "600 20px 'Figtree Variable', system-ui, sans-serif";
  trackedText(g, m.notes, 1024, 728, 5.2);

  // Bottom descriptor
  g.fillStyle = 'rgba(245,241,234,0.78)';
  g.font = "600 19px 'Figtree Variable', system-ui, sans-serif";
  trackedText(g, 'SPARKLING FRUIT DRINK   ·   300 ML', 1024, 896, 4.5);

  // --- BACK-LEFT PANEL (x = 180..540, keeps x = 0..40 clean for bottle wrap) ---
  g.save();
  g.fillStyle = 'rgba(245,241,234,0.78)';
  g.font = "600 18px 'Figtree Variable', system-ui, sans-serif";
  trackedText(g, 'TASTING NOTES', 350, 210, 5);
  hairline(g, 350, 232, 280, 'rgba(245,241,234,0.32)');

  g.fillStyle = 'rgba(245,241,234,0.9)';
  g.font = "italic 34px Georgia, 'Times New Roman', serif";
  g.textAlign = 'center';
  g.fillText(f.name, 350, 290);

  g.fillStyle = 'rgba(245,241,234,0.74)';
  g.font = "500 24px 'Figtree Variable', system-ui, sans-serif";
  let line = '', y = 356;
  for (const w of f.blurb.split(' ')) {
    if (g.measureText(line + w).width > 300) { g.fillText(line.trim(), 350, y); y += 38; line = ''; }
    line += w + ' ';
  }
  if (line.trim()) g.fillText(line.trim(), 350, y);

  hairline(g, 350, 635, 280, 'rgba(245,241,234,0.28)');
  g.fillStyle = 'rgba(245,241,234,0.68)';
  g.font = "600 17px 'Figtree Variable', system-ui, sans-serif";
  trackedText(g, 'SERVE ICE COLD  ·  3°C', 350, 680, 4);
  trackedText(g, 'REAL FRUIT EXTRACT  ·  300 ML', 350, 718, 3.2);
  g.restore();

  // --- BACK-RIGHT PANEL (x = 1520..1880, keeps x = 2008..2048 clean) ---
  g.save();
  g.fillStyle = 'rgba(245,241,234,0.74)';
  g.font = "600 18px 'Figtree Variable', system-ui, sans-serif";
  trackedText(g, `CRAFTED IN INDIA  ·  N° ${m.num}`, 1700, 210, 4.5);
  hairline(g, 1700, 232, 280, 'rgba(245,241,234,0.32)');

  // Nutrition / batch details
  g.textAlign = 'left';
  g.font = "500 21px 'Figtree Variable', system-ui, sans-serif";
  const rows = [
    ['ENERGY', '38 KCAL / 100 ML'],
    ['FRUIT PULP', 'REAL COLD-PRESSED'],
    ['CARBONATION', 'HIGH FIZZ'],
    ['PACKAGING', '100% RECYCLABLE AL'],
  ];
  let ry = 300;
  for (const [k, v] of rows) {
    g.fillStyle = 'rgba(245,241,234,0.52)';
    g.fillText(k, 1555, ry);
    g.fillStyle = 'rgba(245,241,234,0.88)';
    g.textAlign = 'right';
    g.fillText(v, 1845, ry);
    g.textAlign = 'left';
    hairline(g, 1700, ry + 18, 290, 'rgba(245,241,234,0.16)');
    ry += 56;
  }

  // Crisp metallic barcode
  g.fillStyle = 'rgba(245,241,234,0.82)';
  for (let bx = 1570, i = 0; bx < 1830; i++) {
    const bw = 2.5 + ((i * 7) % 4) * 2;
    g.fillRect(bx, 660, bw, 84);
    bx += bw + 4.5;
  }
  g.font = "600 16px 'Figtree Variable', system-ui, sans-serif";
  trackedText(g, `8 906024 2026${m.num}`, 1700, 772, 4);
  g.restore();

  return c;
}
