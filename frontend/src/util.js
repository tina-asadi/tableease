export const pad = (n) => String(n).padStart(2, '0');
export const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => isoDate(new Date());
export const addDays = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return isoDate(d); };
export const prettyDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' });
export const shortDate = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' });
export const prettyTime = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };
export const LEVELS = { quiet: 'Quiet', moderate: 'Moderate', busy: 'Busy', full: 'Full' };
export const STATUS_LABEL = { PENDING: 'Pending', CONFIRMED: 'Confirmed', SEATED: 'Seated', COMPLETED: 'Completed', CANCELLED: 'Cancelled', NO_SHOW: 'No-show', HOLD: 'Hold' };
// Same transitions the server accepts (services.TRANSITIONS); the server stays the authority.
export const NEXT = {
  PENDING: [['CONFIRMED', 'Confirm'], ['CANCELLED', 'Cancel']],
  CONFIRMED: [['SEATED', 'Seat'], ['NO_SHOW', 'No-show'], ['CANCELLED', 'Cancel']],
  SEATED: [['COMPLETED', 'Complete']],
  HOLD: [['CONFIRMED', 'Confirm'], ['CANCELLED', 'Cancel']],
};
export const menu = [
  { cat: 'Starters', name: 'Charred octopus', desc: 'Romesco, sorrel, crushed potatoes.', price: '$19', tags: ['GF'], img: 'starter.webp' },
  { cat: 'Starters', name: 'Burrata and tomato', desc: 'Basil oil, grilled sourdough.', price: '$16', tags: ['V'] },
  { cat: 'Mains', name: 'Citrus shrimp', desc: 'Garlic crumb, rice noodles, lime.', price: '$29', tags: [], img: 'seafood.webp' },
  { cat: 'Mains', name: 'Roast chicken', desc: 'Thyme, root vegetables, peas.', price: '$27', tags: ['GF'], img: 'roast.webp' },
  { cat: 'Mains', name: 'Wild mushroom risotto', desc: 'Parmesan, chives.', price: '$24', tags: ['V', 'GF'] },
  { cat: 'Grill', name: 'Pepper steak', desc: 'Rocket, blistered tomato, lemon.', price: '$38', tags: ['GF'], img: 'grill.webp' },
  { cat: 'Dessert', name: 'Burnt honey tart', desc: 'Crème fraîche.', price: '$12', tags: ['V'] },
  { cat: 'Dessert', name: 'Dark chocolate pot', desc: 'Sea salt, olive oil.', price: '$12', tags: ['V', 'GF'] },
];
