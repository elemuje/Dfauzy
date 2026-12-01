import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react(), {
    name: 'search-console-verification',
    transformIndexHtml() {
      const { VITE_GOOGLE_SITE_VERIFICATION: value } = loadEnv(mode, process.cwd(), 'VITE_');
      if (!/^[A-Za-z0-9_-]{15,160}$/.test(value || '')) return [];
      return [{ tag: 'meta', attrs: { name: 'google-site-verification', content: value }, injectTo: 'head' }];
    },
  }, {
    name: 'local-catalog-api',
    async configureServer(server) {
      const env = loadEnv(mode, process.cwd(), '');
      for (const key of ['DATABASE_URL', 'CATALOG_DATABASE_URL', 'BLOB_READ_WRITE_TOKEN',
        'CATALOG_STORAGE', 'DFAUZY_DRIVE_WEB_APP', 'DFAUZY_DRIVE_KEY', 'DFAUZY_ADMIN_EMAIL',
        'CUSTOMER_FIREBASE_CONFIG', 'CUSTOMER_AUTH_EMULATOR', 'AI_GATEWAY_API_KEY', 'FABRIC_ASSISTANT_AI']) {
        if (env[key]) process.env[key] = env[key];
      }
      const { default: catalog } = await import('./api/catalog.js');
      const { default: account } = await import('./api/account.js');
      const { default: customer } = await import('./api/customer-config.js');
      const { default: assistant } = await import('./api/fabric-assistant.js');
      const { default: photo } = await import('./api/photo.js');
      const { default: rates } = await import('./api/rates.js');
      const { default: sitemap } = await import('./api/sitemap.js');
      server.middlewares.use((req, res, next) => {
        const path = req.url.split('?')[0];
        if (path === '/api/catalog') return catalog(req, res);
        if (path === '/api/account') return account(req, res);
        if (path === '/api/customer-config') return customer(req, res);
        if (path === '/api/fabric-assistant') return assistant(req, res);
        if (path === '/api/photo') return photo(req, res);
        if (path === '/api/rates') return rates(req, res);
        if (path === '/sitemap.xml') return sitemap(req, res);
        next();
      });
    },
  }],
}));
