// Menu, dishes and restaurant details (content from the prototype).
export const TAGLBL = { window: 'window', quiet: 'quiet corner', patio: 'patio', accessible: 'accessible', booth: 'booth' };
export const PREFS = ['window', 'quiet', 'patio', 'accessible', 'booth'];
export const OCCS = ['Birthday', 'Date night', 'Business', 'Family', 'Just dining'];
export const LV = { quiet: 'Quiet', moderate: 'Moderate', busy: 'Busy', full: 'Full' };
export const RINFO = { name: 'Terracotta Table', addr: '123 Sample Street, Ottawa, ON', phone: '613-555-0123', email: 'hello@terracotta-table.example' };
export const PHOTOS = { starter: '/img/starter.webp', grill: '/img/grill.webp', seafood: '/img/seafood.webp', roast: '/img/roast.webp' };
export const SPOTS = { 'Window': [[135, 182]], 'Main hall': [[470, 172], [600, 175]], 'Patio': [[80, 398], [200, 392], [330, 395], [580, 330], [580, 395]] };
export const DIETKEY = { V: 'Vegetarian', VG: 'Vegan', GF: 'Gluten-free', N: 'Contains nuts' };

export const DISHES = [
  { cat: 'Starters', ac: '#ff6b57', al: '#d23a26', name: 'Charred octopus ', em: 'with romesco', desc: 'Tender octopus charred over embers, smoky red pepper romesco, crisp crushed potatoes and sorrel.', price: 18, glow: '#8f3d2e', note: 'Chef’s pick', photo: 'starter',
    tag: 'Chef’s pick', story: 'The octopus is slow-cooked until tender, then charred over embers for a smoky edge. It sits on a romesco of roasted red peppers, with potatoes crushed and fried until the skins crackle.', pair: 'Albariño, crisp and saline',
    items: [['Charred octopus', 'Romesco, crushed potatoes, sorrel', 18, 1], ['Burrata & fire-roasted tomato', 'Basil oil, charred sourdough', 16], ['Wild mushroom arancini', 'Truffle mayo, pecorino', 13], ['Beef carpaccio', 'Capers, rocket, aged parmesan', 17]],
    steps: [['Braised', 'Octopus is simmered slowly until just tender.'], ['Charred', 'Finished over embers for colour and smoke.'], ['Plated', 'On warm romesco with crisp potatoes and sorrel.']] },
  { cat: 'Grill', ac: '#ff9a3c', al: '#b45309', name: 'Herb-grilled ', em: 'pork chop', desc: 'Thick-cut chop grilled over oak, with charred lemon, blistered cherry tomatoes and peppery rocket.', price: 28, glow: '#8a5a30', note: 'From the open fire', photo: 'grill',
    tag: 'From the open fire', story: 'A thick-cut chop, marinated overnight with garlic and herbs, grilled over oak and rested before it reaches you. Charred lemon and cherry tomatoes cut through the richness, and rocket adds pepper.', pair: 'Nebbiolo, structured and dry',
    items: [['Herb-grilled pork chop', 'Charred lemon, rocket, cherry tomatoes', 28, 1], ['Rosemary lamb chops', 'Roasted lemon, smoked garlic jus', 34], ['Dry-aged ribeye', 'Bone marrow butter, watercress', 46], ['Whole sea bream', 'Salsa verde, charred fennel', 32]],
    steps: [['Marinated', 'Garlic, thyme and olive oil, overnight.'], ['Grilled', 'Seared hard over oak, then moved to the cooler side.'], ['Rested', 'Ten minutes off the heat so the juices stay in.']] },
  { cat: 'Seafood', ac: '#2ec4b6', al: '#0b7a70', name: 'Garlic prawns ', em: 'with peanut crunch', desc: 'Prawns in a chilli-garlic glaze, crushed peanuts, spring onion, crisp greens and fresh lime.', price: 26, glow: '#98772c', note: 'Guest favourite', photo: 'seafood',
    tag: 'Guest favourite', story: 'Prawns are seared hot and fast, then tossed in a sweet-heat chilli and garlic glaze. Crushed peanuts and spring onion add crunch, and lime and crisp greens keep it fresh.', pair: 'Riesling, off-dry and bright',
    items: [['Garlic prawns', 'Peanut crunch, lime, crisp greens', 26, 1], ['Seared scallops', 'Cauliflower purée, brown butter', 24], ['Mussels in white wine', 'Garlic, parsley, grilled bread', 21], ['Fish & fennel stew', 'Saffron broth, rouille', 29]],
    steps: [['Sourced', 'Prawns arrive twice a week, shell-on.'], ['Seared', 'Very hot pan, ninety seconds a side.'], ['Glazed', 'Chilli-garlic glaze goes on at the last moment.']] },
  { cat: 'Roasts', ac: '#8bd450', al: '#3f7d14', name: 'Thyme-roasted ', em: 'chicken', desc: 'Free-range chicken roasted until the skin crackles, with honey carrots, golden potatoes, broccoli and peas.', price: 25, glow: '#9a5a2a', note: 'Sunday-style supper', photo: 'roast',
    tag: 'Sunday-style supper', story: 'Free-range chicken, brined, then roasted until the skin crackles and the meat stays juicy. It comes with honey-roasted carrots, golden potatoes, charred broccoli and sweet peas.', pair: 'Chardonnay, lightly oaked',
    items: [['Thyme-roasted chicken', 'Honey carrots, potatoes, broccoli, peas', 25, 1], ['Smoked chicken thigh', 'Harissa yoghurt, flatbread', 24], ['Slow-roast lamb shoulder', 'White beans, salsa verde', 32], ['Mushroom & thyme pie', 'Buttered greens', 22]],
    steps: [['Brined', 'Overnight in salt, thyme and lemon.'], ['Roasted', 'High heat to crisp the skin, then lower to finish.'], ['Rested', 'Carved at the table so nothing is lost.']] },
];
export const N = DISHES.length;

export const MENU = [
  { cat: 'Appetizers', items: [['Charred octopus', 'Romesco, crushed potatoes, sorrel', 18, 1, 'GF'], ['Burrata & fire-roasted tomato', 'Basil oil, charred sourdough', 16, 0, 'V'], ['Wild mushroom arancini', 'Truffle mayo, pecorino', 13, 0, 'V'], ['Beef carpaccio', 'Capers, rocket, aged parmesan', 17, 0, 'GF']] },
  { cat: 'Main Courses', items: [['Herb-grilled pork chop', 'Charred lemon, rocket, cherry tomatoes', 28, 1, 'GF'], ['Garlic prawns', 'Chilli-garlic glaze, peanut crunch, lime, crisp greens', 26, 1, 'N'], ['Thyme-roasted chicken', 'Honey carrots, golden potatoes, broccoli, peas', 25, 1, 'GF'], ['Dry-aged ribeye', 'Bone marrow butter, watercress', 46, 0, 'GF'], ['Whole sea bream', 'Salsa verde, charred fennel', 32, 0, 'GF'], ['Mushroom & thyme pie', 'Buttered greens', 22, 0, 'V']] },
  { cat: 'Desserts', items: [['Burnt honey cheesecake', 'Roasted figs, thyme crumb', 11, 1, 'V'], ['Dark chocolate pot', 'Sea salt, olive oil, grilled sourdough', 10, 0, 'V'], ['Lemon posset', 'Shortbread, candied zest', 9, 0, 'V'], ['Seasonal sorbet', 'Three scoops, always dairy-free', 8, 0, 'VG']] },
  { cat: 'Drinks', items: [['House red or white', 'Glass of the evening selection', 12, 0, ''], ['Charred orange negroni', 'Gin, bitter aperitivo, vermouth', 15, 1, ''], ['Sparkling elderflower', 'Fresh mint, lime, soda', 7, 0, 'VG'], ['Single-origin espresso', 'Locally roasted', 4, 0, 'VG']] },
];
