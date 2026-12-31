// Brand + catalogue. Edit this file to rename the brand, change prices or add flavours.
export const BRAND = { name: 'PLOOF', tagline: 'Desi fruit. Loud bubbles.', currency: '₹' };

export const FLAVOURS = [
  { id: 'mango', word: 'MANGO', name: 'Mango Mirchi', sub: 'Alphonso mango + a chilli kick', blurb: 'Ripe Alphonso up front, a slow green-chilli tingle at the end.', body: '#ff9f1c', bg: '#ffd166', ink: '#2b1145', accent: '#e63b2e' },
  { id: 'nimbu', word: 'NIMBU', name: 'Nimbu Pudina', sub: 'Lime, mint + black salt', blurb: 'The roadside nimbu soda, grown up. Sharp lime, cool mint, a pinch of kala namak.', body: '#b5e31b', bg: '#d9f56a', ink: '#14321f', accent: '#0f8a4b' },
  { id: 'jamun', word: 'JAMUN', name: 'Jamun Jolt', sub: 'Black plum + sea salt', blurb: 'Deep, tart jamun that stains your tongue purple, the way it should.', body: '#6a2bd9', bg: '#2b1145', ink: '#fff4e0', accent: '#c9a6ff' },
  { id: 'kokum', word: 'KOKUM', name: 'Kokum Cola', sub: 'Konkan kokum + warm spice', blurb: 'A dark cola built on kokum, cinnamon and clove. Coastal and moody.', body: '#c3173f', bg: '#7d0f2b', ink: '#fff4e0', accent: '#ffb3c1' },
  { id: 'litchi', word: 'LITCHI', name: 'Litchi Rose', sub: 'Litchi + rose petal', blurb: 'Soft, floral and light. Muzaffarpur summer in a can.', body: '#ff6fa5', bg: '#ffd9e6', ink: '#4a0d2a', accent: '#d6246e' },
];

const CAN = { mango: 99, nimbu: 89, jamun: 119, kokum: 119, litchi: 109 };
export const PRODUCTS = FLAVOURS.flatMap((f) => [
  { slug: `${f.id}-can`, flavour: f.id, format: 'can', name: f.name, ml: 300, price: CAN[f.id], stock: 200 },
  { slug: `${f.id}-glass`, flavour: f.id, format: 'glass', name: `${f.name} Glass`, ml: 300, price: CAN[f.id] + 40, stock: 80 },
]);

export const PACK = { size: 6, discount: 0.15 };
export const SHIPPING = { fee: 60, freeOver: 599 };

/** Single source of truth for money. The server recomputes with this; the client only previews. */
export function quote(lines, priceOf) {
  let subtotal = 0, discount = 0;
  for (const l of lines) {
    if (l.type === 'pack') {
      const sum = l.items.reduce((s, slug) => s + priceOf(slug), 0) * l.qty;
      subtotal += sum; discount += Math.round(sum * PACK.discount);
    } else subtotal += priceOf(l.slug) * l.qty;
  }
  const shipping = subtotal === 0 || subtotal - discount >= SHIPPING.freeOver ? 0 : SHIPPING.fee;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}
