import { browsingColours, colorNames, productPath, stockLabels, storeName, unavailable } from '../shared/store.js';

const ignored = new Set('would want about there this that have e.g need something show please looking fabric fabrics fabric(s) order shop good best under below maximum should which what where have suitable naira only with and for can let like from options choose'.split(' '));
const clean = (text) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const words = (text) => clean(text).match(/[a-z][a-z-]+/g) || [];
const phrase = (text) => ' ' + words(text).join(' ') + ' ';

function mentioned(values, question, previous) {
  const now = phrase(question);
  const before = phrase(previous);
  const direct = values.filter((value) => now.includes(phrase(value)));
  return direct.length ? direct : values.filter((value) => before.includes(phrase(value)));
}

export function priceCeiling(question) {
  const budget = /(?:₦\s*|\bngn\s*|\b(?:under|below|up to|budget(?: of)?|max(?:imum)?)\s*(?:₦\s*|ngn\s*)?)([\d,]+(?:\.\d{1,2})?)\s*(k\b)?/i.exec(question);
  if (!budget) return null;
  const amount = Number(budget[1].replaceAll(',', '')) * (budget[2] ? 1000 : 1);
  return Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) : null;
}

export function matchCatalogue({ categories, fabrics }, question, previous = '') {
  const names = new Map(categories.map(({ id, name }) => [id, name]));
  const limit = priceCeiling(question) ?? priceCeiling(previous);
  const current = new Set(words(question).filter((word) => !ignored.has(word)));
  const earlier = new Set(words(previous).filter((word) => !ignored.has(word)));
  const types = new Set(mentioned(categories.map(({ name }) => name), question, previous));
  const shades = new Set(mentioned(colorNames, question, previous));
  const hints = [];
  if (/\b(wedding|aso.?ebi|ceremony|bridal|occasion)\b/i.test(question + ' ' + previous)) hints.push('lace', 'brocade');
  if (/\b(everyday|casual|print|colourful|colorful)\b/i.test(question + ' ' + previous)) hints.push('ankara', 'adire', 'kampala');
  if (/\b(senator|men|menswear|workwear|formal)\b/i.test(question + ' ' + previous)) hints.push('atiku', 'senator materials', 'swiss voile');
  const fits = fabrics.flatMap((fabric) => {
    if (unavailable(fabric) || (limit !== null && (fabric.priceKobo == null || fabric.priceKobo > limit))) return [];
    const category = names.get(fabric.categoryId) || '';
    const colours = browsingColours(fabric);
    if (types.size && !types.has(category)) return [];
    if (shades.size && !colours.some((colour) => shades.has(colour))) return [];
    const strong = new Set(words([fabric.name, category, ...colours, ...(fabric.tags || [])].join(' ')));
    const other = new Set(words([fabric.description || '', ...(fabric.details?.occasions || [])].join(' ')));
    let score = hints.includes(clean(category)) ? 2 : 0;
    for (const word of current) score += strong.has(word) ? 6 : other.has(word) ? 2 : 0;
    for (const word of earlier) score += strong.has(word) ? 3 : other.has(word) ? 1 : 0;
    return [{
      score, id: fabric.id, name: fabric.name, category, colours, priceKobo: fabric.priceKobo ?? null,
      unit: fabric.unit === 'listing' ? '' : fabric.unit, href: productPath(fabric),
      stock: stockLabels[fabric.details?.stock] || '', composition: fabric.details?.composition || '',
      occasions: fabric.details?.occasions || [], listingNote: (fabric.description || '').slice(0, 220),
    }];
  });
  fits.sort((left, right) => right.score - left.score ||
    (left.priceKobo ?? Number.MAX_SAFE_INTEGER) - (right.priceKobo ?? Number.MAX_SAFE_INTEGER));
  const candidates = fits.filter(({ score }) => score > 0 || limit !== null).slice(0, 12);
  return { limit, candidates };
}

export function publicSuggestion({ id, name, category, priceKobo, unit, href, stock }) {
  return { id, name, category, priceKobo, unit, href, stock };
}

export function catalogueAnswer(question, matches) {
  const { limit, candidates } = matches;
  let answer;
  if (/\b(deliver[y]?|shipping|pickup|pick up|dispatch)\b/i.test(question) && !candidates.length) {
    answer = storeName + ' takes nationwide delivery enquiries. Share your city and state with the shop for a delivery quote. Ask about pickup or international delivery before paying.';
  } else if (/\b(wholesale|bulk|dropship|resell)\b/i.test(question) && !candidates.length) {
    answer = 'Open the wholesale page to request a quote. Include the fabric, quantity and destination so the shop can confirm pricing and availability.';
  } else if (candidates.length) {
    answer = 'These are the closest catalogue matches. Open a product for its photos, listed price and selling unit.';
  } else if (limit !== null) {
    answer = 'I found no matching fabrics with a listed price within that budget. Try a different fabric type or ask the shop.';
  } else {
    answer = 'Tell me the fabric type, colour, occasion or budget you have in mind and I’ll look through the catalogue.';
  }
  return { mode: 'catalogue', answer, products: candidates.slice(0, 4).map(publicSuggestion) };
}
