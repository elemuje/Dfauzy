import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react(), {
    name: 'local-catalog-api',
    async configureServer(server) {
      const env = loadEnv(mode, process.cwd(), '');
      for (const key of ['DATABASE_URL', 'CATALOG_DATABASE_URL', 'BLOB_READ_WRITE_TOKEN',
        'CATALOG_STORAGE', 'DFAUZY_DRIVE_WEB_APP', 'DFAUZY_DRIVE_KEY', 'DFAUZY_ADMIN_EMAIL']) {
        if (env[key]) process.env[key] = env[key];
      }
      const { default: catalog } = await import('./api/catalog.js');
      const { default: account } = await import('./api/account.js');
      const { default: photo } = await import('./api/photo.js');
      server.middlewares.use((req, res, next) => {
        const path = req.url.split('?')[0];
        if (path === '/api/catalog') return catalog(req, res);
        if (path === '/api/account') return account(req, res);
        if (path === '/api/photo') return photo(req, res);
        next();
      });
    },
  }],
}));
