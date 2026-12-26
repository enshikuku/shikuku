import { readFile } from 'node:fs/promises';
import { defineConfig, type Plugin } from 'vite';

/* The 2D page is the light version. It lives in ../light, outside this
   folder, so it is served here too and the fallback can be tested. */
const lightPage = new URL('../light/index.html', import.meta.url);
const serve = (server: { middlewares: { use: (f: (req: any, res: any, next: () => void) => void) => void } }) => {
  server.middlewares.use(async (req, res, next) => {
    if (!/^\/light\/(index\.html)?$/.test((req.url ?? '').split('?')[0])) return next();
    res.setHeader('content-type', 'text/html; charset=utf-8');
    res.end(await readFile(lightPage));
  });
};
const lightVersion: Plugin = { name: 'light-version', configureServer: serve, configurePreviewServer: serve };

/** Puts the small stylesheet into the page, which saves one trip to the server. */
const inlineCss: Plugin = {
  name: 'inline-css', enforce: 'post', apply: 'build',
  generateBundle(_, bundle) {
    const page = bundle['index.html'];
    if (page?.type !== 'asset') return;
    page.source = String(page.source).replace(/<link rel="stylesheet"[^>]*href="\.\/(assets\/[^"]+\.css)"[^>]*>/g, (tag, file) => {
      const css = bundle[file];
      if (css?.type !== 'asset') return tag;
      delete bundle[file];
      return `<style>${String(css.source).replaceAll('url(./', 'url(./assets/').trim()}</style>`;
    });
  },
};

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' && !isPreview ? './' : '/',
  plugins: [lightVersion, inlineCss],
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900 },
}));
