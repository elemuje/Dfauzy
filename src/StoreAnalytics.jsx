import { useEffect, useState } from 'react';

const measurementId = import.meta.env.VITE_GA4_MEASUREMENT_ID || '';
const consentKey = 'dfauzy-analytics-consent';

function AnalyticsPreference() {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(consentKey) === 'yes'; } catch { return false; }
  });
  useEffect(() => {
    window['ga-disable-' + measurementId] = !enabled;
    if (!enabled || window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', measurementId, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
    const script = document.createElement('script');
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    script.async = true;
    document.head.append(script);
    window.gtag('event', 'page_view', { page_location: window.location.origin + window.location.pathname, page_referrer: '' });
  }, [enabled]);

  function toggle() {
    try { localStorage.setItem(consentKey, enabled ? 'no' : 'yes'); } catch {
      // The preference can still be changed for the current visit.
    }
    setEnabled(!enabled);
  }

  return <button className="text-button" type="button" aria-pressed={enabled} onClick={toggle}>
    {enabled ? 'Turn off optional Google Analytics' : 'Allow optional Google Analytics'}
  </button>;
}

export default function StoreAnalytics() {
  return /^G-[A-Z0-9]{6,15}$/.test(measurementId) ? <AnalyticsPreference /> : null;
}
