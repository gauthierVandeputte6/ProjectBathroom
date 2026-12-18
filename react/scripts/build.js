// "npm run build": bundelt de app en schrijft elke pagina als echt HTML-bestand in dist/.
// Alles gebeurt eerst in .build/, zodat een fout de vorige dist/ niet kapotmaakt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';
import { ASSETS } from '../plugin/site-data.js';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const DIST = path.join(ROOT, 'dist');
const TEMP = path.join(ROOT, '.build');
const CLIENT = path.join(TEMP, 'client');
const SERVER = path.join(TEMP, 'server');

// Vervangen door de React-versie, dus niet meekopiëren.
const OLD_SCRIPTS = new Set([path.join(ASSETS, 'js', 'main.js'), path.join(ASSETS, 'js', 'dealers.js')]);

const escape = (text) => String(text)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function head(page) {
  const title = escape(page.title);
  const desc = escape(page.desc);
  // De kaartstijl staat op elke pagina: de verkooppunten openen zonder herladen.
  const styles = ['assets/vendor/leaflet/leaflet.css', 'assets/css/style.css'];
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${desc}">`,
    ...(page.noindex ? ['<meta name="robots" content="noindex">'] : []),
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${desc}">`,
    '<meta name="theme-color" content="#f8f6f3">',
    '<link rel="icon" href="assets/img/favicon.ico" sizes="any">',
    '<link rel="icon" href="assets/img/favicon-32x32.png" type="image/png">',
    ...styles.map((href) => `<link rel="stylesheet" href="${href}">`),
  ].join('\n');
}

function fill(template, marker, value) {
  if (!template.includes(marker)) throw new Error(`"${marker}" ontbreekt in index.html`);
  return template.replace(marker, () => value);
}

async function run() {
  fs.rmSync(TEMP, { recursive: true, force: true });
  await build({ root: ROOT, logLevel: 'warn', build: { outDir: CLIENT, emptyOutDir: true } });
  await build({
    root: ROOT,
    logLevel: 'warn',
    build: { ssr: 'src/entry-server.jsx', outDir: SERVER, emptyOutDir: true },
  });

  const server = await import(pathToFileURL(path.join(SERVER, 'entry-server.js')).href);
  const pages = server.prerender();
  const template = fs.readFileSync(path.join(CLIENT, 'index.html'), 'utf8');

  for (const page of pages) {
    // React voegt zelf "preload"-regels toe in de inhoud; de site heeft die niet nodig.
    const body = page.html.replace(/<link rel="preload" as="image"[^>]*>/g, '');
    let html = fill(template, '<!--app-head-->', head(page));
    html = fill(html, '<div id="root"><!--app-html--></div>', `<div id="root" data-page="${page.name}">${body}</div>`);
    if (page.hasHero) html = fill(html, '<body>', '<body class="has-hero">');
    fs.writeFileSync(path.join(CLIENT, page.name), html);
  }

  fs.cpSync(ASSETS, path.join(CLIENT, 'assets'), {
    recursive: true,
    filter: (source) => !OLD_SCRIPTS.has(path.resolve(source)),
  });

  fs.rmSync(DIST, { recursive: true, force: true, maxRetries: 5 });
  fs.cpSync(CLIENT, DIST, { recursive: true });
  console.log(`Klaar: ${pages.length} pagina's in dist/`);
}

try {
  await run();
} catch (error) {
  // Fouten in de inhoud (bv. twee modellen met dezelfde naam) tonen als gewone tekst.
  if (error.name !== 'BuildError') throw error;
  console.error(`Fout: ${error.message}`);
  process.exitCode = 1;
} finally {
  fs.rmSync(TEMP, { recursive: true, force: true, maxRetries: 5 });
}
