import { ArrowUpRight, ChevronDown, Facebook, Instagram, Mail, MapPin, MessageCircle, Music2, Phone, Search, ShoppingBag } from 'lucide-react';
import { storeName } from '../shared/store.js';
import FabricFinder from './CatalogueFinder.jsx';
import StoreAnalytics from './StoreAnalytics.jsx';
import StoreBrand from './StoreBrand.jsx';
import { address, contactEmail, contactPhone, directions, supportLinks } from './StoreInfo.jsx';
import { whatsappLink } from './catalog.js';

const socials = [
  { name: 'Facebook', href: 'https://www.facebook.com/DFauzyFabrics', Icon: Facebook },
  { name: 'Instagram', href: 'https://instagram.com/dfauzyfabrics', Icon: Instagram },
  { name: 'TikTok', href: 'https://www.tiktok.com/@dfauzy_fabrics', Icon: Music2 },
];
const shopLinks = [
  ['/#shop', 'Shop fabrics'], ['/collections', 'Collections'], ['/saved', 'Saved fabrics'],
  ['/wholesale', 'Wholesale & bulk supply', 'wholesale'], ['/events', 'Aso-Ebi & events'],
  ['/samples', 'Fabric samples'], ['/international', 'International enquiries'],
];
const companyPaths = new Set(['/about', '/privacy', '/terms']);
const companyLinks = [
  ...supportLinks.filter(([href]) => companyPaths.has(href)),
  ['/journal', 'Fabric journal'], ['/experience', 'Customer stories'],
];
const helpLinks = [
  ...supportLinks.filter(([href]) => !companyPaths.has(href)),
  ['/fabric-assistant', 'Fabric assistant'], ['/enquiries', 'My enquiries'],
];
const updates = whatsappLink('Hello ' + storeName + '. I’d like to ask about opting in to WhatsApp updates.');
const chat = whatsappLink('Hello ' + storeName + ', I would like some help with an order.');

function QuickOrder({ categories }) {
  function openWhatsApp(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const note = data.get('notes').trim();
    const quantity = data.get('quantity').trim();
    const text = [
      'Hello ' + storeName + '!',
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
      <label><span id="footer-order-fabric">Fabric</span><select aria-labelledby="footer-order-fabric" name="fabric" required defaultValue="">
        <option disabled value="">Choose a category</option>
        {categories.map(({ id, name }) => <option key={id}>{name}</option>)}
        <option>Other fabric</option>
      </select></label>
      <label className="footer-order-wide">Quantity <input name="quantity" placeholder="e.g. 5 yards" maxLength="100" /></label>
      <label className="footer-order-wide">Notes <textarea name="notes" rows="2" maxLength="450" /></label>
      <button type="submit" className="button button-primary">Open WhatsApp <MessageCircle size={17} aria-hidden="true" /></button>
    </form>
  );
}

function FooterTool({ id, title, hint, Icon, children }) {
  return (
    <details className="footer-detail" id={id}>
      <summary aria-labelledby={id + '-title'} aria-describedby={id + '-hint'}>
        <span className="footer-tool-icon"><Icon size={21} aria-hidden="true" /></span>
        <span>
          <strong id={id + '-title'}>{title}</strong>
          <small id={id + '-hint'}>{hint}</small>
        </span>
        <ChevronDown className="footer-tool-chevron" size={18} aria-hidden="true" />
      </summary>
      <div className="footer-tool-content">{children}</div>
    </details>
  );
}

function FooterLinks({ links }) {
  return (
    <ul>{links.map(([href, label, id]) => (
      <li key={href}><a href={href} id={id}>{label}</a></li>
    ))}</ul>
  );
}

export default function StoreFooter({ categories, fabrics }) {
  return (
    <footer className="store-footer" id="contact">
      <div className="container">
        <div className="footer-tools">
          <FooterTool id="fabric-finder" title="Fabric finder" hint="Find by occasion or budget" Icon={Search}>
            <FabricFinder fabrics={fabrics} categories={categories} />
            <a className="text-link footer-assistant-link" href="/fabric-assistant">
              Ask the Fabric Assistant <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </FooterTool>
          <FooterTool id="order" title="Quick order" hint="Get a quote on WhatsApp" Icon={ShoppingBag}>
            <QuickOrder categories={categories} />
          </FooterTool>
        </div>

        <div className="footer-grid">
          <div className="footer-identity">
            <StoreBrand footer />
            <p>Wholesale &amp; retail fabrics. Nationwide delivery enquiries.</p>
            <ul className="footer-socials" aria-label="Social media">
              {socials.map(({ name, href, Icon }) => <li key={name}>
                <a href={href} aria-label={name} target="_blank" rel="noreferrer"><Icon size={17} aria-hidden="true" /></a>
              </li>)}
            </ul>
          </div>
          <nav className="footer-nav" aria-labelledby="footer-shop-title">
            <h2 id="footer-shop-title">Shop</h2>
            <FooterLinks links={shopLinks} />
          </nav>
          <nav className="footer-nav" aria-labelledby="footer-help-title">
            <h2 id="footer-help-title">Customer care</h2>
            <FooterLinks links={helpLinks} />
          </nav>
          <section className="footer-visit" id="about" aria-labelledby="footer-visit-title">
            <h2 id="footer-visit-title">Visit our shop</h2>
            <address>
              <div><MapPin size={17} aria-hidden="true" /> <span>{address}</span></div>
              <a className="footer-directions" href={directions} target="_blank" rel="noreferrer">
                Get directions <ArrowUpRight size={15} aria-hidden="true" />
              </a>
              <a href={'tel:' + contactPhone.replaceAll(' ', '')}><Phone size={16} aria-hidden="true" /> {contactPhone}</a>
              <a href={'mailto:' + contactEmail}><Mail size={16} aria-hidden="true" /> Email the shop</a>
            </address>
            <div className="footer-contact-actions">
              <a className="button footer-whatsapp" href={chat} target="_blank" rel="noreferrer">
                <MessageCircle size={18} aria-hidden="true" /> Chat on WhatsApp
              </a>
              <a className="footer-updates" href={updates} target="_blank" rel="noreferrer">WhatsApp updates</a>
            </div>
          </section>
        </div>

        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} {storeName}</p>
          <nav aria-label="About the shop and policies"><FooterLinks links={companyLinks} /></nav>
          <StoreAnalytics />
        </div>
      </div>
    </footer>
  );
}
