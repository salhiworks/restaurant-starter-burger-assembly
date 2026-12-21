// What the starter keeps fixed. The owner edits the rest from the dashboard's
// Website page (./schema.ts); the menu, prices, hours and ordering rules come
// from the engine. Fictional business.
export const site = {
  starterId: 'burger-assembly',
  locale: 'en-US',
  /** The engine's menu categories shown as full spec rows (the rest are tiles). */
  featureCategories: ['Burgers', 'Chicken & meatless'],
} as const;
