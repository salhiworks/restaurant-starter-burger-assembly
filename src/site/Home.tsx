// The home page is the order page: the burger taken apart, then the menu with the order
// beside it, then the griddle and the room. Every name, price, size, option, allergen and
// "sold out" comes from the engine.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Menu as MenuData, MenuCategory, MenuItem } from '@profitstudio/restaurant-engine';
import { useReadable } from '@profitstudio/restaurant-engine/react';
import { site } from '../content/site';
import { useContent } from '../lib/content';
import { phone, price } from '../lib/format';
import { itemImage, picture } from '../lib/images';
import { Link } from '../lib/router';
import { menu } from '../lib/store';
import { CartPanel } from './Cart';
import { ItemSheet } from './ItemSheet';
import { WithNumerals } from './Num';
import { StatusLine } from './StatusLine';
import { goTo, MenuLink, useUi } from './ui';

/** How wide the hero burger is drawn; index.html's preload repeats it. */
const HERO_SIZES = '(min-width: 1600px) 560px, (min-width: 960px) 35vw, (min-width: 760px) 380px, 50vw';
const isFeature = (c: MenuCategory) => (site.featureCategories as readonly string[]).includes(c.name);

/** True from 1200 px: the order sits beside the menu instead of in a drawer. */
const WIDE = '(min-width: 1200px)';
const subscribeWide = (on: () => void) => { const q = matchMedia(WIDE); q.addEventListener('change', on); return () => q.removeEventListener('change', on); };
export const useWide = () => useSyncExternalStore(subscribeWide, () => matchMedia(WIDE).matches, () => false);

export function Home() {
  const { menu: m, ordering, status, error } = useReadable(menu);
  const c = useContent();
  const ui = useUi();
  const wide = useWide();
  const [open, setOpen] = useState<MenuItem | null>(null);
  const ready = !!(m && ordering);

  // Arriving from another page's "Menu" link (/#menu): scroll once the menu is there.
  useEffect(() => {
    if (ready && location.hash === '#menu') requestAnimationFrame(() => goTo('menu', 'menu-h'));
  }, [ready]);

  return (
    <>
      <Hero />

      {c.on('notice.show') && c.text('notice.text') && (
        <aside className="notice" aria-label={c.text('notice.label') || 'News'}>
          <div className="wrap notice-row">
            {c.text('notice.label') && <span className="notice-tag">{c.text('notice.label')}</span>}
            <p><WithNumerals text={c.text('notice.text')} /></p>
          </div>
        </aside>
      )}

      <section id="menu" className="menu" aria-labelledby="menu-h">
        <div className="wrap menu-top">
          <h2 id="menu-h" className="h2" tabIndex={-1}>The menu</h2>
          <p className="menu-hint">Choose a burger for its size, cheese and extras. Everything is cooked when you order.</p>
        </div>
        {status === 'loading' && !m && <p role="status" className="wrap menu-state">Loading the menu…</p>}
        {!ready && status !== 'loading' && (
          <div role="alert" className="wrap menu-state">
            <p className="problem">The menu could not be loaded{error ? ` (${error.code})` : ''}.</p>
            <button type="button" className="btn" onClick={() => void menu.load()}>Try again</button>
          </div>
        )}
        {m && ordering && (
          <>
            <Tabs categories={m.categories} />
            <div className={`wrap menu-layout${wide ? ' has-col' : ''}`}>
              <div className="menu-main">
                {m.categories.map((cat) => <Category key={cat.id} cat={cat} menu={m} onChoose={setOpen} />)}
              </div>
              {wide && (
                <aside className="order-col" aria-labelledby="col-title">
                  <CartPanel variant="column" />
                </aside>
              )}
            </div>
          </>
        )}
      </section>

      <BuiltBand />
      <VisitStrip />
      {open && m && <ItemSheet item={open} menu={m} onClose={(name) => { setOpen(null); if (name) ui.notifyAdded(name); }} />}
    </>
  );
}

function Hero() {
  const c = useContent();
  const { ordering } = useReadable(menu);
  const stack = c.image('top.stack');
  const pic = picture(stack);
  const layers = c.on('top.labels') ? c.list('top.layers').map((l) => String(l.text ?? '')).filter(Boolean) : [];
  return (
    <section className={`hero${layers.length ? ' has-labels' : ''}`} aria-labelledby="hero-h">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          {ordering && <StatusLine status={ordering} />}
          <h1 id="hero-h" className="display"><WithNumerals text={c.text('top.headline')} /></h1>
          {c.text('top.intro') && <p className="hero-intro">{c.text('top.intro')}</p>}
          <div className="hero-actions">
            <MenuLink className="btn btn-ink btn-lg">Start your order</MenuLink>
            <Link to="/how-its-built" className="text-link">How it’s built</Link>
          </div>
        </div>
        {stack && pic && (
          <figure className="hero-stack">
            <picture>
              {pic.avifSrcSet && <source type="image/avif" srcSet={pic.avifSrcSet} sizes={HERO_SIZES} />}
              <img src={pic.src} srcSet={pic.srcSet} sizes={HERO_SIZES} alt={stack.alt} width={stack.w} height={stack.h} fetchPriority="high" />
            </picture>
          </figure>
        )}
        {layers.length > 0 && (
          // The parts, top to bottom, beside the layers they name. A list for every reader; the
          // leader lines are drawing only.
          <ol className="layers" aria-label="What goes in it, top to bottom" style={{ ['--n' as string]: layers.length }}>
            {layers.map((t, i) => <li key={i}><span className="layer-text">{t}</span></li>)}
          </ol>
        )}
      </div>
    </section>
  );
}

/** The sticky row of menu sections. It follows the reader down the page. */
function Tabs({ categories }: { categories: MenuCategory[] }) {
  const [active, setActive] = useState(categories[0]?.id ?? '');
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = (document.querySelector('.tabs')?.getBoundingClientRect().bottom ?? 0) + 48;
      let current = categories[0]?.id ?? '';
      for (const cat of categories) {
        const el = document.getElementById(`cat-${cat.id}`);
        if (el && el.getBoundingClientRect().top <= line) current = cat.id;
      }
      setActive(current);
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(frame); };
  }, [categories]);
  // Keep the current section's name in view on a phone, where the row scrolls sideways.
  useEffect(() => {
    const r = row.current;
    const link = r?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    if (!r || !link) return;
    const left = link.offsetLeft - r.offsetLeft;
    if (left < r.scrollLeft || left + link.offsetWidth > r.scrollLeft + r.clientWidth) r.scrollTo({ left: Math.max(0, left - 24), behavior: 'smooth' });
  }, [active]);
  return (
    <nav className="tabs" aria-label="Menu sections">
      <div className="wrap tabs-row" ref={row}>
        {categories.map((cat) => (
          <a key={cat.id} href={`#cat-${cat.id}`} data-cat={cat.id} aria-current={active === cat.id ? 'true' : undefined}
            onClick={(e) => { e.preventDefault(); goTo(`cat-${cat.id}`, `h-${cat.id}`); }}>
            {cat.name}
          </a>
        ))}
      </div>
    </nav>
  );
}

const DAYS = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function servedWhen(c: MenuCategory): string | null {
  if (!c.windows.length) return null;
  const days = [...new Set(c.windows.map((w) => w.weekday))];
  return `Served ${days.length === 7 ? 'daily' : days.map((d) => DAYS[d]).join(', ')}`;
}

function Category({ cat, menu: m, onChoose }: { cat: MenuCategory; menu: MenuData; onChoose(i: MenuItem): void }) {
  const withPhoto = cat.items.filter((i) => itemImage(i));
  const without = cat.items.filter((i) => !itemImage(i));
  return (
    <section id={`cat-${cat.id}`} className="cat" aria-labelledby={`h-${cat.id}`}>
      <header className="cat-head">
        <h3 id={`h-${cat.id}`} className="cat-name" tabIndex={-1}>{cat.name}</h3>
        {cat.description && <p className="cat-desc"><WithNumerals text={cat.description} /></p>}
        {servedWhen(cat) && <p className="cat-when">{servedWhen(cat)}</p>}
      </header>
      {isFeature(cat)
        ? <ul className="specs">{cat.items.map((i) => <Spec key={i.id} item={i} menu={m} onChoose={() => onChoose(i)} />)}</ul>
        : (
          <>
            {withPhoto.length > 0 && <ul className="tiles">{withPhoto.map((i) => <Tile key={i.id} item={i} menu={m} onChoose={() => onChoose(i)} />)}</ul>}
            {without.length > 0 && <ul className="item-rows">{without.map((i) => <Row key={i.id} item={i} menu={m} onChoose={() => onChoose(i)} />)}</ul>}
          </>
        )}
    </section>
  );
}

function Prices({ item, menu: m }: { item: MenuItem; menu: MenuData }) {
  if (item.price !== null) return <p className="prices"><span className="pr"><span className="pr-price">{price(item.price, m.currency)}</span></span></p>;
  return (
    <p className="prices">
      {item.variants.map((v) => (
        <span key={v.id} className={v.available ? 'pr' : 'pr is-gone'}>
          <span className="pr-size">{v.name}</span>
          <span className="pr-price">{price(v.price, m.currency)}</span>
          {!v.available && <span className="pr-note">sold out</span>}
        </span>
      ))}
    </p>
  );
}

function Marks({ item }: { item: MenuItem }) {
  const tags = item.dietaryTags.slice(0, 3);
  if (!tags.length) return null;
  return <p className="marks">{tags.map((t) => <span key={t.code} className={`mark mark--${t.code}`}>{t.label}</span>)}</p>;
}

function Pick({ item, onChoose, hint }: { item: MenuItem; onChoose(): void; hint: string }) {
  return (
    <button type="button" className="pick" disabled={!item.available} onClick={onChoose}>
      {item.name}<span className="sr-only">{item.available ? `, ${hint}` : ', sold out'}</span>
    </button>
  );
}

function Photo({ item, sizes, className }: { item: MenuItem; sizes: string; className: string }) {
  const path = itemImage(item);
  const pic = path ? picture({ path }) : null;
  return (
    <div className={className}>
      {pic && (
        <picture>
          {pic.avifSrcSet && <source type="image/avif" srcSet={pic.avifSrcSet} sizes={sizes} />}
          <img src={pic.src} srcSet={pic.srcSet} sizes={sizes} alt="" loading="lazy" decoding="async" width={960} height={960} />
        </picture>
      )}
    </div>
  );
}

function Add({ item }: { item: MenuItem }) {
  return item.available ? <span className="add" aria-hidden="true"><span className="add-plus" />Add</span> : <span className="sold">Sold out</span>;
}

function Spec({ item, menu: m, onChoose }: { item: MenuItem; menu: MenuData; onChoose(): void }) {
  return (
    <li className={item.available ? 'spec' : 'spec is-out'}>
      <Photo item={item} className="spec-photo" sizes="(min-width: 1200px) 200px, (min-width: 720px) 180px, 112px" />
      <div className="spec-body">
        <h4 className="spec-name"><Pick item={item} onChoose={onChoose} hint="choose a size and add to your order" /></h4>
        <Marks item={item} />
        {item.description && <p className="spec-desc">{item.description}</p>}
        <Prices item={item} menu={m} />
      </div>
      <Add item={item} />
    </li>
  );
}

function Tile({ item, menu: m, onChoose }: { item: MenuItem; menu: MenuData; onChoose(): void }) {
  return (
    <li className={item.available ? 'tile' : 'tile is-out'}>
      <Photo item={item} className="tile-photo" sizes="(min-width: 1200px) 240px, (min-width: 720px) 30vw, 46vw" />
      <h4 className="tile-name"><Pick item={item} onChoose={onChoose} hint="add to your order" /></h4>
      <Marks item={item} />
      <Prices item={item} menu={m} />
      <Add item={item} />
    </li>
  );
}

function Row({ item, menu: m, onChoose }: { item: MenuItem; menu: MenuData; onChoose(): void }) {
  return (
    <li className={item.available ? 'item-row' : 'item-row is-out'}>
      <div>
        <h4 className="item-row-name"><Pick item={item} onChoose={onChoose} hint="add to your order" /></h4>
        <Marks item={item} />
        {item.description && <p className="item-row-desc">{item.description}</p>}
      </div>
      <div className="item-row-side">
        <Prices item={item} menu={m} />
        <Add item={item} />
      </div>
    </li>
  );
}

function BuiltBand() {
  const c = useContent();
  const griddle = c.image('build.griddle');
  const pic = picture(griddle);
  return (
    <section className="band" aria-labelledby="band-h">
      {griddle && pic && (
        <figure className="band-photo">
          <picture>
            {pic.avifSrcSet && <source type="image/avif" srcSet={pic.avifSrcSet} sizes="(min-width: 900px) 58vw, 100vw" />}
            <img src={pic.src} srcSet={pic.srcSet} sizes="(min-width: 900px) 58vw, 100vw" alt={griddle.alt} width={griddle.w} height={griddle.h} loading="lazy" decoding="async" />
          </picture>
        </figure>
      )}
      <div className="band-text">
        <p className="eyebrow">How it’s built</p>
        <h2 id="band-h" className="h2"><WithNumerals text={c.text('build.title')} /></h2>
        {c.text('build.intro') && <p><WithNumerals text={c.text('build.intro')} /></p>}
        <Link to="/how-its-built" className="text-link">Every step, in order</Link>
      </div>
    </section>
  );
}

function VisitStrip() {
  const c = useContent();
  const { ordering: s } = useReadable(menu);
  const room = c.image('visit.image');
  const pic = picture(room);
  const a = s?.business.address;
  return (
    <section className="wrap visit-strip" aria-labelledby="vs-h">
      <div className="visit-strip-grid">
        <div className="vs-text">
          <p className="eyebrow">Visit</p>
          <h2 id="vs-h" className="h2">{c.text('visit.title')}</h2>
          {a && <address className="big-address"><WithNumerals text={a.line1 ?? ''} />{a.line2 ? <>, {a.line2}</> : null}<br />{[a.locality, a.region].filter(Boolean).join(', ')} <span className="num">{a.postcode}</span></address>}
          {s?.business.phone && <a className="num big-phone" href={`tel:${s.business.phone}`}>{phone(s.business.phone)}</a>}
          <Link to="/visit" className="text-link">Hours, pickup and delivery areas</Link>
        </div>
        {room && pic && (
          <figure className="vs-photo">
            <picture>
              {pic.avifSrcSet && <source type="image/avif" srcSet={pic.avifSrcSet} sizes="(min-width: 900px) 56vw, 100vw" />}
              <img src={pic.src} srcSet={pic.srcSet} sizes="(min-width: 900px) 56vw, 100vw" alt={room.alt} width={room.w} height={room.h} loading="lazy" decoding="async" />
            </picture>
          </figure>
        )}
      </div>
    </section>
  );
}
