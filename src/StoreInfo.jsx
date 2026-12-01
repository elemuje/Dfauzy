import { useState } from 'react';
import { ArrowUpRight, Globe2, MapPin, MessageCircle } from 'lucide-react';
import { whatsappLink } from './catalog.js';
import { browsingColours, collections, productPath } from '../shared/store.js';
import { newReference, readList, recordEnquiry, writeList } from './store-preferences.js';

export const address = 'Opposite Bovas Petrol Station, Lameco, Osogbo, Osun State, Nigeria';
export const directions = 'https://www.google.com/maps/search/?api=1&query=Bovas%20Petrol%20Station%20Lameco%20Osogbo';
export const contactEmail = 'dfauzyventures@gmail.com';
export const contactPhone = '+234 701 542 5936';
const chat = whatsappLink('Hello D’Fauzy Fabrics, I would like some help with an order.');
const newsletter = whatsappLink('Hello D’Fauzy Fabrics. Please let me know how to opt in to WhatsApp updates about new fabrics and collections.');

const businessPages = {
  '/wholesale': {
    title: 'Wholesale & bulk supply',
    intro: 'For retailers, resellers, designers, boutiques and buyers sourcing fabrics in bulk in Nigeria or abroad.',
    subject: 'Wholesale quote',
    options: ['Bulk purchase', 'Retailer or boutique partnership', 'Designer supply', 'Reseller registration', 'Dropshipping', 'International wholesale'],
    questions: [['What should I include?', 'Tell us the fabric, estimated quantity, destination and any deadline.'],
      ['How do I get wholesale pricing?', 'Ask for a quote to confirm current stock, minimums, bulk pricing and delivery for your order.']],
  },
  '/events': {
    title: 'Aso-Ebi & event orders',
    intro: 'Request coordinated fabrics for your wedding, celebration or group. Tell us your colours, guest count and date.',
    subject: 'Aso-Ebi & event quote',
    options: ['Wedding or Aso-Ebi', 'Celebration', 'Group or uniform order', 'Other event'],
    questions: [['Can I match fabrics and accessories?', 'Tell us your colours and ask about coordinating fabrics, headties or accessories. Availability is confirmed with your quote.'],
      ['How many yards should I order?', 'Share the number of guests and the yardage you plan to allocate per person. We can confirm the quantities available.']],
  },
  '/samples': {
    title: 'Fabric sample requests',
    intro: 'Ask about a physical sample or request more close-up photos before placing a larger order.',
    subject: 'Fabric sample request',
    options: ['Physical sample', 'Close-up photos or video'],
    questions: [['Is a physical sample available?', 'Send the fabric name or product link so we can confirm availability, any sample charges and delivery options.']],
  },
  '/international': {
    title: 'International enquiries',
    intro: 'Buying from outside Nigeria? Share your destination and order details for a shipping and payment quote.',
    subject: 'International order quote',
    options: ['Retail order', 'Wholesale order', 'Event or group order', 'Sample request'],
    questions: [['How much will shipping cost?', 'Send your country, city or postcode and order quantity. Ask the shop to confirm service to your destination, estimated timing, charges and applicable duties.'],
      ['Which currency will I pay in?', 'Catalogue prices are in Nigerian naira. Other currencies shown on the website are estimates. Confirm the payment currency and accepted method with the shop before paying.']],
  },
};

const supportPages = {
  '/about': { title: 'About D’Fauzy Fabrics', intro: 'D’Fauzy Fabrics is a Nigerian wholesale and retail fabric supplier.', sections: [
    ['Fabrics for every occasion', 'Explore Ankara, lace, Swiss voile and more for everyday looks, celebrations and coordinated group orders.'],
    ['Shop in person or from anywhere in Nigeria', 'Visit our shop in Osogbo or let us know your delivery destination when you order. Retail customers, designers and wholesale buyers can all enquire through WhatsApp.'],
  ] },
  '/delivery': { title: 'Shipping & delivery', intro: 'We take nationwide delivery enquiries and can confirm pickup from our Osogbo shop.', sections: [
    ['Delivery in Nigeria', 'Include your city and state when ordering. We’ll confirm the delivery options, estimated timing and cost with your order.'],
    ['International delivery', 'Share your country, city or postcode and the fabric quantity. Ask for the estimated transit time, shipping price and whether duties or handling charges may apply.'],
    ['Pickup', address + '. Confirm pickup arrangements and the collection time with the shop before travelling.'],
  ] },
  '/returns': { title: 'Returns & refunds', intro: 'Ask for the return and exchange terms that apply to your order before paying.', sections: [
    ['Before ordering', 'Confirm the pattern, colour, measurements and price. Ask specifically about cut-to-length fabric, special orders and return shipping.'],
    ['If there is a problem', 'Contact the shop on WhatsApp with your order reference, a description and photos of the fabric or package. The shop will confirm the options for your order.'],
  ] },
  '/payment': { title: 'Payment information', intro: 'Orders and payment instructions are confirmed directly with D’Fauzy Fabrics on WhatsApp.', sections: [
    ['Before you pay', 'Confirm stock, selling units, shipping, the final amount and the payment method using the WhatsApp number linked from this website.'],
    ['Currency', 'Listed prices are in Nigerian naira. Any other currency on the site is an estimate. Ask the shop which currencies and payment methods it accepts for your order.'],
  ] },
  '/privacy': { title: 'Privacy information', intro: 'How this storefront handles information used to browse and make enquiries.', sections: [
    ['On your device', 'The site stores your cart, saved fabrics, recent views, comparison list and prepared enquiry references in your browser. You can clear these in your browser settings.'],
    ['When you contact us', 'Enquiry forms prepare a WhatsApp message. WhatsApp receives the information you enter when you open that message there. The shop receives it when you send it. WhatsApp applies its own privacy terms.'],
    ['Customer sign-in', 'When customer accounts are enabled, Google Firebase handles sign-in, email verification, and password reset. Choosing Continue with Google shares the account information needed to sign you in.'],
    ['Fabric assistant', 'The assistant uses your question and the previous question in the conversation to search the catalogue. It may send this text to our AI provider to generate a response.'],
    ['Optional analytics', 'If Google Analytics is available, you can choose whether to allow it in the footer. The site loads it only after you agree, and you can turn it off there.'],
    ['Questions and requests', 'Contact ' + contactEmail + ' to ask about information you have shared with the shop. Linked third-party sites and media apply their own privacy terms.'],
  ] },
  '/terms': { title: 'Order terms', intro: 'The catalogue helps you browse fabrics and prepare an order enquiry.', sections: [
    ['Ordering', 'Confirm stock, chosen colours, quantity, price and delivery with the shop before sending payment. An enquiry begins a conversation with the shop.'],
    ['Product information', 'Check measurements and selling units before ordering. Fabric colours can look different on different screens. Request a close-up or sample if colour matching is important.'],
    ['Your order', 'Ask the shop to confirm the order-specific payment, collection, delivery, exchange and return terms in writing.'],
  ] },
  '/faq': { title: 'Frequently asked questions', sections: [
    ['How do I order?', 'Choose your fabric, add it to your cart and send the prepared order via WhatsApp. The shop confirms the details and total.'],
    ['Can I buy in bulk?', 'Yes. Use the wholesale or Aso-Ebi form to ask about minimums, availability and pricing for your request.'],
    ['How do I know how much fabric I’m buying?', 'Check the selling unit on the fabric page. Ask the shop to confirm any measurements or minimums that are absent from the listing.'],
    ['Can I order from another state or country?', 'We take nationwide delivery enquiries. For international orders, share your destination so the shop can confirm eligibility and costs.'],
    ['Can I check the colour first?', 'Open the fabric photos for a closer look or request more images or a sample. The shop will confirm which options are available.'],
  ] },
};

export const supportLinks = [
  ['/contact', 'Contact'], ['/about', 'About us'], ['/delivery', 'Shipping & delivery'], ['/returns', 'Returns & refunds'],
  ['/payment', 'Payments'], ['/faq', 'FAQs'], ['/privacy', 'Privacy'], ['/terms', 'Order terms'],
];

export function infoPageTitle(path) {
  return businessPages[path]?.title || supportPages[path]?.title || {
    '/contact': 'Contact D’Fauzy Fabrics', '/collections': 'Collections', '/journal': 'Fabric journal',
    '/experience': 'The D’Fauzy Experience', '/enquiries': 'My enquiries', '/saved': 'Saved fabrics', '/compare': 'Compare fabrics',
  }[path];
}

export function PageHeading({ title, children }) {
  return <header className="page-heading"><a className="text-link page-back" href="/#shop">← Explore fabrics</a>
    <h1>{title}</h1>{children && <p>{children}</p>}</header>;
}

function HelpLink() {
  return <a className="button button-primary" href={chat} target="_blank" rel="noreferrer"><MessageCircle size={17} aria-hidden="true" /> Chat on WhatsApp</a>;
}

function Business({ page, path, product }) {
  function openWhatsApp(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const reference = newReference();
    const fullMessage = ['Hello D’Fauzy Fabrics, I’d like to make an enquiry.', 'Reference: ' + reference,
      ...Array.from(data, ([label, value]) => value.trim() && (label + ': ' + value.trim())).filter(Boolean)].join('\n');
    recordEnquiry(reference, page.subject);
    window.open(whatsappLink(fullMessage), '_blank', 'noopener,noreferrer');
    setPrepared(reference);
  }
  const [prepared, setPrepared] = useState('');

  return <div className="container inside-page">
    <PageHeading title={page.title}>{page.intro}</PageHeading>
    <div className="business-grid">
      <form className="panel editor-form" onSubmit={openWhatsApp}>
        <div className="field-row">
          <label>Name or business <input name="Name" autoComplete="name" maxLength={100} required /></label>
          <label>Enquiry type <select name="Enquiry" required>{page.options.map((option) => <option key={option}>{option}</option>)}</select></label>
        </div>
        <label>Fabric names or links <input name="Fabrics" defaultValue={product || ''} maxLength={300} required /></label>
        <div className="field-row">
          <label>{path === '/events' ? 'Number of guests' : 'Quantity or yardage'}
            <input name={path === '/events' ? 'Guests' : 'Quantity'} maxLength={50} placeholder={path === '/events' ? 'e.g. 100 guests' : 'e.g. 25 yards'} required={path === '/events'} />
          </label>
          <label>Delivery destination <input name="Destination" maxLength={100} placeholder="City, state or country" required={path === '/international'} /></label>
        </div>
        {path === '/events' && <div className="field-row">
          <label>Event date <input name="Event date" type="date" /></label>
          <label>Preferred colours <input name="Colours" maxLength={100} placeholder="e.g. champagne and wine" /></label>
        </div>}
        <label>Notes <textarea name="Notes" maxLength={450} rows={3} /></label>
        <div><button className="button button-primary" type="submit"><MessageCircle size={17} aria-hidden="true" /> Prepare WhatsApp enquiry</button></div>
        {prepared && <p role="status">Reference {prepared}. Send the prepared message in WhatsApp. <a className="text-link" href="/enquiries">My enquiries</a></p>}
      </form>
      <aside className="panel page-aside">{page.questions.map(([question, answer]) => <section key={question}><h2>{question}</h2><p>{answer}</p></section>)}
        {path !== '/international' && <a className="text-link" href="/international"><Globe2 size={16} aria-hidden="true" /> International enquiries</a>}
      </aside>
    </div>
  </div>;
}

function Enquiries() {
  const [records, setRecords] = useState(() => readList('enquiries').filter((item) => item?.reference && item.subject));
  return <div className="container inside-page"><PageHeading title="My enquiries">Keep the reference for each message you prepare and use it to follow up with the shop.</PageHeading>
    {records.length ? <div className="panel">
      <ul className="enquiry-records">{records.map(({ subject, reference, date }) => <li key={reference}>
        <div><strong>{subject}</strong><p>{reference} · {new Intl.DateTimeFormat('en-NG').format(new Date(date))}</p></div>
        <a className="text-link" href={whatsappLink('Hello D’Fauzy Fabrics, please can I follow up on enquiry ' + reference + '?')} target="_blank" rel="noreferrer">Follow up on WhatsApp</a>
      </li>)}</ul>
      <button className="text-button" type="button" onClick={() => { writeList('enquiries', []); setRecords([]); }}>Clear this device’s history</button>
    </div> : <p className="panel">Your prepared enquiries will appear here on this device.</p>}
  </div>;
}

const articles = [
  ['How to choose fabric for Aso-Ebi', 'Agree on a colour and the yardage per guest before choosing a print. View close-ups in natural lighting, then confirm how much of the same design is available and when it can be delivered.', '/events', 'Plan a group order'],
  ['What to ask when buying lace', 'Look at the edging, embroidery and openness of the weave. Your tailor can help you decide whether it needs lining and what width will work for the design.', '/collections/lace', 'Explore lace'],
  ['Planning yardage for a new outfit', 'Take your pattern and measurements to your tailor. Fabric width, lining, and a print that needs matching can all affect the amount you need.', '/#shop', 'Explore fabrics'],
];

export function Reviews({ reviews }) {
  return <div className="review-grid">{reviews.map(({ name, quote, photo, fabric }, index) => (
    <figure className="panel" key={name + '-' + index}>
      {photo && <img src={photo} referrerPolicy="no-referrer" loading="lazy" alt={'Outfit shared by ' + name} />}
      <blockquote>{quote}</blockquote><figcaption>{name}{fabric && <> · <a className="text-link" href={productPath(fabric)}>{fabric.name}</a></>}</figcaption>
    </figure>
  ))}</div>;
}

export default function StoreInfo({ path, fabrics, search }) {
  if (businessPages[path]) return <Business page={businessPages[path]} path={path} product={search.get('fabric')} />;
  if (path === '/enquiries') return <Enquiries />;
  if (path === '/collections') return <div className="container inside-page">
    <PageHeading title="Collections">Browse by fabric type, occasion or colour.</PageHeading>
    <div className="feature-grid">{Object.entries(collections).map(([key, section]) => <a className="panel feature-link" href={'/collections/' + key} key={key}>
      <h2>{section.name}</h2><p>{section.description}</p><ArrowUpRight size={18} aria-hidden="true" /></a>)}</div>
    <section className="subsection"><h2>Shop by colour</h2><p>Browse colours shown in product photos and listed variants. Confirm your chosen shade when ordering.</p>
      <div className="actions colour-links">{[...new Set(fabrics.flatMap(browsingColours))].sort().map((colour) => (
        <a className="button button-outline" href={'/?filters=1&colour=' + encodeURIComponent(colour) + '#shop'} key={colour}>{colour}</a>
      ))}</div>
    </section>
  </div>;
  if (path === '/journal') return <div className="container inside-page"><PageHeading title="Fabric journal">Practical help choosing fabric for your next project.</PageHeading>
    <div className="feature-grid">{articles.map(([title, body, href, label]) => <article className="panel" key={title}>
      <h2>{title}</h2><p>{body}</p><a className="text-link" href={href}>{label} <ArrowUpRight size={16} aria-hidden="true" /></a></article>)}</div>
  </div>;
  if (path === '/experience') {
    const reviews = fabrics.flatMap((fabric) => (fabric.details?.reviews || []).map((review) => ({ ...review, fabric })));
    return <div className="container inside-page"><PageHeading title="The D’Fauzy Experience">Customer stories and outfits made with D’Fauzy fabrics.</PageHeading>
      {reviews.length ? <Reviews reviews={reviews} /> : <p className="panel">Have an outfit or review to share? Send it to the shop and tell us if we may feature it here.</p>}
      <div className="actions"><a className="button button-primary" href={whatsappLink('Hello D’Fauzy Fabrics, I’d like to share a review or an outfit made with your fabric.')} target="_blank" rel="noreferrer">Share your story</a>
        <a className="button button-outline" href={newsletter} target="_blank" rel="noreferrer">Ask for WhatsApp updates</a></div>
    </div>;
  }
  if (path === '/contact') return <div className="container inside-page"><PageHeading title="Contact D’Fauzy Fabrics">Get help choosing fabrics or confirming an order.</PageHeading>
    <div className="feature-grid"><section className="panel"><h2>Contact the shop</h2><p><a href="tel:+2347015425936">{contactPhone}</a></p><p><a href={'mailto:' + contactEmail}>{contactEmail}</a></p><HelpLink /></section>
      <section className="panel"><h2>Visit our shop</h2><p>{address}</p><a className="text-link" href={directions} target="_blank" rel="noreferrer"><MapPin size={17} aria-hidden="true" /> Get directions</a></section></div>
  </div>;
  const page = supportPages[path];
  return <div className="container inside-page">
    <PageHeading title={page?.title || 'Page not found'}>{page?.intro}</PageHeading>
    {page && <div className="support-content"><div className="panel page-aside">{page.sections.map(([title, body]) => <section key={title}><h2>{title}</h2><p>{body}</p></section>)}<HelpLink /></div>
      <nav className="panel page-aside" aria-label="Customer help"><h2>Customer help</h2>{supportLinks.map(([href, label]) => <a href={href} key={href} className="text-link">{label}</a>)}</nav></div>}
  </div>;
}
