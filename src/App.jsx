import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Facebook, Instagram, MapPin, Menu, MessageCircle, Phone, X } from 'lucide-react';
import FabricFinder from './FabricFinder.jsx';
import { catalogRequest, formatPrice, whatsappLink } from './catalog.js';

const brand = '/images/dfauzy-logo.webp';
const whatsapp = whatsappLink('Hello D’fauzy Fabrics, I’m interested in your fabrics.');
const wholesale = whatsappLink('Hello D’fauzy Fabrics, I’d like to enquire about wholesale fabrics.');
const facebook = 'https://www.facebook.com/DFauzyFabrics';
const links = [
  { label: 'Collections', href: '#collections' },
  { label: 'Shop fabrics', href: '#shop' },
  { label: 'Wholesale', href: '#wholesale' },
  { label: 'Our shop', href: '#about' },
];

function Navigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggle = useRef(null);

  function closeOnEscape(event) {
    if (event.key === 'Escape' && menuOpen) {
      setMenuOpen(false);
      toggle.current?.focus();
    }
  }

  return (
    <header className="store-header" onKeyDown={closeOnEscape}>
      <div className="announcement"><span>Wholesale &amp; retail fabrics</span><span className="announcement-dot" aria-hidden="true" /><span>Osogbo, Nigeria</span></div>
      <nav className="container navigation" aria-label="Main navigation">
        <a href="#top" className="brand" onClick={() => setMenuOpen(false)}><img src={brand} alt="D’Fauzy Ventures" width="615" height="194" /></a>
        <button className="menu-toggle" type="button" ref={toggle} aria-expanded={menuOpen} aria-controls="store-menu" aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
        <div id="store-menu" className={'nav-links' + (menuOpen ? ' is-open' : '')}>
          {links.map(({ href, label }) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
          <a className="mobile-whatsapp" href={whatsapp} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>Chat on WhatsApp</a>
        </div>
        <a className="button nav-whatsapp" href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle size={17} /> WhatsApp</a>
      </nav>
    </header>
  );
}

function FabricCatalog({ catalog, failed, categoryId, setCategoryId, shopHeading }) {
  const { categories, fabrics } = catalog;
  const category = categories.find((item) => item.id === categoryId);
  const visible = category ? fabrics.filter((fabric) => fabric.categoryId === category.id) : fabrics;
  const enquiry = category ? whatsappLink('Hello D’fauzy Fabrics, I’m interested in your ' + category.name + ' collection.') : whatsapp;

  return (
    <section className="shop section-space" id="shop" aria-labelledby="shop-title">
      <div className="container">
        <div className="section-heading shop-heading">
          <div>
            <p className="eyebrow">The catalogue</p>
            <h2 id="shop-title" tabIndex="-1" ref={shopHeading}>Shop fabrics</h2>
          </div>
          {categories.length > 0 && (
            <label className="shop-filter">
              <span id="shop-category-label">Category</span>
              <select aria-labelledby="shop-category-label" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                <option value="">All categories</option>
                {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
          )}
        </div>
        {visible.length ? (
          <div className="product-grid">
            {visible.map((fabric) => {
              const group = categories.find((item) => item.id === fabric.categoryId);
              const price = formatPrice(fabric.priceKobo);
              const message = 'Hello D’fauzy Fabrics, I’m interested in ' + fabric.name + (group ? ' (' + group.name + ')' : '') +
                (fabric.priceKobo === null ? '. Could you share the price?' : ', listed at ' + price + ' / ' + fabric.unit + '. Is it available?');
              return (
                <article key={fabric.id} className="product-card">
                  <img src={fabric.image} alt={fabric.name} loading="lazy" width="600" height="530" />
                  <div className="product-info">
                    <p className="eyebrow">{group?.name}</p>
                    <h3>{fabric.name}</h3>
                    {fabric.tags?.length > 0 && (
                      <ul className="product-tags" aria-label="Fabric tags">
                        {fabric.tags.map((tag) => <li key={tag}>{tag}</li>)}
                      </ul>
                    )}
                    {fabric.description && <p className="product-description">{fabric.description}</p>}
                    <p className="product-price">{price}{fabric.priceKobo !== null && <span> / {fabric.unit}</span>}</p>
                    <a href={whatsappLink(message)} className="text-link" target="_blank" rel="noreferrer" aria-label={'Enquire about ' + fabric.name + ' on WhatsApp'}>
                      Enquire on WhatsApp <ArrowUpRight size={16} />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="shop-empty" aria-live="polite">
            <p>{failed ? 'The catalogue is temporarily unavailable.' : catalog.loading ? 'Loading fabrics…' : category ? 'No ' + category.name + ' fabrics are listed online yet.' : 'No fabrics are listed online yet.'}</p>
            {!catalog.loading && <a href={enquiry} className="text-link" target="_blank" rel="noreferrer">Ask what’s in stock <ArrowUpRight size={17} /></a>}
          </div>
        )}
      </div>
    </section>
  );
}

function Enquiry({ categories }) {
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
    <section id="order" className="container section-space enquiry">
      <div>
        <p className="eyebrow">Quick order</p>
        <h2>Place an enquiry</h2>
        <p>Tell us what you’re looking for. We’ll open WhatsApp with your details ready to send.</p>
      </div>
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
    </section>
  );
}

function Footer() {
  return (
    <footer className="store-footer" id="contact">
      <div className="container">
        <div className="footer-grid">
          <div>
            <a href="#top" className="brand footer-brand"><img src={brand} alt="D’Fauzy Ventures" width="615" height="194" /></a>
            <p>Wholesale and retail fabrics from Osogbo, Nigeria.</p>
          </div>
          <div>
            <h3>Explore</h3>
            <a href="#collections">Collections</a>
            <a href="#fabric-finder">Fabric finder</a>
            <a href="#order">Quick order</a>
            <a href="/admin">Admin dashboard</a>
          </div>
          <div>
            <h3>Get in touch</h3>
            <a href="tel:+2347015425936">+234 701 542 5936</a>
            <a href="mailto:dfauzyventures@gmail.com">dfauzyventures@gmail.com</a>
            <a href={whatsapp} target="_blank" rel="noreferrer">Chat on WhatsApp <ArrowUpRight size={14} /></a>
          </div>
          <div>
            <h3>Follow D’fauzy</h3>
            <a href={facebook} target="_blank" rel="noreferrer"><Facebook size={15} /> Facebook</a>
            <a href="https://www.tiktok.com/@dfauzy_fabrics" target="_blank" rel="noreferrer">TikTok <ArrowUpRight size={14} /></a>
            <a href="https://instagram.com/dfauzyfabrics" target="_blank" rel="noreferrer"><Instagram size={15} /> Instagram</a>
          </div>
        </div>
        <p className="footer-bottom">© {new Date().getFullYear()} D’fauzy Fabrics</p>
      </div>
    </footer>
  );
}

export default function App() {
  const [catalog, setCatalog] = useState({ categories: [], fabrics: [], loading: true });
  const [failed, setFailed] = useState(false);
  const [categoryId, setCategoryId] = useState('');
  const shopHeading = useRef(null);
  useEffect(() => {
    const request = new AbortController();
    catalogRequest({ signal: request.signal }).then(setCatalog).catch((error) => {
      if (error.name === 'AbortError') return;
      setFailed(true);
      setCatalog({ categories: [], fabrics: [] });
    });
    return () => request.abort();
  }, []);

  function showCategory(id) {
    setCategoryId(id);
    shopHeading.current?.focus({ preventScroll: true });
  }

  return (
    <div id="top">
      <a className="skip-link" href="#main">Skip to content</a>
      <Navigation />
      <main id="main">
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow">D’fauzy Fabrics</p>
              <h1>Premium fabrics.<br /><em>Timeless elegance.</em></h1>
              <p>Discover colourful Ankara, occasion fabrics and everyday favourites. Shop by the piece or source in bulk from our Osogbo fabric store.</p>
              <div className="actions">
                <a className="button button-primary" href="#collections">Explore the collections <ArrowDown size={17} /></a>
                <a className="button button-outline" href="#wholesale">Shop wholesale <ArrowUpRight size={17} /></a>
              </div>
            </div>
            <figure className="hero-photo">
              <picture>
                <source media="(max-width: 760px)" srcSet="/images/west-african-fabrics-mobile.webp" />
                <img src="/images/west-african-fabrics.webp" alt="Rows of folded West African batik fabrics with colourful geometric and floral designs" width="1200" height="1260" fetchPriority="high" />
              </picture>
              <figcaption>
                <a href="https://commons.wikimedia.org/wiki/File:Kente_(Batik)_Cloth_in_Market_-_Kumasi_-_Ghana_(4755541241).jpg" target="_blank" rel="noreferrer">Photo by Adam Jones</a>
                <span aria-hidden="true">·</span>
                <a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noreferrer">CC BY-SA 2.0</a>
              </figcaption>
            </figure>
          </div>
        </section>
        <section className="container section-space collections" id="collections">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Browse the collections</p>
              <h2>Shop by category</h2>
            </div>
            <p>Find a fabric for the occasion or stock up for your business.</p>
          </div>
          {catalog.categories.length ? (
            <div className="category-grid">
              {catalog.categories.map(({ id, name, description }) => (
                <a className="category-card" key={id} href="#shop" onClick={() => showCategory(id)}>
                  <div><h3>{name}</h3>{description && <p>{description}</p>}</div>
                  <ArrowUpRight size={19} aria-hidden="true" />
                </a>
              ))}
            </div>
          ) : <p aria-live="polite">{catalog.loading ? 'Loading collections…' : 'Collections are temporarily unavailable.'}</p>}
        </section>
        <FabricCatalog {...{ catalog, failed, categoryId, setCategoryId, shopHeading }} />
        <section id="wholesale" className="wholesale">
          <div className="container wholesale-inner">
            <div>
              <p className="eyebrow">For resellers &amp; bulk buyers</p>
              <h2>Source fabrics wholesale</h2>
              <p>Tell us which fabrics you need and the quantities you’re looking for. We’ll confirm availability and discuss pricing with you.</p>
            </div>
            <a className="button button-light" href={wholesale} target="_blank" rel="noreferrer">Request a bulk quote <ArrowUpRight size={18} /></a>
          </div>
        </section>
        <section id="about" className="container section-space about">
          <div>
            <p className="eyebrow">Visit our shop</p>
            <h2>Find us in Osogbo</h2>
            <p>Founded by Alhaja Folake Fauziat Olaniyan, D’fauzy Fabrics supplies materials for personal projects, occasions, and businesses.</p>
          </div>
          <div className="shop-address">
            <address><MapPin size={19} /> Opposite Bovas Petrol Station, Lameco, Osogbo, Osun State</address>
            <div className="actions">
              <a className="text-link" href="https://www.google.com/maps/search/?api=1&query=Bovas%20Petrol%20Station%20Lameco%20Osogbo" target="_blank" rel="noreferrer">Get directions <ArrowUpRight size={17} /></a>
              <a className="text-link" href="tel:+2347015425936"><Phone size={17} /> Call the shop</a>
            </div>
          </div>
        </section>
        <FabricFinder />
        <Enquiry categories={catalog.categories} />
      </main>
      <Footer />
    </div>
  );
}
