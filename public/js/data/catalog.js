// Real-money catalogue. The server imports this same file and is the only side whose prices count.
// amount is in cents of CURRENCY.
export const CURRENCY = 'usd';
export const CATALOG = [
  { sku: 'c_small', type: 'cinders', name: 'Tin of cinders', cinders: 1500, amount: 199 },
  { sku: 'c_medium', type: 'cinders', name: 'Bucket of cinders', cinders: 4500, amount: 499 },
  { sku: 'c_large', type: 'cinders', name: 'Barrow of cinders', cinders: 10500, amount: 999 },
  { sku: 'c_huge', type: 'cinders', name: 'Furnace of cinders', cinders: 24000, amount: 1999 },
  { sku: 'w_ruler', type: 'weapon', name: 'Gilded Rule', weapons: ['ruler'], amount: 299 },
  { sku: 'w_cranes', type: 'weapon', name: 'Paper Cranes', weapons: ['cranes'], amount: 299 },
  { sku: 'w_comet', type: 'weapon', name: 'Comet Leash', weapons: ['comet'], amount: 399 },
  { sku: 'w_thunderhead', type: 'weapon', name: 'Thunderhead', weapons: ['thunderhead'], amount: 399 },
  { sku: 'w_aurora', type: 'weapon', name: 'Aurora Harp', weapons: ['aurora'], amount: 499 },
  { sku: 'b_collector', type: 'bundle', name: 'Collector\'s case', weapons: ['ruler', 'cranes', 'comet', 'thunderhead', 'aurora'], amount: 1299 },
];
export const SKU = Object.fromEntries(CATALOG.map(c => [c.sku, c]));
export const price = c => new Intl.NumberFormat('en-US', { style: 'currency', currency: CURRENCY.toUpperCase() }).format(c.amount / 100);
