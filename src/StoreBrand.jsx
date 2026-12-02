import { storeName } from '../shared/store.js';

export default function StoreBrand({ footer = false }) {
  if (footer) {
    return <a href="/" className="brand footer-brand">
      <img src="/images/dfauzy-fabrics-and-more.webp" alt={storeName} width="590" height="608" loading="lazy" />
    </a>;
  }

  return <a href="/" className="brand brand-lockup" aria-label={storeName}>
    <img className="brand-mark" src="/images/dfauzy-fabrics-and-more-mark.webp" alt="" width="144" height="144" />
    <span className="brand-name" aria-hidden="true">
      <strong>Dfauzy</strong>
      <small>Fabrics &amp; More</small>
    </span>
  </a>;
}
