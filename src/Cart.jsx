import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { catalogRequest, formatPrice, whatsappLink, whatsappProductLink } from './catalog.js';
import { fabricColours, productPath, storeName, storeUrl, unavailable } from '../shared/store.js';
import { newReference, recordEnquiry } from './store-preferences.js';

const storageKey = 'dfauzy-cart';

export function lineKey(id, colour) {
  return colour ? id + '~' + encodeURIComponent(colour) : id;
}

function readLine(key) {
  const match = /^([a-z0-9-]{1,64})(?:~(.{1,360}))?$/.exec(key);
  if (!match) return null;
  try {
    const colour = match[2] ? decodeURIComponent(match[2]) : '';
    return colour.length <= 30 ? { id: match[1], colour } : null;
  } catch { return null; }
}

export function readCart() {
  try {
    const entries = Object.entries(JSON.parse(localStorage.getItem(storageKey) || '{}'));
    return Object.fromEntries(entries.filter(([id, quantity]) =>
      readLine(id) && Number.isSafeInteger(quantity) && quantity > 0 && quantity <= 1000000));
  } catch {
    return {};
  }
}

export function storeCart(cart) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(cart));
  } catch {
    // The cart remains usable for the current visit when storage is unavailable.
  }
}

function orderMessage(lines, subtotal, includesUnpriced, reference) {
  const items = lines.map(({ fabric, quantity, colour }, index) => {
    const unit = fabric.unit && fabric.unit !== 'listing' ? ' (' + fabric.unit + ')' : '';
    const price = fabric.priceKobo === null ? 'price on request' : formatPrice(fabric.priceKobo * quantity);
    const productLink = whatsappProductLink(fabric.id);
    return (index + 1) + '. ' + fabric.name + unit + ' × ' + quantity + ' — ' + price +
      (colour ? ' · ' + colour : '') + '\n' + storeUrl + productPath(fabric) + (productLink ? '\n' + productLink : '');
  });
  const hasPrice = lines.some(({ fabric }) => fabric.priceKobo !== null);
  return [
    'Hello ' + storeName + ', I’d like to order:',
    'Reference: ' + reference,
    '',
    ...items,
    ...(hasPrice ? ['', (includesUnpriced ? 'Priced items subtotal: ' : 'Subtotal: ') + formatPrice(subtotal)] : []),
    '',
    'Please confirm availability, delivery and the full amount before payment. Thank you.',
  ].join('\n');
}

export default function Cart({ quantities, setQuantity, initialFabrics, onClose }) {
  const dialog = useRef(null);
  const [fabrics, setFabrics] = useState(initialFabrics);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [copied, setCopied] = useState(false);
  const [reference] = useState(newReference);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    catalogRequest({ signal: controller.signal }).then((catalog) => {
      setFabrics(catalog.fabrics);
      setStatus('ready');
    }).catch((error) => {
      if (error.name !== 'AbortError') setStatus('error');
    });
    return () => controller.abort();
  }, [attempt]);

  const catalogue = new Map(fabrics.map((fabric) => [fabric.id, fabric]));
  const totals = new Map();
  const rows = Object.entries(quantities).flatMap(([key, quantity]) => {
    const line = readLine(key);
    if (!line) return [];
    totals.set(line.id, (totals.get(line.id) || 0) + quantity);
    return [{ key, ...line, quantity, fabric: catalogue.get(line.id) }];
  });
  const available = rows.filter(({ fabric, colour }) => fabric && !unavailable(fabric) && (!colour || fabricColours(fabric).includes(colour)));
  const subtotal = available.reduce((sum, { fabric, quantity }) => sum + (fabric.priceKobo ?? 0) * quantity, 0);
  const includesUnpriced = available.some(({ fabric }) => fabric.priceKobo === null);
  const needsAdjustment = available.some(({ fabric, id, quantity }) =>
    quantity < (fabric.details?.minimum || 1) || (fabric.details?.stock !== 'preorder' &&
      fabric.details?.availableQuantity != null && totals.get(id) > fabric.details.availableQuantity));
  const canCheckout = rows.length > 0 && status === 'ready' && available.length === rows.length && !needsAdjustment;
  const order = canCheckout ? orderMessage(available, subtotal, includesUnpriced, reference) : '';
  const checkoutUrl = whatsappLink(order);
  const longOrder = canCheckout && checkoutUrl.length > 7500;

  function retry() {
    setStatus('loading');
    setAttempt((value) => value + 1);
  }

  function closeCart() {
    dialog.current.close();
    onClose();
  }

  return (
    <dialog ref={dialog} className="cart-dialog" aria-labelledby="cart-title"
      onCancel={(event) => { event.preventDefault(); closeCart(); }}>
      <header className="cart-header">
        <h2 id="cart-title">Your cart</h2>
        <button type="button" className="cart-icon" onClick={closeCart} aria-label="Close cart"><X size={22} /></button>
      </header>
      {rows.length > 0 ? (
        <>
          <ul className="cart-items">
            {rows.map(({ key, colour, id, quantity, fabric }) => (
              <li key={key} className="cart-item">
                {fabric?.image && <img src={fabric.image} width="64" height="64" alt="" />}
                <div className="cart-item-info">
                  <strong>{fabric?.name || (status === 'ready' ? 'Fabric no longer available' : 'Saved fabric')}</strong>
                  {colour && <p>Colour: {colour}</p>}
                  {fabric && <p>{formatPrice(fabric.priceKobo)}{fabric.unit && fabric.unit !== 'listing' && fabric.priceKobo !== null ? ' / ' + fabric.unit : ''}</p>}
                  {fabric && !available.some((item) => item.key === key) && <small>Unavailable</small>}
                  {fabric?.details?.minimum > 1 && <small>Minimum {fabric.details.minimum}</small>}
                  {fabric?.details?.availableQuantity != null && fabric.details.stock !== 'preorder' && <small>{fabric.details.availableQuantity} available</small>}
                  <div className="cart-quantity">
                    {fabric && <>
                      <button type="button" className="cart-icon" aria-label={'Decrease quantity of ' + fabric.name} disabled={quantity <= (fabric.details?.minimum || 1)} onClick={() => setQuantity(key, quantity - 1)}><Minus size={15} /></button>
                      <span aria-label={'Quantity ' + quantity}>{quantity}</span>
                      <button type="button" className="cart-icon" aria-label={'Increase quantity of ' + fabric.name}
                        disabled={quantity >= 1000000 || unavailable(fabric) || (fabric.details?.stock !== 'preorder' &&
                          fabric.details?.availableQuantity != null && totals.get(id) >= fabric.details.availableQuantity)}
                        onClick={() => setQuantity(key, quantity + 1)}><Plus size={15} /></button>
                    </>}
                    <button type="button" className="cart-remove" aria-label={'Remove ' + (fabric?.name || 'unavailable fabric')} onClick={() => setQuantity(key, 0)}>Remove</button>
                  </div>
                </div>
                {fabric?.priceKobo != null && <strong className="cart-line-total">{formatPrice(fabric.priceKobo * quantity)}</strong>}
              </li>
            ))}
          </ul>
          <div className="cart-summary">
            {available.length > 0 && <div className="cart-subtotal">
              <span>{includesUnpriced ? 'Priced items subtotal' : 'Subtotal'}</span>
              <strong>{available.every(({ fabric }) => fabric.priceKobo === null) ? 'Price on request' : formatPrice(subtotal)}</strong>
            </div>}
            {status === 'loading' && <p role="status">Checking current prices and availability…</p>}
            {status === 'error' && <p role="alert">The catalogue could not load. <button type="button" className="text-link" onClick={retry}>Try again</button></p>}
            {status === 'ready' && rows.length !== available.length && <p role="status">Remove unavailable fabrics to check out.</p>}
            {status === 'ready' && needsAdjustment && <p role="status">Adjust the quantities to meet the available stock and minimum order.</p>}
            {canCheckout && <p><a className="text-link" href="/delivery">Delivery & pickup</a> · <a className="text-link" href="/returns">Returns</a></p>}
            {canCheckout && (longOrder ? (
              <div className="cart-long-order">
                <label>Copy the order below and paste it into WhatsApp<textarea readOnly rows="4" value={order} onFocus={(event) => event.currentTarget.select()} /></label>
                <div className="actions">
                  <button type="button" className="button button-outline" onClick={async () => {
                    try { await navigator.clipboard.writeText(order); setCopied(true); } catch { setCopied(false); }
                  }}>{copied ? 'Copied' : 'Copy order'}</button>
                  <a className="button button-primary" href={whatsappLink('')} onClick={() => recordEnquiry(reference, 'Cart order')} target="_blank" rel="noreferrer">Open WhatsApp</a>
                </div>
              </div>
            ) : (
              <a className="button button-primary cart-checkout" href={checkoutUrl} onClick={() => recordEnquiry(reference, 'Cart order')} target="_blank" rel="noreferrer">Checkout on WhatsApp</a>
            ))}
          </div>
        </>
      ) : (
        <div className="cart-empty">
          <ShoppingBag size={30} aria-hidden="true" />
          <p>Your cart is empty.</p>
          <button type="button" className="button button-primary" onClick={closeCart}>Continue shopping</button>
        </div>
      )}
    </dialog>
  );
}
