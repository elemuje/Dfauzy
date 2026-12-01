import { listCatalog } from './catalog.js';
import { collections, productPath, storeUrl } from '../shared/store.js';

export default async function sitemap(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    return res.end();
  }
  try {
    const { fabrics } = await listCatalog(false);
    const paths = ['/', '/collections', '/wholesale', '/events', '/samples', '/international', '/journal', '/experience',
      '/about', '/contact', '/delivery', '/returns', '/payment', '/faq', '/privacy', '/terms', '/fabric-assistant',
      ...Object.keys(collections).map((key) => '/collections/' + key), ...fabrics.map(productPath)];
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      paths.map((path) => '<url><loc>' + storeUrl + path + '</loc></url>').join('') + '</urlset>';
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=900, stale-while-revalidate=3600');
    res.statusCode = 200;
    res.end(req.method === 'HEAD' ? undefined : xml);
  } catch (error) {
    console.error('Catalogue sitemap unavailable', error.name);
    res.statusCode = 503;
    res.end();
  }
}
