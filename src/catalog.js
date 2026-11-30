const numberFormat = new Intl.NumberFormat('en-NG', {
  style: 'currency', currency: 'NGN', minimumFractionDigits: 0, maximumFractionDigits: 2,
});

export function formatPrice(priceKobo) {
  return priceKobo === null ? 'Price on request' : numberFormat.format(priceKobo / 100);
}

const shopPhone = '2347015425936';

export function whatsappLink(message) {
  return 'https://wa.me/' + shopPhone + (message ? '?text=' + encodeURIComponent(message) : '');
}

export function whatsappProductLink(id) {
  const match = /^wa-(\d{10,20})$/.exec(id);
  return match ? 'https://wa.me/p/' + match[1] + '/' + shopPhone : '';
}

export async function request(path, { method = 'GET', data, signal } = {}) {
  const response = await fetch('/api/' + path, {
    method, signal, credentials: 'same-origin',
    ...(data === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
    const error = new Error(body.error || 'The store is temporarily unavailable. Please try again.');
    error.status = response.status;
    throw error;
  }
  return body;
}

export function catalogRequest({ admin = false, ...options } = {}) {
  return request(admin ? 'catalog?admin=1' : 'catalog', options);
}
