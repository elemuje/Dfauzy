import { useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Facebook, Instagram, MapPin, MessageCircle, Music2, Phone, Search, ShoppingBag } from 'lucide-react';
import Cart, { readCart, storeCart } from './Cart.jsx';
import FabricFinder from './FabricFinder.jsx';
import { catalogRequest, formatPrice, whatsappLink, whatsappProductLink } from './catalog.js';

const brand = '/images/dfauzy-logo.webp';
const whatsapp = whatsappLink('Hello D’fauzy Fabrics, I’m interested in your fabrics.');
const wholesale = whatsappLink('Hello D’fauzy Fabrics, I’d like to enquire about wholesale fabrics.');
const tradeEnquiry = whatsappLink(
  'Hello D’fauzy Fabrics, I’m looking for a fabric supplier for my business. Could you share your options for wholesale orders, reselling, and dropshipping?'
);
const productsPerPage = 50;
const directions = 'https://www.google.com/maps/search/?api=1&query=Bovas%20Petrol%20Station%20Lameco%20Osogbo';
const socials = [
  { name: 'Facebook', href: 'https://www.facebook.com/DFauzyFabrics', Icon: Facebook },
  { name: 'Instagram', href: 'https://instagram.com/dfauzyfabrics', Icon: Instagram },
  { name: 'TikTok', href: 'https://www.tiktok.com/@dfauzy_fabrics', Icon: Music2 },
];

function Brand({ footer = false }) {
  return (
    <a href="#top" className={'brand' + (footer ? ' footer-brand' : '')}>
      <img src={brand} alt="D’Fauzy Ventures" width="615" height="194" />
    </a>
  );
}

function Navigation({ cartCount, openCart }) {
  return (
    <header className="store-header">
      <nav className="container navigation" aria-label="Main navigation">
        <Brand />
        <div className="nav-links">
          <a className="nav-catalogue" href="#shop">Explore fabrics</a>
          <a className="button nav-whatsapp" href={whatsapp} target="_blank" rel="noreferrer">
            <MessageCircle size={17} aria-hidden="true" /> WhatsApp
          </a>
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
        <p className="eyebrow">Wholesale &amp; retail in Osogbo</p>
        <h1 id="store-title">Welcome to Dfabrics, <em>Fabrics for Everyone for Every Occasions</em></h1>
        <p>Shop Ankara, lace, voile and more.</p>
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
        <p>Wholesale, reselling and dropshipping enquiries.</p>
      </div>
      <a className="button button-primary" href={tradeEnquiry} target="_blank" rel="noreferrer">
        <MessageCircle size={18} aria-hidden="true" /> Enquire on WhatsApp
      </a>
    </section>
  );
}

function ProductCard({ fabric, category, eager, addToCart }) {
  const price = formatPrice(fabric.priceKobo);
  const unit = fabric.unit && fabric.unit !== 'listing' ? ' / ' + fabric.unit : '';
  const productLink = whatsappProductLink(fabric.id);
  const message = 'Hello D’fauzy Fabrics, I’m interested in ' + fabric.name + (category ? ' (' + category + ')' : '') +
    (fabric.priceKobo === null ? '. Could you share the price?' : ', listed at ' + price + unit + '. Is it available?') +
    (productLink ? '\n' + productLink : '');

  return (
    <article className="product-card">
      <div className="product-image">
        <img src={fabric.image} alt={fabric.name} loading={eager ? 'eager' : 'lazy'} decoding="async" width="600" height="480" />
      </div>
      <div className="product-info">
        {category && <p className="product-category">{category}</p>}
        <h3>{fabric.name}</h3>
        {fabric.description && <p className="product-description">{fabric.description}</p>}
        {fabric.tags?.length > 0 && (
          <ul className="product-tags" aria-label="Fabric tags">
            {fabric.tags.map((tag) => <li key={tag}>{tag}</li>)}
          </ul>
        )}
        <div className="product-buy">
          <p className="product-price">{price}{fabric.priceKobo !== null && unit && <span>{unit}</span>}</p>
          <div className="product-actions">
            <button type="button" className="button button-primary product-add" aria-label={'Add ' + fabric.name + ' to cart'} onClick={() => addToCart(fabric)}>
              Add to cart
            </button>
            <a href={whatsappLink(message)} className="button product-enquiry" target="_blank" rel="noreferrer" aria-label={'Enquire about ' + fabric.name + ' on WhatsApp'}>
              <MessageCircle size={17} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}

function FabricCatalog({ catalog, failed, reload, addToCart }) {
  const [categoryId, setCategoryId] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const heading = useRef(null);
  const { categories, fabrics, loading } = catalog;
  const names = new Map(categories.map(({ id, name }) => [id, name]));
  const category = names.get(categoryId);
  const tokens = search.trim().toLocaleLowerCase('en-NG').split(/\s+/).filter(Boolean);
  const matching = fabrics.filter((fabric) => {
    if (category && fabric.categoryId !== categoryId) return false;
    if (!tokens.length) return true;
    const fields = [fabric.name, fabric.description, names.get(fabric.categoryId), ...(fabric.tags || [])];
    const text = fields.join(' ').toLocaleLowerCase('en-NG');
    return tokens.every((token) => text.includes(token));
  });
  const pageCount = Math.ceil(matching.length / productsPerPage);
  const currentPage = Math.min(page, Math.max(1, pageCount));
  const offset = (currentPage - 1) * productsPerPage;
  const visible = matching.slice(offset, offset + productsPerPage);
  const enquiry = category ? whatsappLink('Hello D’fauzy Fabrics, I’m interested in your ' + category + ' collection.') : whatsapp;

  function clearFilters() {
    setCategoryId('');
    setSearch('');
    setPage(1);
  }

  function goToPage(nextPage) {
    setPage(nextPage);
    heading.current.focus({ preventScroll: true });
    heading.current.scrollIntoView({ block: 'start' });
  }

  return (
    <section className="container shop" id="shop" aria-labelledby="shop-title">
      <h2 id="shop-title" className="shop-title" ref={heading} tabIndex="-1">Explore our Fabrics</h2>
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

      {loading ? (
        <div className="product-grid loading-grid" role="status" aria-label="Loading fabrics">
          {[1, 2, 3].map((item) => <div key={item} aria-hidden="true"><span /><span /></div>)}
        </div>
      ) : visible.length ? (
        <>
          <div className="product-grid">
            {visible.map((fabric, index) => <ProductCard key={fabric.id} fabric={fabric} category={names.get(fabric.categoryId)} eager={index < 3} addToCart={addToCart} />)}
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
          <p>{failed ? 'The catalogue could not load.' : tokens.length ? 'No fabrics match your search.' : category ? 'No ' + category + ' fabrics are listed yet.' : 'No fabrics are listed online yet.'}</p>
          <div className="actions">
            {failed && <button type="button" className="button button-outline" onClick={reload}>Try again</button>}
            {!failed && (category || tokens.length > 0) && <button type="button" className="button button-outline" onClick={clearFilters}>Clear filters</button>}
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

function Footer({ categories }) {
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
            <a className="text-link" href={wholesale} target="_blank" rel="noreferrer">Request a bulk quote <ArrowUpRight size={15} /></a>
            <a className="footer-email" href="mailto:dfauzyventures@gmail.com">dfauzyventures<wbr />@gmail.com</a>
          </section>
        </div>
        <div className="footer-tools">
          <details className="footer-detail" id="fabric-finder">
            <summary>Fabric finder <ChevronDown size={17} aria-hidden="true" /></summary>
            <FabricFinder />
          </details>
          <details className="footer-detail" id="order">
            <summary>Quick order <ChevronDown size={17} aria-hidden="true" /></summary>
            <QuickOrder categories={categories} />
          </details>
        </div>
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

export default function App() {
  const [catalog, setCatalog] = useState({ categories: [], fabrics: [], loading: true });
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [cart, setCart] = useState(readCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartNotice, setCartNotice] = useState('');
  useEffect(() => { storeCart(cart); }, [cart]);
  useEffect(() => {
    if (!cartNotice) return;
    const timer = setTimeout(() => setCartNotice(''), 3200);
    return () => clearTimeout(timer);
  }, [cartNotice, cart]);
  const cartCount = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);

  function addToCart(fabric) {
    setCart((previous) => ({ ...previous, [fabric.id]: (previous[fabric.id] || 0) + 1 }));
    setCartNotice(fabric.name + ' added to cart.');
  }

  function setQuantity(id, quantity) {
    setCart((previous) => {
      const updated = { ...previous };
      if (quantity === 0) delete updated[id];
      else if (Number.isSafeInteger(quantity) && quantity > 0) updated[id] = quantity;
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

  return (
    <div id="top">
      <a className="skip-link" href="#main">Skip to content</a>
      <Navigation cartCount={cartCount} openCart={() => { setCartOpen(true); setCartNotice(''); }} />
      {cartNotice && <div className="cart-notice" role="status">{cartNotice}</div>}
      <main id="main">
        <StoreIntro />
        <TradeEnquiry />
        <FabricCatalog catalog={catalog} failed={failed} reload={reload} addToCart={addToCart} />
      </main>
      <Footer categories={catalog.categories} />
      {cartOpen && <Cart quantities={cart} setQuantity={setQuantity} initialFabrics={catalog.fabrics} onClose={() => setCartOpen(false)} />}
    </div>
  );
}
