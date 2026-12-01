import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Facebook, Heart, Instagram, MapPin, Menu, MessageCircle, Music2, Phone, Search, ShoppingBag, SlidersHorizontal, Truck } from 'lucide-react';
import Cart, { lineKey, readCart, storeCart } from './Cart.jsx';
import FabricFinder from './CatalogueFinder.jsx';
import ProductPage, { ComparePage } from './ProductPage.jsx';
import StoreInfo, { infoPageTitle, PageHeading, supportLinks } from './StoreInfo.jsx';
import StoreAnalytics from './StoreAnalytics.jsx';
import { catalogRequest, formatPrice, whatsappLink, whatsappProductLink } from './catalog.js';
import { readList, useStoredList } from './store-preferences.js';
import { browsingColours, collections, fabricColours, matchesCollection, occasions, orderLabels, photoVariant, productPath, stockLabels, storeUrl, unavailable } from '../shared/store.js';

const CustomerAccount = lazy(() => import('./CustomerAccount.jsx'));
const FabricAssistant = lazy(() => import('./FabricAssistant.jsx'));
const brand = '/images/dfauzy-logo.webp';
const whatsapp = whatsappLink('Hello D’fauzy Fabrics, I’m interested in your fabrics.');
const tradeEnquiry = whatsappLink(
  'Hello D’fauzy Fabrics, I’m looking for a fabric supplier for my business. Could you share your options for wholesale orders, reselling, and dropshipping?'
);
const productsPerPage = 50;
const path = window.location.pathname.replace(/\/$/, '') || '/';
const searchParams = new URLSearchParams(window.location.search);
const collectionKey = /^\/collections\/([a-z-]+)$/.exec(path)?.[1];
const collection = Object.hasOwn(collections, collectionKey) ? collectionKey : '';
const productId = /^\/fabrics\/[a-z0-9-]+\/([a-z0-9-]{1,64})$/.exec(path)?.[1];
const isCatalogue = path === '/' || Boolean(collection && collections[collection]);
const isAccount = path === '/customer-account' || path === '/customer-account/action';
const isAssistant = path === '/fabric-assistant';
const directions = 'https://www.google.com/maps/search/?api=1&query=Bovas%20Petrol%20Station%20Lameco%20Osogbo';
const socials = [
  { name: 'Facebook', href: 'https://www.facebook.com/DFauzyFabrics', Icon: Facebook },
  { name: 'Instagram', href: 'https://instagram.com/dfauzyfabrics', Icon: Instagram },
  { name: 'TikTok', href: 'https://www.tiktok.com/@dfauzy_fabrics', Icon: Music2 },
];

function Brand({ footer = false }) {
  return (
    <a href="/" className={'brand' + (footer ? ' footer-brand' : '')}>
      <img src={brand} alt="D’Fauzy Ventures" width="615" height="194" />
    </a>
  );
}

function Navigation({ cartCount, openCart }) {
  return (
    <header className="store-header">
      <a className="delivery-note" href="/delivery"><Truck size={14} aria-hidden="true" /> Nationwide delivery enquiries</a>
      <nav className="container navigation" aria-label="Main navigation">
        <Brand />
        <div className="nav-links">
          <a className="nav-catalogue" href="/#shop">Shop fabrics</a>
          <a className="nav-catalogue" href="/collections">Collections</a>
          <a className="nav-catalogue" href="/wholesale">Wholesale</a>
          <a className="button nav-whatsapp" href={whatsapp} target="_blank" rel="noreferrer">
            <MessageCircle size={17} aria-hidden="true" /> WhatsApp
          </a>
          <details className="store-menu">
            <summary className="button button-outline" aria-label="Shop menu"><Menu size={19} aria-hidden="true" /></summary>
            <div onClick={(event) => {
              if (event.target.closest('a')) event.currentTarget.parentElement.open = false;
            }}>
              <a href="/#shop">Shop fabrics</a><a href="/collections">Collections</a><a href="/wholesale">Wholesale</a>
              <a href="/events">Aso-Ebi & events</a><a href="/saved">Saved & recently viewed</a><a href="/compare">Compare fabrics</a>
              <a href="/customer-account">Customer account</a><a href="/fabric-assistant">Fabric assistant</a>
              <a href="/about">About us</a><a href="/contact">Contact</a>
              <a href={whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>
            </div>
          </details>
          <button type="button" className="button nav-cart" aria-haspopup="dialog" aria-label={'Cart, ' + cartCount + (cartCount === 1 ? ' item' : ' items')} onClick={openCart}>
            <ShoppingBag size={17} aria-hidden="true" /> Cart{cartCount > 0 && <span>{cartCount}</span>}
          </button>
        </div>
      </nav>
    </header>
  );
}

function StoreIntro() {
  return (
    <section className="container intro" aria-labelledby="store-title">
      <div className="intro-copy">
        <p className="eyebrow">Wholesale &amp; retail</p>
        <h1 id="store-title">Welcome to DFauzy Fabrics <em>Fabrics for Everyone for Every Occasions</em></h1>
        <p><span className="intro-fabric-types">Ankara, lace, voile and more. </span><a href="/delivery">Nationwide delivery enquiries</a></p>
        <a className="intro-link" href="#shop" aria-label="Explore our fabrics"><ArrowDownRight size={20} aria-hidden="true" /></a>
      </div>
      <img className="intro-photo" src="/images/west-african-fabrics-mobile.webp" alt="Colourful West African batik fabrics" width="740" height="518" fetchPriority="high" />
    </section>
  );
}

function TradeEnquiry() {
  return (
    <section className="container trade-enquiry" aria-labelledby="trade-title">
      <div>
        <h2 id="trade-title">Source fabrics for your business</h2>
        <p>Wholesale, reselling and dropshipping. <a className="text-link trade-quote-link" href="/wholesale">Get a trade quote</a></p>
      </div>
      <a className="button button-primary" href={tradeEnquiry} target="_blank" rel="noreferrer">
        <MessageCircle size={18} aria-hidden="true" /> Enquire on WhatsApp
      </a>
    </section>
  );
}

function ProductCard({ fabric, category, eager, addToCart, saved, compared, onSave, onCompare }) {
  const price = formatPrice(fabric.priceKobo);
  const unit = fabric.unit && fabric.unit !== 'listing' ? ' / ' + fabric.unit : '';
  const productLink = whatsappProductLink(fabric.id);
  const colours = fabricColours(fabric);
  const stock = unavailable(fabric) ? stockLabels.out : stockLabels[fabric.details?.stock];
  const requiresChoice = colours.length > 0 || fabric.details?.minimum > 1;
  const message = 'Hello D’fauzy Fabrics, I’m interested in ' + fabric.name + (category ? ' (' + category + ')' : '') +
    (fabric.priceKobo === null ? '. Could you share the price?' : ', listed at ' + price + unit + '. Is it available?') +
    (productLink ? '\n' + productLink : '');

  return (
    <article className="product-card">
      <div className="product-card-media">
        <a className="product-image" href={productPath(fabric)} aria-label={'View details for ' + fabric.name}>
          <img src={photoVariant(fabric.image, 640)} srcSet={fabric.image?.startsWith('/api/photo?') ?
            photoVariant(fabric.image, 320) + ' 320w, ' + photoVariant(fabric.image, 640) + ' 640w' : undefined}
            sizes="(max-width: 790px) 46vw, 390px" alt={fabric.name} loading={eager ? 'eager' : 'lazy'} decoding="async" width="600" height="480" />
        </a>
        <button type="button" className="save-fabric" aria-label={(saved ? 'Unsave ' : 'Save ') + fabric.name} aria-pressed={saved}
          onClick={() => onSave(fabric.id)}><Heart size={18} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" /></button>
      </div>
      <div className="product-info">
        {category && <p className="product-category">{category}</p>}
        <h3><a href={productPath(fabric)}>{fabric.name}</a></h3>
        {colours.length > 0 && <p className="product-description">{colours.join(', ')}</p>}
        {stock && <p className="product-stock">{stock}</p>}
        {fabric.details?.minimum > 1 && <p className="product-description">Minimum {fabric.details.minimum}</p>}
        <div className="product-buy">
          <p className="product-price">{price}{fabric.priceKobo !== null && unit && <span>{unit}</span>}</p>
          <div className="product-actions">
            {requiresChoice && !unavailable(fabric) ?
              <a className="button button-primary product-add" href={productPath(fabric)}>View details</a> :
            <button type="button" className="button button-primary product-add" aria-label={'Add ' + fabric.name + ' to cart'} disabled={unavailable(fabric)} onClick={() => addToCart(fabric)}>
              Add to cart
            </button>}
            <a href={whatsappLink(message)} className="button product-enquiry" target="_blank" rel="noreferrer" aria-label={'Enquire about ' + fabric.name + ' on WhatsApp'}>
              <MessageCircle size={17} aria-hidden="true" />
            </a>
          </div>
          <button type="button" className="text-button product-compare" aria-pressed={compared} onClick={() => onCompare(fabric.id)}>
            {compared ? 'Comparing' : 'Compare'}
          </button>
        </div>
      </div>
    </article>
  );
}

function FabricCatalog({ catalog, failed, reload, cardProps }) {
  const [categoryId, setCategoryId] = useState(searchParams.get('category') || '');
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [filters, setFilters] = useState({ colour: searchParams.get('colour') || '', occasion: searchParams.get('occasion') || '',
    stock: '', order: searchParams.get('order') || '', from: '', to: searchParams.get('to') || '', sort: '' });
  const [page, setPage] = useState(1);
  const heading = useRef(null);
  const { categories, fabrics, loading } = catalog;
  const names = new Map(categories.map(({ id, name }) => [id, name]));
  const category = names.get(categoryId);
  const tokens = search.trim().toLocaleLowerCase('en-NG').split(/\s+/).filter(Boolean);
  const offeredColours = [...new Set(fabrics.flatMap(browsingColours))].sort();
  const matching = fabrics.filter((fabric, index) => {
    const details = fabric.details || {};
    const colours = browsingColours(fabric);
    if (category && fabric.categoryId !== categoryId) return false;
    if (!matchesCollection(fabric, collection, names.get(fabric.categoryId), index)) return false;
    if (filters.colour && !colours.includes(filters.colour)) return false;
    if (filters.occasion && !details.occasions?.includes(filters.occasion)) return false;
    if (filters.stock && (unavailable(fabric) ? 'out' : details.stock) !== filters.stock) return false;
    if (filters.order && details.orderType !== filters.order && details.orderType !== 'both') return false;
    if (filters.from && (fabric.priceKobo == null || fabric.priceKobo / 100 < Number(filters.from))) return false;
    if (filters.to && (fabric.priceKobo == null || fabric.priceKobo / 100 > Number(filters.to))) return false;
    if (!tokens.length) return true;
    const fields = [fabric.name, fabric.description, names.get(fabric.categoryId), ...colours, ...(fabric.tags || [])];
    const text = fields.join(' ').toLocaleLowerCase('en-NG');
    return tokens.every((token) => text.includes(token));
  });
  if (filters.sort === 'low' || filters.sort === 'high') {
    const direction = filters.sort === 'low' ? 1 : -1;
    matching.sort((left, right) => (left.priceKobo === null) - (right.priceKobo === null) ||
      direction * ((left.priceKobo || 0) - (right.priceKobo || 0)));
  }
  const pageCount = Math.ceil(matching.length / productsPerPage);
  const currentPage = Math.min(page, Math.max(1, pageCount));
  const offset = (currentPage - 1) * productsPerPage;
  const visible = matching.slice(offset, offset + productsPerPage);
  const enquiry = category ? whatsappLink('Hello D’fauzy Fabrics, I’m interested in your ' + category + ' collection.') : whatsapp;

  function clearFilters() {
    setCategoryId('');
    setSearch('');
    setFilters({ colour: '', occasion: '', stock: '', order: '', from: '', to: '', sort: '' });
    setPage(1);
  }
  const filtersSelected = Object.values(filters).some(Boolean);

  function updateFilter({ target }) {
    setFilters((previous) => ({ ...previous, [target.name]: target.value }));
    setPage(1);
  }

  function goToPage(nextPage) {
    setPage(nextPage);
    heading.current.focus({ preventScroll: true });
    heading.current.scrollIntoView({ block: 'start' });
  }

  return (
    <section className="container shop" id="shop" aria-labelledby="shop-title">
      {collection ? <>
        <PageHeading title={collections[collection].name}>{collections[collection].description}</PageHeading>
        <h2 id="shop-title" className="shop-title" ref={heading} tabIndex="-1">Explore our Fabrics</h2>
      </> : <h2 id="shop-title" className="shop-title" ref={heading} tabIndex="-1">Explore our Fabrics</h2>}
      <div id="collections" className="shop-controls">
        <label className="shop-field" htmlFor="shop-category">
          <span id="shop-category-label">Shop by category</span>
          <span className="category-select">
            <select id="shop-category" aria-labelledby="shop-category-label" value={categoryId} onChange={(event) => {
              setCategoryId(event.target.value);
              setPage(1);
            }}>
              <option value="">All categories</option>
              {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </span>
        </label>
        <label className="shop-field" htmlFor="shop-search">
          <span>Search</span>
          <span className="search-input">
            <Search size={17} aria-hidden="true" />
            <input id="shop-search" type="search" placeholder="Search fabrics" value={search} onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }} />
          </span>
        </label>
      </div>
      <div className="shop-tools">
        <nav aria-label="Fabric collections"><a href="/collections">Collections</a><a href="/collections/new">New arrivals</a><a href="/collections/favourites">Best sellers</a></nav>
        <details className="advanced-filters" open={searchParams.has('filters') ? true : undefined}>
          <summary><SlidersHorizontal size={17} aria-hidden="true" /> Filters <ChevronDown size={16} aria-hidden="true" /></summary>
          <div className="filters-grid">
            <label>Colour <select name="colour" aria-label="Colour" value={filters.colour} onChange={updateFilter}><option value="">Any colour</option>
              {offeredColours.map((colour) => <option key={colour}>{colour}</option>)}</select></label>
            <label>Occasion <select name="occasion" value={filters.occasion} onChange={updateFilter}><option value="">Any occasion</option>
              {occasions.map((occasion) => <option key={occasion}>{occasion}</option>)}</select></label>
            <label>Availability <select name="stock" value={filters.stock} onChange={updateFilter}><option value="">Any availability</option>
              {Object.entries(stockLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label>Order type <select name="order" value={filters.order} onChange={updateFilter}><option value="">Any order type</option>
              {Object.entries(orderLabels).filter(([value]) => value !== 'both').map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label>Minimum price (₦) <input name="from" type="number" min="0" value={filters.from} onChange={updateFilter} /></label>
            <label>Maximum price (₦) <input name="to" type="number" min="0" value={filters.to} onChange={updateFilter} /></label>
            <label>Sort by <select name="sort" value={filters.sort} onChange={updateFilter}><option value="">Newest</option>
              <option value="low">Lowest price</option><option value="high">Highest price</option></select></label>
            {matching.length > 0 && (filtersSelected || category || tokens.length > 0) && <button type="button" className="text-button" onClick={clearFilters}>Clear filters</button>}
          </div>
        </details>
      </div>

      {loading ? (
        <div className="product-grid loading-grid" role="status" aria-label="Loading fabrics">
          {[1, 2, 3].map((item) => <div key={item} aria-hidden="true"><span /><span /></div>)}
        </div>
      ) : visible.length ? (
        <>
          <div className="product-grid">
            {visible.map((fabric, index) => <ProductCard key={fabric.id} fabric={fabric} category={names.get(fabric.categoryId)} eager={index < 3} {...cardProps(fabric)} />)}
          </div>
          {pageCount > 1 && (
            <nav className="shop-pagination" aria-label="Fabric pages">
              <button type="button" className="button button-outline" disabled={currentPage === 1} onClick={() => goToPage(currentPage - 1)}>
                <ChevronLeft size={16} aria-hidden="true" /> Previous
              </button>
              <span>Page {currentPage} of {pageCount}</span>
              <button type="button" className="button button-outline" disabled={currentPage === pageCount} onClick={() => goToPage(currentPage + 1)}>
                Next <ChevronRight size={16} aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      ) : (
        <div className="shop-empty">
          <p>{failed ? 'The catalogue could not load.' : filtersSelected || tokens.length ? 'No fabrics match your search.' : category ? 'No ' + category + ' fabrics are listed yet.' : collection ? 'No fabrics are listed in this collection yet.' : 'No fabrics are listed online yet.'}</p>
          <div className="actions">
            {failed && <button type="button" className="button button-outline" onClick={reload}>Try again</button>}
            {!failed && (category || tokens.length > 0 || filtersSelected) && <button type="button" className="button button-outline" onClick={clearFilters}>Clear filters</button>}
            {collection && <a className="text-link" href="/#shop">Browse all fabrics</a>}
            <a href={enquiry} className="text-link" target="_blank" rel="noreferrer">Ask what’s in stock <ArrowUpRight size={16} /></a>
          </div>
        </div>
      )}
    </section>
  );
}

function QuickOrder({ categories }) {
  function openWhatsApp(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const note = data.get('notes').trim();
    const quantity = data.get('quantity').trim();
    const text = [
      'Hello D’fauzy Fabrics!',
      'Name: ' + data.get('name').trim(),
      'Fabric: ' + data.get('fabric'),
      quantity && 'Quantity: ' + quantity,
      note && 'Notes: ' + note,
      'Please let me know the availability and price. Thank you!',
    ].filter(Boolean).join('\n');
    window.open(whatsappLink(text), '_blank', 'noopener,noreferrer');
  }

  return (
    <form className="enquiry-form" onSubmit={openWhatsApp}>
      <label>Name <input name="name" autoComplete="name" required maxLength="100" /></label>
      <label><span id="enquiry-fabric-label">Fabric</span>
        <select aria-labelledby="enquiry-fabric-label" name="fabric" required defaultValue="">
          <option disabled value="">Choose a category</option>
          {categories.map(({ id, name }) => <option key={id}>{name}</option>)}
          <option>Other fabric</option>
        </select>
      </label>
      <label>Quantity <input name="quantity" placeholder="e.g. 5 yards" maxLength="100" /></label>
      <label>Notes <textarea name="notes" rows="2" maxLength="450" /></label>
      <button type="submit" className="button button-primary">Open WhatsApp <MessageCircle size={17} /></button>
    </form>
  );
}

function Footer({ categories, fabrics }) {
  return (
    <footer className="store-footer" id="contact">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Brand footer />
            <p>Wholesale and retail fabrics from Osogbo, Nigeria.</p>
            <div className="footer-socials">
              {socials.map(({ name, href, Icon }) => (
                <a href={href} key={name} aria-label={name} target="_blank" rel="noreferrer"><Icon size={17} /></a>
              ))}
            </div>
          </div>
          <section id="about">
            <h2>Visit our shop</h2>
            <address><MapPin size={17} aria-hidden="true" /> Opposite Bovas Petrol Station, Lameco, Osogbo, Osun State</address>
            <a className="text-link" href={directions} target="_blank" rel="noreferrer">Get directions <ArrowUpRight size={15} /></a>
          </section>
          <section id="wholesale">
            <h2>Get in touch</h2>
            <a className="text-link" href="tel:+2347015425936"><Phone size={15} aria-hidden="true" /> +234 701 542 5936</a>
            <a className="text-link" href="/wholesale">Request a bulk quote <ArrowUpRight size={15} /></a>
            <a className="footer-email" href="mailto:dfauzyventures@gmail.com">dfauzyventures<wbr />@gmail.com</a>
          </section>
        </div>
        <div className="footer-tools">
          <details className="footer-detail" id="fabric-finder">
            <summary>Fabric finder <ChevronDown size={17} aria-hidden="true" /></summary>
            <FabricFinder fabrics={fabrics} categories={categories} />
            <a className="text-link" href="/fabric-assistant">Ask the fabric assistant <ArrowUpRight size={15} aria-hidden="true" /></a>
          </details>
          <details className="footer-detail" id="order">
            <summary>Quick order <ChevronDown size={17} aria-hidden="true" /></summary>
            <QuickOrder categories={categories} />
          </details>
        </div>
        <div className="footer-page-links">
          <nav aria-label="Customer service">{supportLinks.map(([href, label]) => <a href={href} key={href}>{label}</a>)}</nav>
          <nav aria-label="More from D’Fauzy">
            <a href="/events">Aso-Ebi & events</a><a href="/samples">Fabric samples</a><a href="/international">International enquiries</a>
            <a href="/journal">Fabric journal</a><a href="/experience">Customer stories</a><a href="/saved">Saved fabrics</a><a href="/enquiries">My enquiries</a>
            <a href="/customer-account">Customer account</a><a href="/fabric-assistant">Fabric assistant</a>
            <a href={whatsappLink('Hello D’Fauzy Fabrics. I’d like to ask about opting in to WhatsApp updates.')} target="_blank" rel="noreferrer">WhatsApp updates</a>
          </nav>
        </div>
        <StoreAnalytics />
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} D’fauzy Fabrics</p>
          <p><a href="https://commons.wikimedia.org/wiki/File:Kente_(Batik)_Cloth_in_Market_-_Kumasi_-_Ghana_(4755541241).jpg" target="_blank" rel="noreferrer">Batik photo by Adam Jones</a>
            {' · '}<a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noreferrer">CC BY-SA 2.0</a>
          </p>
        </div>
      </div>
    </footer>
  );
}

function SavedPage({ fabrics, categories, savedIds, cardProps }) {
  const saved = savedIds.map((id) => fabrics.find((item) => item.id === id)).filter(Boolean);
  const recent = readList('recent').map((id) => fabrics.find((item) => item.id === id)).filter(Boolean);
  const names = new Map(categories.map(({ id, name }) => [id, name]));
  const cards = (items) => <div className="product-grid">{items.map((fabric) => (
    <ProductCard key={fabric.id} fabric={fabric} category={names.get(fabric.categoryId)} {...cardProps(fabric)} />))}</div>;
  return <div className="container inside-page"><PageHeading title="Saved fabrics">Keep fabrics for your next order. Your list is saved in this browser.</PageHeading>
    {saved.length ? cards(saved) : <p className="panel">Select the heart on a fabric to save it here.</p>}
    <section className="subsection"><h2>Recently viewed</h2>{recent.length ? cards(recent) : <p>Fabrics you open will appear here.</p>}</section>
  </div>;
}

function StoreMetadata({ fabric, title }) {
  useEffect(() => {
    if (!title) return;
    document.title = title + ' | D’Fauzy Fabrics';
    const summary = fabric?.description || (title + ' at D’Fauzy Fabrics. Browse or enquire through WhatsApp.');
    document.querySelector('meta[name="description"]')?.setAttribute('content', summary);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', storeUrl + (fabric ? productPath(fabric) : path));
    if (!fabric) return;
    const schema = document.createElement('script');
    schema.type = 'application/ld+json';
    const structured = {
      '@context': 'https://schema.org', '@type': 'Product', sku: fabric.id, name: fabric.name, description: summary,
      image: [new URL(fabric.image, storeUrl).href, ...(fabric.details?.photos || [])],
      url: storeUrl + productPath(fabric), brand: { '@type': 'Brand', name: 'D’Fauzy Fabrics' },
    };
    if (fabric.priceKobo != null) {
      structured.offers = { '@type': 'Offer', url: structured.url, priceCurrency: 'NGN', price: (fabric.priceKobo / 100).toFixed(2) };
      const availability = { available: 'InStock', limited: 'LimitedAvailability', preorder: 'PreOrder', out: 'OutOfStock' }[
        unavailable(fabric) ? 'out' : fabric.details?.stock];
      if (availability) structured.offers.availability = 'https://schema.org/' + availability;
    }
    schema.textContent = JSON.stringify(structured);
    document.head.append(schema);
    return () => schema.remove();
  }, [fabric, title]);
  return null;
}

export default function App() {
  const [catalog, setCatalog] = useState({ categories: [], fabrics: [], loading: true });
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [cart, setCart] = useState(readCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartNotice, setCartNotice] = useState('');
  const [savedIds, setSavedIds] = useStoredList('saved');
  const [compareIds, setCompareIds] = useStoredList('compare');
  useEffect(() => { storeCart(cart); }, [cart]);
  useEffect(() => {
    if (!cartNotice) return;
    const timer = setTimeout(() => setCartNotice(''), 3200);
    return () => clearTimeout(timer);
  }, [cartNotice]);
  const cartCount = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);

  function addToCart(fabric, amount = 1, colour = '') {
    if (unavailable(fabric)) return;
    const key = lineKey(fabric.id, colour);
    const total = Object.entries(cart).filter(([id]) => id.split('~')[0] === fabric.id).reduce((sum, [, count]) => sum + count, 0);
    if (fabric.details?.availableQuantity != null && fabric.details.stock !== 'preorder' && total + amount > fabric.details.availableQuantity) {
      setCartNotice('The cart already includes the available quantity.');
      return;
    }
    setCart((previous) => ({ ...previous, [key]: Math.min(1000000, (previous[key] || 0) + amount) }));
    setCartNotice(fabric.name + ' added to cart.');
  }

  function toggleSaved(id) {
    setSavedIds((previous) => previous.includes(id) ? previous.filter((key) => key !== id) : [...previous, id]);
  }

  function toggleCompare(id) {
    const existing = compareIds.filter((key) => catalog.fabrics.some((fabric) => fabric.id === key));
    if (existing.includes(id)) setCompareIds(existing.filter((key) => key !== id));
    else if (existing.length < 3) setCompareIds([...existing, id]);
    else setCartNotice('Compare up to three fabrics. Remove one from your comparison to add another.');
  }

  function cardProps(fabric) {
    return { addToCart, saved: savedIds.includes(fabric.id), compared: compareIds.includes(fabric.id),
      onSave: toggleSaved, onCompare: toggleCompare };
  }

  function setQuantity(id, quantity) {
    setCart((previous) => {
      const updated = { ...previous };
      if (quantity === 0) delete updated[id];
      else if (Number.isSafeInteger(quantity) && quantity > 0 && quantity <= 1000000) updated[id] = quantity;
      return updated;
    });
  }
  useEffect(() => {
    const request = new AbortController();
    catalogRequest({ signal: request.signal }).then(setCatalog).catch((error) => {
      if (error.name === 'AbortError') return;
      setFailed(true);
      setCatalog({ categories: [], fabrics: [] });
    });
    return () => request.abort();
  }, [attempt]);

  function reload() {
    setFailed(false);
    setCatalog({ categories: [], fabrics: [], loading: true });
    setAttempt((number) => number + 1);
  }

  const product = productId && catalog.fabrics.find(({ id }) => id === productId);
  const title = product?.name || collections[collection]?.name || (isAccount ? 'Customer account' : isAssistant ? 'Fabric assistant' : infoPageTitle(path)) ||
    (productId && !catalog.loading ? 'Fabric unavailable' : '');
  const categoryName = product && catalog.categories.find(({ id }) => id === product.categoryId)?.name;

  return (
    <div id="top">
      <StoreMetadata fabric={product} title={title} />
      <a className="skip-link" href="#main">Skip to content</a>
      <Navigation cartCount={cartCount} openCart={() => { setCartOpen(true); setCartNotice(''); }} />
      {cartNotice && <div className="cart-notice" role="status">{cartNotice}</div>}
      <main id="main">
        {path === '/' && <><StoreIntro /><TradeEnquiry /></>}
        {isCatalogue && <FabricCatalog catalog={catalog} failed={failed} reload={reload} cardProps={cardProps} />}
        {productId && (product ? <ProductPage key={product.id} fabric={product} category={categoryName}
          related={catalog.fabrics.filter((item) => item.id !== product.id && item.categoryId === product.categoryId && !unavailable(item)).slice(0, 3)}
          saved={savedIds.includes(product.id)} onSave={toggleSaved} onAdd={addToCart} />
          : <div className="container inside-page"><PageHeading title={catalog.loading ? 'Loading fabric…' : 'Fabric unavailable'}>
            {failed ? 'The catalogue could not load.' : !catalog.loading ? 'This fabric is no longer in the catalogue.' : ''}
          </PageHeading>{failed && <button className="button button-outline" type="button" onClick={reload}>Try again</button>}</div>)}
        {path === '/saved' && <SavedPage fabrics={catalog.fabrics} categories={catalog.categories} savedIds={savedIds} cardProps={cardProps} />}
        {path === '/compare' && <ComparePage fabrics={compareIds.map((id) => catalog.fabrics.find((fabric) => fabric.id === id)).filter(Boolean)}
          onRemove={(id) => setCompareIds((previous) => previous.filter((key) => key !== id))} />}
        {(isAccount || isAssistant) && <Suspense fallback={<p className="container inside-page" role="status">Loading…</p>}>
          {isAccount ? <CustomerAccount /> : <FabricAssistant />}
        </Suspense>}
        {!isCatalogue && !productId && !isAccount && !isAssistant && path !== '/saved' && path !== '/compare' &&
          <StoreInfo path={path} fabrics={catalog.fabrics} search={searchParams} />}
      </main>
      <Footer categories={catalog.categories} fabrics={catalog.fabrics} />
      {cartOpen && <Cart quantities={cart} setQuantity={setQuantity} initialFabrics={catalog.fabrics} onClose={() => setCartOpen(false)} />}
    </div>
  );
}
