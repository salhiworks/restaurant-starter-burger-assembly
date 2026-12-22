#!/usr/bin/env node
// Builds Assembly Burger Co.'s demo fixture from REAL engine output (contract C-16).
//
// It creates a throwaway database on the engine's LOCAL stack (Postgres
// template + PostgREST + Supabase Auth, all on this computer), configures the
// fictional restaurant through the engine's own owner API — exactly what an
// owner would do in the dashboard — and snapshots what the database returns:
// the admin menu, settings and configuration. It also records real quotes for
// varied carts (src/demo/parity.json) so the demo engine can be checked
// against the database (tests/demo-parity.test.mjs).
//
// Needs the engine's private workspace (the sibling restaurant-engine repo,
// with `npm run db:start` running):
//   RTE_WORKSPACE=../../../restaurant-engine npm run snapshot-fixture
// Local only; it never contacts a hosted service. Fictional business,
// reserved example domains, 555-01xx phone numbers.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const site = path.resolve(here, '..');
const workspace = path.resolve(process.env.RTE_WORKSPACE || path.join(site, '..', '..', '..', 'restaurant-engine'));
if (!fs.existsSync(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'))) {
  console.error(`The engine workspace was not found at ${workspace}. Set RTE_WORKSPACE.`);
  process.exit(1);
}
// An isolated database, state file and ports: never the engine's own preview.
const DB = 'rte_assembly_fixture';
process.env.RTE_HARNESS_DB = DB;
process.env.RTE_HARNESS_STATE = path.join(os.tmpdir(), 'rte-assembly-fixture.json');
process.env.RTE_HARNESS_GATEWAY_PORT = '54891';
process.env.RTE_HARNESS_POSTGREST_PORT = '54892';
process.env.RTE_HARNESS_AUTH_PORT = '54893';
const { prepareDatabase, startStack } = await import(path.join(workspace, 'testing', 'local-stack', 'gateway.mjs'));
const H = await import(path.join(workspace, 'apps', 'admin-harness', 'scripts', 'harness.mjs'));

const OWNER = { email: 'owner@assembly-burger.example', password: 'assembly-owner-local-only' };
const PHOTOS = JSON.parse(fs.readFileSync(path.join(site, 'src', 'demo', 'photos.json'), 'utf8'));

await prepareDatabase(DB, { fresh: true, auth: true });
const stack = await startStack({ database: DB, auth: true, siteUrl: 'http://127.0.0.1:5650', gatewayPort: 54891, postgrestPort: 54892, authPort: 54893 });
try {
  const service = H.serviceClient();
  const created = await service.auth.admin.createUser({ email: OWNER.email, password: OWNER.password, email_confirm: true });
  if (created.error) throw new Error(created.error.message);
  await H.superuser((db) => db.query("select restaurant.grant_role($1, 'owner')", [OWNER.email]));
  const owner = await H.signedIn(OWNER);
  const call = (fn, args) => H.call(owner, fn, args);

  // ---- The business -------------------------------------------------------
  await call('restaurant_admin_update_settings', {
    p_patch: {
      businessName: 'Assembly Burger Co.', phone: '+13125550176', email: 'hello@assembly-burger.example',
      addressLine1: '906 W. Kinzie Yard', locality: 'Chicago', region: 'IL', postcode: '60642', countryCode: 'US',
      currency: 'USD', locale: 'en-US', timeZone: 'America/Chicago',
      pickupEnabled: true, pickupPrepMinutes: 12, deliveryEnabled: true, deliveryPrepMinutes: 35,
      acceptanceMode: 'manual', acceptanceExpiryMinutes: 10, laterTodayEnabled: true, scheduledDaysAhead: 3, slotMinutes: 15,
      // A fictional combined rate for prepared food (the owner sets the real one).
      taxMode: 'exclusive', taxRatePpm: 117500, taxLabel: 'Sales tax', taxDeliveryFee: false,
    },
  });
  const P = (weekday, opens, closes) => ({ weekday, opens, closes });
  // Lunch to late: open every day, later on Friday and Saturday.
  await call('restaurant_admin_save_hours', {
    p_kind: 'opening',
    p_hours: [P(1, '11:00', '22:00'), P(2, '11:00', '22:00'), P(3, '11:00', '22:00'), P(4, '11:00', '22:00'), P(5, '11:00', '23:30'), P(6, '11:00', '23:30'), P(7, '11:30', '21:00')],
  });
  // Online ordering around the clock, so the DEMO takes orders whenever someone
  // tries it (a demo convenience: a real restaurant sets its own ordering hours).
  await call('restaurant_admin_save_hours', { p_kind: 'ordering', p_hours: [1, 2, 3, 4, 5, 6, 7].map((d) => P(d, '00:00', '00:00')) });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'West Loop', fee: 299, minimum: 1500, freeOver: 4000, active: true } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Ukrainian Village', fee: 349, minimum: 1800, active: true, postcodes: [{ postcode: '60622' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Logan Square', fee: 499, minimum: 2500, active: true, postcodes: [{ postcode: '60647' }] } });
  await call('restaurant_admin_save_zone', { p_zone: { name: 'Pilsen', fee: 549, minimum: 3000, active: false, postcodes: [{ postcode: '60608' }] } });
  await call('restaurant_admin_save_payment_methods', { p_methods: [{ code: 'cash', enabled: true, pickup: true, delivery: true }, { code: 'card_in_person', enabled: true, pickup: true, delivery: true }] });

  // ---- Option groups --------------------------------------------------------
  // What an option brings into a dish. Every dish that offers it says "may contain",
  // so a choice never adds an allergen the page did not mention.
  const BRINGS = {
    'American': ['milk'],
    'Assembly sauce': ['eggs', 'soybeans'],
    'Chicken tenders (3)': ['gluten', 'eggs', 'milk'],
    'Chocolate malt': ['gluten', 'eggs', 'milk'],
    'Crispy Chicken': ['gluten', 'eggs', 'soybeans', 'milk', 'sesame'],
    'Extra Assembly sauce': ['eggs', 'soybeans'],
    'Extra slice of cheese': ['milk'],
    'Fried egg': ['eggs'],
    'Garden Smash': ['gluten', 'soybeans'],
    'Green Chile': ['gluten', 'eggs', 'soybeans', 'milk', 'sesame'],
    'Honey mustard': ['eggs', 'mustard'],
    'Onion rings': ['gluten', 'eggs', 'milk'],
    'Pepper jack': ['milk'],
    'Potato bun': ['gluten', 'eggs', 'soybeans', 'milk'],
    'Salted caramel': ['eggs', 'milk'],
    'Shake, 12 oz': ['gluten', 'eggs', 'milk', 'nuts'],
    'Sharp cheddar': ['milk'],
    'Single cheeseburger': ['gluten', 'eggs', 'soybeans', 'milk'],
    'Single hamburger': ['gluten', 'eggs', 'soybeans', 'milk'],
    'Spicy ranch': ['eggs', 'milk'],
    'Strawberry': ['eggs', 'milk'],
    'Swiss': ['milk'],
    'The Assembly': ['gluten', 'eggs', 'soybeans', 'milk', 'sesame'],
    'The Night Shift': ['gluten', 'eggs', 'soybeans', 'milk', 'sesame'],
    'The Standard, double': ['gluten', 'eggs', 'soybeans', 'milk', 'sesame'],
    'The Standard, single': ['gluten', 'eggs', 'soybeans', 'milk', 'sesame'],
    'Vanilla bean': ['eggs', 'milk'],
  };
  const broughtBy = new Map();
  const group = async (g) => {
    const { id } = await call('restaurant_admin_save_modifier_group', { p_group: g });
    broughtBy.set(id, g.options.flatMap((x) => BRINGS[x.name] ?? []));
    return id;
  };
  const withOptions = (i) => {
    if (!i.allergens) return i;
    const stated = new Set(i.allergens.map((x) => x.code));
    const added = [...new Set((i.groupIds ?? []).flatMap((id) => broughtBy.get(id) ?? []))].filter((code) => !stated.has(code));
    // A dish is not called gluten-free or dairy-free when one of its own options is not.
    const off = [added.includes('gluten') && 'gluten_free', added.includes('milk') && 'dairy_free'];
    return {
      ...i,
      allergens: [...i.allergens, ...added.map((code) => ({ code, level: 'may_contain' }))],
      ...(i.dietaryTags ? { dietaryTags: i.dietaryTags.filter((tag) => !off.includes(tag)) } : {}),
    };
  };
  const o = (name, priceDelta = 0, isDefault = false) => ({ name, priceDelta, isDefault });
  const cheese = await group({ name: 'Cheese', min: 1, max: 1, options: [o('American', 0, true), o('Sharp cheddar', 50), o('Swiss', 50), o('Pepper jack', 50), o('No cheese')] });
  const bun = await group({ name: 'Bun', description: 'Gluten-free buns are toasted on the same griddle.', min: 1, max: 1, options: [o('Potato bun', 0, true), o('Gluten-free bun', 150), o('Lettuce wrap')] });
  const extras = await group({ name: 'Add to it', description: 'Up to four.', min: 0, max: 4, options: [o('Bacon', 250), o('Fried egg', 175), o('Griddled onions', 75), o('Pickled jalapeños', 75), o('Avocado', 225), o('Extra slice of cheese', 100), o('Extra Assembly sauce', 50)] });
  const hold = await group({ name: 'Leave off', min: 0, max: 4, options: [o('No pickles'), o('No onion'), o('No sauce'), o('No lettuce')] });
  const heat = await group({ name: 'Heat', min: 1, max: 1, options: [o('Plain', 0, true), o('Hot honey'), o('Nashville hot')] });
  const dip = await group({ name: 'Dips', description: 'Up to two.', min: 0, max: 2, options: [o('Assembly sauce', 75), o('Spicy ranch', 75), o('Honey mustard', 75), o('Ketchup')] });
  const shake = await group({ name: 'Flavor', min: 1, max: 1, options: [o('Vanilla bean', 0, true), o('Chocolate malt'), o('Strawberry'), o('Salted caramel', 50)] });
  const soda = await group({ name: 'Flavor', min: 1, max: 1, options: [o('Cola', 0, true), o('Diet cola'), o('Lemon-lime'), o('Root beer')] });
  const comboBurger = await group({ name: 'Your burger', min: 1, max: 1, options: [o('The Standard, single', 0, true), o('The Standard, double', 300), o('The Assembly', 425), o('The Night Shift', 350), o('Green Chile', 300), o('Crispy Chicken', 350), o('Garden Smash', 275)] });
  const comboSide = await group({ name: 'Your side', min: 1, max: 1, options: [o('Crinkle fries', 0, true), o('Onion rings', 150), o('Pickle-brine slaw')] });
  const comboDrink = await group({ name: 'Your drink', min: 1, max: 1, options: [o('Fountain soda', 0, true), o('Fresh lemonade', 75), o('Shake, 12 oz', 350)] });
  const kids = await group({ name: 'The main', min: 1, max: 1, options: [o('Single hamburger', 0, true), o('Single cheeseburger', 50), o('Chicken tenders (3)', 100)] });

  // ---- Menu -------------------------------------------------------------------
  const cat = async (c) => (await call('restaurant_admin_save_category', { p_category: c })).id;
  const burgers = await cat({ name: 'Burgers', description: 'Fresh chuck and brisket, smashed thin on a 500°F flat-top. Every burger comes on a toasted potato bun.' });
  const more = await cat({ name: 'Chicken & meatless', description: 'Same bun, same sauce, no beef.' });
  const combos = await cat({ name: 'Combos', description: 'A burger, a side and a drink, for less than ordering them one by one.' });
  const sides = await cat({ name: 'Sides', description: 'Fried in beef tallow, except the slaw. Ask for vegetable oil and we fry yours separately.' });
  const drinks = await cat({ name: 'Shakes & drinks', description: 'Shakes are spun to order with frozen custard.' });

  const A = (codes, may = []) => ({ allergenInfo: 'provided', allergens: [...codes.map((code) => ({ code, level: 'contains' })), ...may.map((code) => ({ code, level: 'may_contain' }))] });
  const v = (name, price) => ({ name, price });
  const ids = {};
  const item = async (i) => { ids[i.name] = (await call('restaurant_admin_save_item', { p_item: { allowInstructions: true, ...withOptions(i) } })).id; return ids[i.name]; };
  const BUN = ['gluten', 'milk', 'eggs', 'soybeans'];
  await item({ categoryId: burgers, name: 'The Standard', description: 'American cheese, dill pickles, white onion and Assembly sauce. Start here.', variants: [v('Single', 850), v('Double', 1150), v('Triple', 1425)], groupIds: [cheese, extras, hold, bun], ...A(BUN, ['sesame']), maxQuantity: 10 });
  await item({ categoryId: burgers, name: 'The Assembly', description: 'Two patties, two slices of American, griddled onions, pickles, shredded lettuce and a double swipe of sauce.', variants: [v('Double', 1275), v('Triple', 1550)], groupIds: [cheese, extras, hold, bun], ...A(BUN, ['sesame']), maxQuantity: 10 });
  await item({ categoryId: burgers, name: 'The Night Shift', description: 'Thick-cut bacon, black-pepper onion jam, sharp cheddar and roasted garlic aioli.', variants: [v('Single', 1100), v('Double', 1400)], groupIds: [extras, hold, bun], ...A(BUN, ['sesame']), maxQuantity: 10 });
  await item({ categoryId: burgers, name: 'Green Chile', description: 'Fire-roasted green chiles, pepper jack and jalapeño mayo. It bites back.', variants: [v('Single', 1075), v('Double', 1375)], groupIds: [extras, hold, bun], ...A(BUN, ['sesame']), dietaryTags: ['spicy'], maxQuantity: 10 });
  await item({ categoryId: burgers, name: 'The Melt', description: 'Two patties on griddled rye with Swiss, slow-cooked onions and brown mustard.', price: 1325, groupIds: [extras], ...A(['gluten', 'milk', 'mustard']), maxQuantity: 10 });
  await item({ categoryId: more, name: 'Crispy Chicken', description: 'A buttermilk-brined thigh, fried hard, with pickles, slaw and mayo. Choose your heat.', price: 1250, groupIds: [heat, extras, hold, bun], ...A([...BUN], ['sesame']), maxQuantity: 10 });
  await item({ categoryId: more, name: 'Garden Smash', description: 'A smashed mushroom and black-bean patty with vegan cheese, pickles, onion and vegan sauce on a vegan bun.', price: 1175, groupIds: [hold], ...A(['gluten', 'soybeans']), dietaryTags: ['vegan', 'dairy_free'], maxQuantity: 10 });
  await item({ categoryId: combos, name: 'Burger combo', description: 'Any burger, crinkle fries or another side, and a drink. Upgrades are priced as you choose them.', price: 1550, groupIds: [comboBurger, comboSide, comboDrink, cheese, hold], ...A([...BUN, 'milk'], ['sesame']), maxQuantity: 10 });
  await item({ categoryId: combos, name: 'Two-burger box', description: 'Two Standard doubles, a large crinkle fries to share and two fountain sodas.', price: 3200, groupIds: [dip], ...A(BUN, ['sesame']), maxQuantity: 5 });
  await item({ categoryId: combos, name: 'Kids’ meal', description: 'A small main, small fries and an apple juice. For ages ten and under.', price: 875, groupIds: [kids], ...A(BUN, ['sesame']), maxQuantity: 6 });
  await item({ categoryId: sides, name: 'Crinkle fries', description: 'Skin-on Idaho potatoes, crinkle-cut, salted the second they leave the fryer.', variants: [v('Regular', 425), v('Large', 575)], groupIds: [dip], ...A([]), dietaryTags: ['gluten_free', 'dairy_free'] });
  await item({ categoryId: sides, name: 'Onion rings', description: 'Thick sweet-onion rings in a crackly beer-free batter.', price: 625, groupIds: [dip], ...A(['gluten', 'milk', 'eggs']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: sides, name: 'Wisconsin cheese curds', description: 'Squeaky white cheddar curds, lightly battered, with spicy ranch.', price: 750, ...A(['gluten', 'milk', 'eggs']), dietaryTags: ['vegetarian'] });
  await item({ categoryId: sides, name: 'Pickle-brine slaw', description: 'Cabbage and carrot in our pickle brine with dill. Cold and sharp.', price: 375, ...A([]), dietaryTags: ['vegan', 'gluten_free'] });
  await item({ categoryId: drinks, name: 'Custard shake', description: 'Thick enough for a spoon. Whipped cream on request.', variants: [v('12 oz', 675), v('16 oz', 825)], groupIds: [shake], ...A(['milk', 'eggs'], ['nuts', 'gluten']), dietaryTags: ['vegetarian'], maxQuantity: 8 });
  await item({ categoryId: drinks, name: 'Fresh lemonade', description: 'Squeezed every morning, sweetened lightly.', variants: [v('Regular', 425), v('Large', 550)], ...A([]), dietaryTags: ['vegan', 'gluten_free'], maxQuantity: 8 });
  await item({ categoryId: drinks, name: 'Fountain soda', variants: [v('Regular', 299), v('Large', 399)], groupIds: [soda], ...A([]), dietaryTags: ['vegan', 'gluten_free'], maxQuantity: 8 });
  await item({ categoryId: drinks, name: 'Cold brew', description: 'Black, over ice.', price: 450, ...A([]), dietaryTags: ['vegan', 'gluten_free'], maxQuantity: 8 });
  await item({ categoryId: drinks, name: 'Bottled water', price: 250, ...A([]), dietaryTags: ['vegan', 'gluten_free'], maxQuantity: 8 });

  // Tonight: the Green Chile double and the cheese curds are gone (the engine marks them; the site only shows it).
  const adminMenu = await call('restaurant_admin_get_menu');
  const all = () => adminMenu.categories.flatMap((c) => c.items);
  const chileDouble = all().find((i) => i.id === ids['Green Chile']).variants.find((x) => x.name === 'Double');
  // Sold out "until I turn it back on", so the demo's examples never expire (a dated "available again"
  // time would quietly end them). Real restaurants choose their own; production behaviour is unchanged.
  await call('restaurant_admin_set_sold_out', { p_kind: 'variant', p_id: chileDouble.id, p_until: 'indefinitely' });
  await call('restaurant_admin_set_sold_out', { p_kind: 'item', p_id: ids['Wisconsin cheese curds'], p_until: 'indefinitely' });
  // The engine opens online ordering only after one test order went through the kitchen.
  const lem = all().find((i) => i.id === ids['Fresh lemonade']);
  const tcart = { fulfillment: { method: 'pickup' }, lines: [{ itemId: lem.id, quantity: 1, variantId: lem.variants[0].id }] };
  const tq = await call('restaurant_admin_quote_test_order', { p_cart: tcart });
  const tr = await call('restaurant_admin_place_test_order', {
    p_request: { idempotencyKey: crypto.randomBytes(32).toString('base64url'), cart: tcart, quoteFingerprint: tq.fingerprint, customer: { name: 'Test order', phone: '+13125550100', email: OWNER.email }, paymentMethod: 'cash' },
  });
  const tid = await H.idOf(owner, tr.code);
  for (const to of ['accepted', 'preparing', 'ready', 'completed']) await H.transition(owner, tid, to);
  await call('restaurant_admin_open_ordering');

  // ---- Snapshot -------------------------------------------------------------
  const menu = await call('restaurant_admin_get_menu');
  const settings = await call('restaurant_admin_get_settings');
  const configuration = await call('restaurant_admin_get_configuration');
  // Photos are the starter's own files (public/photos), listed by item name in src/demo/photos.json.
  const missingPhotos = [];
  for (const c of menu.categories) for (const i of c.items) {
    const file = PHOTOS.items[i.name];
    if (file) {
      if (!fs.existsSync(path.join(site, 'public', file))) missingPhotos.push(file);
      i.image = file;
    }
  }
  const pick = (x, keys) => Object.fromEntries(keys.map((k) => [k, x[k]]));
  const fixture = {
    format: 'restaurant-engine-demo-fixture@1',
    source: 'Snapshot of restaurant_admin_get_menu / _get_settings / _get_configuration from a local engine database configured by scripts/snapshot-fixture.mjs (fictional data).',
    menu: { ...menu, revision: 1 },
    settings: pick(settings, ['businessName', 'phone', 'email', 'addressLine1', 'addressLine2', 'locality', 'region', 'postcode', 'countryCode',
      'currency', 'locale', 'timeZone', 'taxMode', 'taxRatePpm', 'taxLabel', 'taxDeliveryFee', 'acceptanceMode', 'acceptanceExpiryMinutes',
      'emailRequired', 'pickupEnabled', 'pickupPrepMinutes', 'pickupMinimum', 'deliveryEnabled', 'deliveryPrepMinutes', 'laterTodayEnabled',
      'scheduledDaysAhead', 'slotMinutes', 'slotCapacity', 'maxLines', 'maxQuantityPerLine', 'maxItemsPerOrder', 'maxOpenOrdersPerPhone',
      'ordersPerHourCap', 'retentionDays', 'trackingAccessDays']),
    configuration: { hours: configuration.hours, closures: [], deliveryZones: configuration.deliveryZones, paymentMethods: configuration.paymentMethods },
  };

  // ---- Parity evidence: the public menu and real quotes for varied carts ----
  const visitor = H.client();
  const publicMenu = await H.call(visitor, 'restaurant_get_menu');
  const status = await H.call(visitor, 'restaurant_get_ordering_status');
  const orderable = publicMenu.categories.flatMap((c) => c.items).filter((i) => i.available && (i.variants.length ? i.variants.some((x) => x.available) : i.price !== null));
  let seed = 41;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const choice = (a) => a[Math.floor(rand() * a.length)];
  const zones = status.methods.delivery.zones ?? [];
  const carts = [];
  for (let n = 0; n < 60; n++) {
    const lines = [];
    for (let k = 0, count = 1 + Math.floor(rand() * 4); k < count; k++) {
      const it = choice(orderable);
      const line = { itemId: it.id, quantity: 1 + Math.floor(rand() * 3) };
      if (it.variants.length) line.variantId = choice(it.variants.filter((x) => x.available)).id;
      const options = [];
      for (const g of it.modifierGroups) {
        const avail = g.options.filter((x) => x.available);
        const want = Math.max(g.min, Math.floor(rand() * 3));
        for (const op of avail.slice(0, Math.min(want, g.max ?? want, avail.length))) options.push(op.id);
      }
      if (options.length) line.options = options;
      lines.push(line);
    }
    const zone = choice(zones);
    carts.push({ fulfillment: n % 3 === 0 && zone ? { method: 'delivery', zoneId: zone.id, ...(zone.postcodeRequired ? { postcode: zone.name === 'Logan Square' ? '60647' : '60622' } : {}) } : { method: 'pickup' }, lines });
  }
  const sized = orderable.find((i) => i.variants.length);
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: sized.id, quantity: 1 }] }); // a missing size: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [{ itemId: ids['Wisconsin cheese curds'], quantity: 1 }] }); // sold out: refused
  carts.push({ fulfillment: { method: 'pickup' }, lines: [] });
  const quotes = [];
  for (const cart of carts) {
    const { data } = await visitor.rpc('restaurant_quote', { p_cart: cart });
    quotes.push({ cart, answer: data });
  }

  fs.writeFileSync(path.join(site, 'src', 'demo', 'fixture.json'), `${JSON.stringify(fixture, null, 2)}\n`);
  fs.writeFileSync(path.join(site, 'src', 'demo', 'parity.json'), `${JSON.stringify({ publicMenu, quotes }, null, 2)}\n`);
  const items = menu.categories.reduce((n, c) => n + c.items.length, 0);
  console.log(`Wrote src/demo/fixture.json: ${menu.categories.length} categories, ${items} items, ${menu.modifierGroups.length} option groups, ${configuration.deliveryZones.length} delivery areas.`);
  console.log(`Wrote src/demo/parity.json: ${quotes.length} real quotes (${quotes.filter((q) => q.answer.ok).length} priced, ${quotes.filter((q) => !q.answer.ok).length} refused).`);
  if (missingPhotos.length) console.log(`Photos listed but not in public/: ${missingPhotos.join(', ')}`);
} finally {
  await stack.stop();
  await H.superuser(async () => {}).catch(() => {});
}
process.exit(0);
