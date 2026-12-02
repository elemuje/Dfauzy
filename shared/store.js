export const storeUrl = 'https://www.dfauzyfabrics.com';
export const storeName = 'Dfauzy Fabrics & More';

export const stockLabels = {
  available: 'In stock', limited: 'Limited stock', preorder: 'Preorder', out: 'Out of stock',
};

export const orderLabels = { retail: 'Retail', wholesale: 'Wholesale', both: 'Retail & wholesale' };

export const occasions = ['Wedding & Aso-Ebi', 'Celebrations', 'Everyday', 'Workwear', 'Traditional'];
export const colorNames = ['Black', 'Blue', 'Brown', 'Burgundy', 'Champagne', 'Cream', 'Gold', 'Green',
  'Grey', 'Ivory', 'Orange', 'Pink', 'Purple', 'Red', 'Silver', 'White', 'Wine', 'Yellow', 'Multicolour'];

export const collections = {
  new: { name: 'New arrivals', description: 'See the latest fabrics added to the catalogue.' },
  favourites: { name: 'Best sellers', description: 'Fabrics selected by the shop based on customer demand.' },
  featured: { name: 'Featured fabrics', description: 'Fabrics highlighted by the ' + storeName + ' team.' },
  lace: { name: 'Lace & occasion fabrics', description: 'Lace for occasionwear and finishing details.', categories: ['lace'] },
  prints: { name: 'Ankara & African prints', description: 'Browse Ankara, Adire and Kampala prints.', categories: ['ankara', 'adire', 'kampala'] },
  traditional: { name: 'Traditional fabrics', description: 'Shop fabrics for traditional styles.', categories: ['aso oke', 'aso-oke', 'asooke', 'george', 'adire', 'kampala'] },
  menswear: { name: 'Men’s fabrics', description: 'Browse Atiku, senator materials, cashmere and wool.', categories: ['atiku', 'senator materials', 'cashmere', 'wool'] },
  wedding: { name: 'Wedding & Aso-Ebi', description: 'Explore fabrics for traditional and formal celebrations.', categories: ['lace'], occasion: occasions[0] },
  everyday: { name: 'Everyday essentials', description: 'Find fabrics for everyday outfits.', categories: ['ankara', 'adire', 'kampala'], occasion: occasions[2] },
};

const featuredOriginals = ['wa-5860653843984385', 'wa-8698344406935059', 'wa-8899276780158206'];
const picturedColours = {
  'wa-6792527514111122': ['Blue', 'Purple'],
  'wa-5365680530181345': ['Green', 'Pink'],
  'wa-9529428580477982': ['Purple', 'Gold'],
  'wa-5623920961059991': ['Black'],
  'wa-5860653843984385': ['Blue', 'Gold'],
  'wa-6407346462643288': ['Blue', 'Cream'],
  'wa-24044120361912939': ['Black', 'Gold'],
  'wa-8852834924753087': ['Purple'],
  'wa-8698344406935059': ['Multicolour'],
  'wa-5322121201180207': ['Blue', 'Gold'],
  'wa-5221087211351335': ['Blue'],
  'wa-6989686261123315': ['Purple', 'Gold'],
  'wa-8899276780158206': ['Blue', 'Grey'],
};

export function slug(value) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 75) || 'fabric';
}

export function productPath(fabric) {
  return '/fabrics/' + slug(fabric.name) + '/' + encodeURIComponent(fabric.id);
}

export function fabricColours(fabric) {
  if (fabric.details?.colours?.length) return fabric.details.colours;
  const marked = (fabric.tags || []).map((tag) => tag.toLowerCase());
  const firstWord = fabric.name.split(/\s+/)[0]?.toLowerCase();
  return colorNames.filter((colour) => marked.includes(colour.toLowerCase()) || firstWord === colour.toLowerCase());
}

export function browsingColours(fabric) {
  const pictured = fabric.revision === 1 && picturedColours[fabric.id];
  return [...new Set([...fabricColours(fabric), ...(pictured || [])])];
}

export function matchesCollection(fabric, collection, category, index) {
  const item = collections[collection];
  if (!item) return true;
  if (collection === 'new') return index < 12;
  if (collection === 'favourites') return Boolean(fabric.details?.bestSeller);
  if (collection === 'featured') return fabric.details?.featured ?? featuredOriginals.includes(fabric.id);
  return Boolean(item.categories?.includes(category?.toLowerCase()) ||
    (item.occasion && fabric.details?.occasions?.includes(item.occasion)));
}

export function unavailable(fabric) {
  return fabric.details?.stock === 'out' ||
    (fabric.details?.stock !== 'preorder' && fabric.details?.availableQuantity === 0);
}

export function photoVariant(image, width) {
  return image?.startsWith('/api/photo?') && !image.includes('draft=1')
    ? image + '&width=' + width : image;
}
