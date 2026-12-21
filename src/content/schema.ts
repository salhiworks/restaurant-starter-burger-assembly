// What the restaurant owner may change on this website from the dashboard
// (Website page). The starter owns the design; the engine owns the menu,
// prices, hours, delivery areas and ordering. Fictional business, en-US.
//
// Field ids are a contract with stored values: add new ids, never reuse or
// rename one (a removed id's value is simply ignored). Bump `version` when
// the schema changes.
import { defineSiteContent } from '@profitstudio/restaurant-engine';

const photo = (path: string, alt: string, w: number, h: number) => ({ $t: 'image' as const, path, alt, w, h });

export const ASSEMBLY_CONTENT = defineSiteContent({
  starterId: 'burger-assembly',
  version: 1,
  sections: [
    {
      id: 'brand',
      label: 'Name and colour',
      description: 'How the restaurant appears in the header, the footer and the browser tab.',
      fields: [
        { id: 'brand.name', kind: 'text', label: 'Restaurant name', help: 'Shown in the header, the footer and the browser tab.', default: 'Assembly Burger Co.', maxLength: 40, required: true },
        { id: 'brand.place', kind: 'text', label: 'Neighbourhood', help: 'A few words under the name, like a street or a district.', default: 'Kinzie Yard · Chicago', maxLength: 50 },
        {
          id: 'brand.accent', kind: 'color', label: 'Action colour', help: 'Used for what a customer can press: order buttons, the order column, chosen options. White text must stay readable on it.',
          default: '#1d5a3c', contrastWith: '#ffffff', minContrast: 4.5,
          options: ['#1d5a3c', '#b3261e', '#1f3a68', '#222222'],
        },
      ],
    },
    {
      id: 'top',
      label: 'Top of the home page',
      description: 'The home page opens with this, then the menu.',
      fields: [
        { id: 'top.headline', kind: 'text', label: 'Headline', default: 'Smashed thin. Stacked right.', maxLength: 44, required: true, help: 'Short and loud: it is set very large, in capitals.' },
        {
          id: 'top.intro', kind: 'longText', label: 'Welcome text', help: 'Two sentences under the headline: what you make and how people get it.', maxLength: 240,
          default: 'Fresh chuck and brisket, smashed on the flat-top the minute you order. Pick it up at the counter on Kinzie Yard, or we bring it to you.',
        },
        {
          id: 'top.stack', kind: 'image', label: 'The burger, taken apart',
          help: 'Upright (4:5): one burger with its layers apart, on a plain background. The labels below sit beside its layers; switch them off if your picture is laid out differently.',
          minWidth: 1000, aspectRatio: 4 / 5, altRequired: true, required: true,
          default: photo('photos/hero.jpg', 'A cheeseburger taken apart in mid-air: bun, sauce, onion, pickles, two smashed patties with American cheese, and the toasted heel', 1600, 2000),
        },
        { id: 'top.labels', kind: 'toggle', label: 'Show the layer labels', help: 'Short notes beside the picture, one per layer, top to bottom.', default: true },
        {
          id: 'top.layers', kind: 'list', label: 'Layer labels', help: 'Top to bottom, one per layer of the picture. Up to eight.', itemLabel: 'Layer', min: 1, max: 8,
          fields: [{ id: 'text', kind: 'text', label: 'Label', default: '', maxLength: 36, required: true }],
          default: [
            { text: 'Potato bun, toasted in butter' },
            { text: 'Assembly sauce' },
            { text: 'White onion, sliced thin' },
            { text: 'Crinkle-cut dill pickles' },
            { text: 'Smashed patty, American cheese' },
            { text: 'Smashed patty, American cheese' },
            { text: 'The heel, griddled' },
          ],
        },
      ],
    },
    {
      id: 'notice',
      label: 'Note over the menu',
      description: 'One line for a special, a holiday or news. Switch it off when there is nothing to say.',
      visibility: 'notice.show',
      fields: [
        { id: 'notice.show', kind: 'toggle', label: 'Show the note', help: 'Turn off to hide the note above the menu without losing its words.', default: true },
        { id: 'notice.label', kind: 'text', label: 'Tag', help: 'One or two words in the note’s badge, like “This week” or “New”.', default: 'New', maxLength: 16 },
        { id: 'notice.text', kind: 'text', label: 'Message', help: 'One sentence: what is new and when.', default: 'The Melt is back on the menu: two patties on griddled rye with Swiss and slow onions.', maxLength: 110, required: true },
      ],
    },
    {
      id: 'build',
      label: 'The “How it’s built” page',
      description: 'The story page, also previewed on the home page. Four or five steps read best.',
      fields: [
        { id: 'build.title', kind: 'text', label: 'Heading', default: 'Nothing is made ahead.', maxLength: 44, required: true },
        {
          id: 'build.intro', kind: 'longText', label: 'Introduction', help: 'Two or three sentences above the steps: what makes your burgers yours.', maxLength: 360,
          default: 'Every burger starts as a ball of beef when your order comes in. The griddle does the rest, in about four minutes.',
        },
        {
          id: 'build.steps', kind: 'list', label: 'Steps', help: 'In the order they happen. Up to six.', itemLabel: 'Step', min: 1, max: 6,
          fields: [
            { id: 'title', kind: 'text', label: 'Title', default: '', maxLength: 36, required: true },
            { id: 'text', kind: 'longText', label: 'Text', default: '', maxLength: 220 },
          ],
          default: [
            { title: 'Ground every morning', text: 'Chuck and brisket, ground together before we open and rolled into three-ounce balls.' },
            { title: 'Smashed on order', text: 'Each ball hits a 500°F flat-top and gets pressed thin, so the edges turn lacy and crisp.' },
            { title: 'Flipped once', text: 'One flip, a slice of cheese, a lid for a few seconds so it melts all the way to the edge.' },
            { title: 'Stacked in order', text: 'Heel, patties, pickles, onion, sauce, crown. The same order every time, because it holds together.' },
            { title: 'Wrapped and out', text: 'Into paper and onto the pickup shelf, or into the bag for the driver.' },
          ],
        },
        {
          id: 'build.griddle', kind: 'image', label: 'The griddle', help: 'Wide (3:2): the flat-top at work. Also shown on the home page.', minWidth: 1200, aspectRatio: 3 / 2, altRequired: true,
          default: photo('photos/griddle.jpg', 'A steel press smashing a ball of beef flat on a seasoned flat-top, two patties browning beside it', 2000, 1333),
        },
        {
          id: 'build.prep', kind: 'image', label: 'Picture', help: 'Upright (4:5), at the end of the page: your ingredients, the counter or a finished burger.', minWidth: 900, aspectRatio: 4 / 5, altRequired: true,
          default: photo('photos/prep.jpg', 'From above: pickles, sliced onion, sauce, cheese slices, toasted buns and fresh ground beef on a grey counter', 1200, 1500),
        },
      ],
    },
    {
      id: 'visit',
      label: 'The visit page',
      description: 'Hours, the address and delivery areas come from your restaurant settings. These are the words and the picture around them.',
      fields: [
        { id: 'visit.title', kind: 'text', label: 'Heading', default: 'Six stools and a pickup shelf.', maxLength: 44, required: true },
        {
          id: 'visit.body', kind: 'longText', label: 'Text', help: 'A few sentences about the room. Leave an empty line between paragraphs.', maxLength: 500,
          default: 'Orders for pickup wait on the shelf by the door, bagged and labelled with your name. If you would rather eat them hot off the griddle, there are six stools at the counter.',
        },
        { id: 'visit.parking', kind: 'text', label: 'Getting here', help: 'Parking, transit or the nearest landmark.', default: 'Two blocks from the Green Line. Metered parking on Kinzie Yard.', maxLength: 120 },
        {
          id: 'visit.image', kind: 'image', label: 'The room', help: 'Wide (3:2): the room, the counter or the front door.', minWidth: 1200, aspectRatio: 3 / 2, altRequired: true,
          default: photo('photos/room.jpg', 'The counter in an old brick warehouse: grey terrazzo, a mustard steel edge, green stools and a pass into the kitchen', 2000, 1333),
        },
      ],
    },
    {
      id: 'footer',
      label: 'Footer',
      advanced: true,
      fields: [
        {
          id: 'footer.links', kind: 'list', label: 'Links', help: 'Up to five: email, phone, social pages. Each needs the words people see.', itemLabel: 'Link', max: 5,
          fields: [{ id: 'link', kind: 'link', label: 'Link', default: null, allow: ['https', 'mailto', 'tel'], required: true }],
          default: [{ link: { $t: 'link', href: 'mailto:hello@assembly-burger.example', label: 'Email us' } }],
        },
        { id: 'footer.note', kind: 'text', label: 'Small print', help: 'A short line at the bottom of every page, like an allergy note.', default: 'Allergens are listed on every item. Fries share a fryer with breaded food: ask us if that matters to you.', maxLength: 140 },
      ],
    },
  ],
});
