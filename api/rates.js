import { allowedMethod, endpoint, HttpError } from '../server/http.js';

const quotes = ['USD', 'GBP', 'EUR'];

export default endpoint(async (req, res) => {
  allowedMethod(req, res, ['GET']);
  const response = await fetch('https://api.frankfurter.dev/v2/rates?base=NGN&quotes=' + quotes.join(','),
    { signal: AbortSignal.timeout(5000), redirect: 'error' });
  if (!response.ok) throw new HttpError(503, 'Currency estimates are temporarily unavailable.');
  const data = await response.json();
  const rates = Object.fromEntries(data.filter(({ quote, rate }) => quotes.includes(quote) && rate > 0 && Number.isFinite(rate))
    .map(({ quote, rate }) => [quote, rate]));
  if (Object.keys(rates).length !== quotes.length) throw new HttpError(503, 'Currency estimates are temporarily unavailable.');
  res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=3600');
  return { rates, date: data.find((item) => /^\d{4}-\d{2}-\d{2}$/.test(item.date))?.date };
});
