import { readFile } from 'node:fs/promises';
import { defineConfig, type Plugin } from 'vite';

/* The 3D page lives in /3d/ and falls back to the 2D page one folder up.
   This serves that 2D page locally, so the fallback can be tested. */
const lightPage = new URL('../index.html', import.meta.url);
const serve = (server: { middlewares: { use: (f: (req: any, res: any, next: () => void) => void) => void } }) => {
  server.middlewares.use(async (req, res, next) => {
    const path = (req.url ?? '').split('?')[0];
    if (path !== '/' && path !== '/index.html') return next();
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.end(await readFile(lightPage));
  });
};
const lightVersion: Plugin = { name: 'light-version', configureServer: serve, configurePreviewServer: serve };

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' && !isPreview ? './' : '/3d/',
  plugins: [lightVersion],
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
}));
