import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Heart, Maximize2, MessageCircle, Share2, ShoppingBag, X } from 'lucide-react';
import { fabricColours, orderLabels, photoVariant, productPath, stockLabels, storeName, storeUrl, unavailable } from '../shared/store.js';
import { formatPrice, request, whatsappLink, whatsappProductLink } from './catalog.js';
import { newReference, readList, recordEnquiry, writeList } from './store-preferences.js';
import { PageHeading, Reviews } from './StoreInfo.jsx';

const displayUnit = (unit) => unit && unit !== 'listing' ? unit : '';

function Measurements({ unit }) {
  const yards = /^(?:(\d+(?:\.\d+)?)\s+)?yards?$/i.exec(unit || '');
  if (!yards) return null;
  const metres = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 2 }).format(Number(yards[1] || 1) * .9144);
  return <> · about {metres} m</>;
}

function CurrencyEstimate({ price }) {
  const [currency, setCurrency] = useState('NGN');
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('');
  useEffect(() => {
    if (currency === 'NGN' || data) return;
    const controller = new AbortController();
    setStatus('Loading currency estimate…');
    request('rates', { signal: controller.signal }).then((result) => { setData(result); setStatus(''); }).catch((error) => {
      if (error.name !== 'AbortError') setStatus('Estimate unavailable. The listed price is in naira.');
    });
    return () => controller.abort();
  }, [currency, data]);
  if (price === null) return null;
  const rate = data?.rates?.[currency];
  return <div className="currency-control">
    <label>Currency estimate <select aria-label="Currency estimate" value={currency} onChange={({ target }) => setCurrency(target.value)}>
      <option value="NGN">NGN</option><option value="USD">USD</option><option value="GBP">GBP</option><option value="EUR">EUR</option>
    </select></label>
    {currency !== 'NGN' && <small role="status">{rate
      ? new Intl.NumberFormat('en-NG', { style: 'currency', currency }).format(price / 100 * rate) + ' estimate' + (data.date ? ' · ' + data.date : '')
      : status} {rate && ' · Confirm payment in WhatsApp.'}</small>}
  </div>;
}

function ProductPhotos({ fabric }) {
  const photos = [fabric.image, ...(fabric.details?.photos || [])].filter(Boolean);
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const zoom = useRef(null);
  const picked = photos[index] || photos[0];
  return <div className="fabric-gallery">
    <button className="fabric-photo" type="button" onClick={() => { setZoomed(true); zoom.current.showModal(); }} aria-label={'Zoom photo of ' + fabric.name}>
      <img src={photoVariant(picked, 640)} alt={fabric.name + (index ? ' · view ' + (index + 1) : '')}
        fetchPriority="high" referrerPolicy="no-referrer" width="640" height="560" />
      <span><Maximize2 size={20} aria-hidden="true" /></span>
    </button>
    {photos.length > 1 && <div className="photo-options" aria-label="Product photos">{photos.map((photo, number) => (
      <button type="button" key={photo + number} aria-pressed={number === index} aria-label={'View photo ' + (number + 1)} onClick={() => setIndex(number)}>
        <img src={photoVariant(photo, 320)} alt="" width="70" height="70" loading="lazy" referrerPolicy="no-referrer" />
      </button>
    ))}</div>}
    <dialog className="photo-zoom" aria-label={'Large photo of ' + fabric.name} ref={zoom} onClose={() => setZoomed(false)}>
      <button type="button" className="cart-icon" onClick={() => zoom.current.close()} aria-label="Close photo"><X size={20} /></button>
      {zoomed && picked && <img src={picked} alt={fabric.name} referrerPolicy="no-referrer" />}
    </dialog>
  </div>;
}

function orderText(fabric, quantity, colour) {
  return ['Hello ' + storeName + ', I’d like to order this fabric.', 'Fabric: ' + fabric.name,
    'Product code: ' + fabric.id, colour && 'Colour: ' + colour,
    'Quantity: ' + quantity + (displayUnit(fabric.unit) ? ' × ' + fabric.unit : ''),
    'Product: ' + storeUrl + productPath(fabric), whatsappProductLink(fabric.id),
    'Please confirm availability, delivery and the final amount.'].filter(Boolean).join('\n');
}

export default function ProductPage({ fabric, category, related, saved, onSave, onAdd }) {
  const details = fabric.details || {};
  const colours = fabricColours(fabric);
  const soldOut = unavailable(fabric);
  const minimum = details.minimum || 1;
  const [colour, setColour] = useState(colours[0] || '');
  const [amount, setAmount] = useState(String(minimum));
  const quantity = Number(amount);
  const maxAmount = details.stock !== 'preorder' && details.availableQuantity != null ? details.availableQuantity : 1000000;
  const validQuantity = Number.isSafeInteger(quantity) && quantity >= minimum && quantity <= maxAmount;
  const unit = displayUnit(fabric.unit);
  const page = storeUrl + productPath(fabric);
  const targeted = new URLSearchParams({ fabric: fabric.name + ' · ' + page });
  const reviews = details.reviews || [];
  useEffect(() => {
    const previous = readList('recent').filter((id) => id !== fabric.id);
    writeList('recent', [fabric.id, ...previous].slice(0, 12));
  }, [fabric.id]);

  function sendOrder(event) {
    event.preventDefault();
    if (!validQuantity || soldOut) return;
    const reference = newReference();
    recordEnquiry(reference, fabric.name);
    window.open(whatsappLink(orderText(fabric, quantity, colour) + '\nReference: ' + reference), '_blank', 'noopener,noreferrer');
  }

  return <div className="container inside-page">
    <div className="product-page-grid">
      <ProductPhotos fabric={fabric} />
      <section className="fabric-details">
        <a className="text-link page-back" href="/#shop">← Explore fabrics</a>
        {category && <p className="eyebrow">{category}</p>}
        <h1>{fabric.name}</h1>
        <p className="detail-price">{formatPrice(fabric.priceKobo)} {unit && fabric.priceKobo !== null && <small>/ {unit}<Measurements unit={unit} /></small>}</p>
        <CurrencyEstimate price={fabric.priceKobo} />
        {fabric.description && <p className="fabric-description">{fabric.description}</p>}
        <dl className="product-specs">
          <div><dt>Product code</dt><dd>{fabric.id}</dd></div>
          <div><dt>Availability</dt><dd>{soldOut ? stockLabels.out : stockLabels[details.stock] || 'Confirm on enquiry'}
            {!soldOut && details.stock !== 'preorder' && details.availableQuantity != null && ' · ' + details.availableQuantity + ' available'}</dd></div>
          {details.composition && <div><dt>Composition</dt><dd>{details.composition}</dd></div>}
          {details.width && <div><dt>Width</dt><dd>{details.width}</dd></div>}
          {unit && <div><dt>Selling unit</dt><dd>{unit}<Measurements unit={unit} /></dd></div>}
          {details.minimum != null && <div><dt>Minimum order</dt><dd>{details.minimum}{unit && ' × ' + unit}</dd></div>}
          {details.orderType && <div><dt>Order type</dt><dd>{orderLabels[details.orderType]}</dd></div>}
          {details.wholesalePriceKobo != null && <div><dt>Wholesale price</dt><dd>{formatPrice(details.wholesalePriceKobo)}{unit && ' / ' + unit}</dd></div>}
          {details.occasions?.length > 0 && <div><dt>Occasions</dt><dd>{details.occasions.join(', ')}</dd></div>}
        </dl>
        {details.video && (/\.(?:mp4|webm)(?:[?#]|$)/i.test(details.video)
          ? <video src={details.video} controls playsInline preload="none" aria-label={'Product video for ' + fabric.name} />
          : <a className="text-link" href={details.video} target="_blank" rel="noreferrer">Watch the fabric video <ArrowUpRight size={16} aria-hidden="true" /></a>)}
        {!soldOut && <form className="fabric-order" onSubmit={sendOrder}>
          <div className="field-row">
            {colours.length > 0 && <label>Colour <select aria-label="Colour" value={colour} onChange={({ target }) => setColour(target.value)}>
              {colours.map((name) => <option key={name}>{name}</option>)}</select></label>}
            <label>Quantity <input type="number" min={minimum} max={maxAmount} required value={amount} onChange={({ target }) => setAmount(target.value)} /></label>
          </div>
          <div className="actions">
            <button className="button button-primary" type="button" disabled={!validQuantity} onClick={() => onAdd(fabric, quantity, colour)}><ShoppingBag size={18} aria-hidden="true" /> Add to cart</button>
            <button className="button button-outline" type="submit" disabled={!validQuantity}><MessageCircle size={18} aria-hidden="true" /> Order on WhatsApp</button>
          </div>
        </form>}
        <div className="fabric-detail-links">
          <button type="button" className="text-button" aria-pressed={saved} onClick={() => onSave(fabric.id)}><Heart size={17} aria-hidden="true" /> {saved ? 'Saved' : 'Save fabric'}</button>
          <a className="text-link" href={'https://wa.me/?text=' + encodeURIComponent(fabric.name + '\n' + page)} target="_blank" rel="noreferrer"><Share2 size={17} aria-hidden="true" /> Share on WhatsApp</a>
          <a className="text-link" href={'/wholesale?' + targeted}>Request wholesale pricing</a>
          <a className="text-link" href={'/samples?' + targeted}>Request a sample</a>
          <a className="text-link" href="/delivery">Shipping & pickup</a>
        </div>
      </section>
    </div>
    <section className="subsection"><h2>Customer reviews</h2>
      {reviews.length ? <Reviews reviews={reviews} /> : <p>Be the first to share your experience with this fabric.</p>}
      <a className="text-link" href={whatsappLink('Hello ' + storeName + ', I would like to share my review of ' + fabric.name + '.\n' + page)} target="_blank" rel="noreferrer">Share a review on WhatsApp</a>
    </section>
    {related.length > 0 && <section className="subsection"><h2>Related fabrics</h2><div className="feature-grid">{related.map((item) => (
      <a className="panel feature-link related-fabric" key={item.id} href={productPath(item)}>
        <img src={photoVariant(item.image, 320)} alt="" width="72" height="72" loading="lazy" />
        <div><strong>{item.name}</strong><p>{formatPrice(item.priceKobo)}</p></div></a>
    ))}</div></section>}
  </div>;
}

export function ComparePage({ fabrics, onRemove }) {
  const fields = [
    ['Price', (item) => formatPrice(item.priceKobo)],
    ['Selling unit', (item) => displayUnit(item.unit) || 'Ask the shop'],
    ['Colours', (item) => fabricColours(item).join(', ') || 'Ask the shop'],
    ['Composition', (item) => item.details?.composition || 'Ask the shop'],
    ['Width', (item) => item.details?.width || 'Ask the shop'],
    ['Availability', (item) => unavailable(item) ? stockLabels.out : stockLabels[item.details?.stock] || 'Confirm on enquiry'],
    ['Minimum', (item) => item.details?.minimum ?? 'Ask the shop'],
  ];
  return <div className="container inside-page"><PageHeading title="Compare fabrics">Compare up to three fabrics from the catalogue.</PageHeading>
    {fabrics.length ? <div className="compare-scroll" tabIndex={0} aria-label="Scrollable fabric comparison"><table>
      <thead><tr><th scope="col">Fabric</th>{fabrics.map((item) => <th scope="col" key={item.id}>
        <a href={productPath(item)} className="text-link">{item.name}</a>
        <button type="button" className="text-button" aria-label={'Remove ' + item.name + ' from comparison'} onClick={() => onRemove(item.id)}>Remove</button>
      </th>)}</tr></thead>
      <tbody>{fields.map(([label, field]) => <tr key={label}><th scope="row">{label}</th>{fabrics.map((item) => <td key={item.id}>{field(item)}</td>)}</tr>)}</tbody>
    </table></div> : <p className="panel">Choose Compare on a fabric card to build your list.</p>}
  </div>;
}
