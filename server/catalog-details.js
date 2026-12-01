import { HttpError } from './http.js';
import { occasions, orderLabels, stockLabels } from '../shared/store.js';

const invalid = (label) => new HttpError(400, 'Check ' + label + ' and try again.');

function detailText(value, max, label) {
  if (value == null) return '';
  if (typeof value !== 'string' || value.trim().length > max) throw invalid(label);
  return value.trim();
}

function integer(value, min, max, label) {
  if (value == null || value === '') return null;
  if (!Number.isSafeInteger(value) || value < min || value > max) throw invalid(label);
  return value;
}

function option(value, allowed, label) {
  if (value == null || value === '') return '';
  if (!allowed.includes(value)) throw invalid(label);
  return value;
}

function list(value, max, parse, label) {
  if (value == null) return [];
  if (!Array.isArray(value) || value.length > max) throw invalid(label);
  return value.map(parse);
}

function mediaUrl(value, label) {
  const text = detailText(value, 600, label);
  if (!text) return '';
  let url;
  try { url = new URL(text); } catch { throw invalid(label); }
  if (url.protocol !== 'https:' || url.username || url.password) throw invalid(label);
  return url.href;
}

export function readDetails(data) {
  if (data == null) return {};
  if (typeof data !== 'object' || Array.isArray(data)) throw invalid('fabric details');
  return {
    colours: [...new Set(list(data.colours, 20, (item) => detailText(item, 30, 'the colours'), 'the colours').filter(Boolean))],
    occasions: [...new Set(list(data.occasions, occasions.length, (item) => option(item, occasions, 'the occasions'), 'the occasions').filter(Boolean))],
    stock: option(data.stock, Object.keys(stockLabels), 'the stock status'),
    availableQuantity: integer(data.availableQuantity, 0, 1000000, 'the quantity in stock'),
    orderType: option(data.orderType, Object.keys(orderLabels), 'the order type'),
    minimum: integer(data.minimum, 1, 1000000, 'the minimum order quantity'),
    wholesalePriceKobo: integer(data.wholesalePriceKobo, 0, 1000000000, 'the wholesale price'),
    width: detailText(data.width, 80, 'the fabric width'),
    composition: detailText(data.composition, 100, 'the composition'),
    photos: [...new Set(list(data.photos, 4, (item) => mediaUrl(item, 'the photo links'), 'the photo links').filter(Boolean))],
    video: mediaUrl(data.video, 'the video link'),
    featured: data.featured === true,
    bestSeller: data.bestSeller === true,
    reviews: list(data.reviews, 5, (item) => {
      const name = detailText(item?.name, 70, 'the review name');
      const quote = detailText(item?.quote, 340, 'the review text');
      if (!name || !quote) throw invalid('the customer reviews');
      return { name, quote, photo: mediaUrl(item?.photo, 'the customer photo link') };
    }, 'the reviews'),
  };
}
