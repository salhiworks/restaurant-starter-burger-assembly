# Assembly Burger Co. — Exploded view

**Live demo:** https://restaurant-demo-burger-assembly.vercel.app (simulated orders; the dashboard is included, and changes stay in your browser).

An ordering website for a smash-burger counter, built on the Profit Studio
Restaurant & Ordering Engine. A burger is an assembly, so the site shows its
parts: the home page opens on a cheeseburger taken apart on mustard yellow,
each layer named beside it like a parts diagram (the owner edits the labels);
the menu reads as spec rows with every size and price; tracking stacks one
layer per step until the order is done. Menu, pickup and delivery, scheduled
orders, checkout, live order tracking and the restaurant's dashboard are
included.

Assembly Burger Co. is a fictional business; its pictures are AI illustrations
(`PHOTOS.md`).

```sh
npm install
npm run dev            # preview on http://127.0.0.1:5650 (simulated orders, no dashboard)
npm run build:demo     # the public demo in dist/ (demo dashboard, simulated orders)
npm run serve:demo     # serve that build locally
npm run build          # production (needs the restaurant's two public Supabase values)
npm test               # content, business data, fictional data and the three builds
```

Read `AGENTS.md` before changing anything, `CUSTOMIZE.md` for what to change
and where, and `RESTAURANT_ENGINE.md` for how the three modes work.

Code: MIT. Pictures: their own terms, in `PHOTOS.md`.
