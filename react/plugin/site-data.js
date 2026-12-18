// Koppelt de React-app aan de inhoud en bestanden van de bestaande site,
// zodat teksten en foto's maar op één plaats staan.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/app.js';
import { config } from '../server/config.js';
import { schedule } from '../server/import.js';

const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const CONTENT = path.join(ROOT, 'src', 'content');
const IMAGES = path.join(ROOT, 'src', 'images.json');
export const ASSETS = path.join(ROOT, 'site', 'assets');

const TYPES = {
  '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.pdf': 'application/pdf',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
};

const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));

function siteData() {
  const content = {};
  for (const name of fs.readdirSync(CONTENT)) {
    if (name.endsWith('.json')) content[name.slice(0, -5)] = readJson(path.join(CONTENT, name));
  }
  const images = {};
  for (const [group, list] of Object.entries(readJson(IMAGES))) {
    // "src" is het pad naar het bronbestand en hoort niet in de website.
    images[group] = list.map(({ src, ...rest }) => rest);
  }
  return { content, images };
}

// Dezelfde API als in productie, ook tijdens "dev" en "preview".
function portal(server, port) {
  const settings = config(process.env, `http://localhost:${port}`);
  const log = message => server.config.logger.info(message instanceof Error ? message.stack : String(message));
  const app = createApp(settings, log);
  server.middlewares.use(app.handle);
  const timer = schedule(settings, app.store, log);
  server.httpServer?.once('close', () => clearInterval(timer));
}

export default function plugin() {
  const modules = {
    'virtual:site-data': siteData,
  };
  return {
    name: 'alke-site-data',
    resolveId(id) {
      if (id in modules) return '\0' + id;
    },
    load(id) {
      const make = id.startsWith('\0') && modules[id.slice(1)];
      if (make) return `export default ${JSON.stringify(make())};`;
    },
    configureServer(server) {
      // De inhoud herladen zodra het beheerpaneel iets opslaat.
      server.watcher.add([CONTENT, IMAGES]);
      server.watcher.on('change', file => {
        const changed = path.resolve(file);
        if (changed !== IMAGES && !changed.startsWith(CONTENT + path.sep)) return;
        for (const id of Object.keys(modules)) {
          const mod = server.moduleGraph.getModuleById('\0' + id);
          if (mod) server.moduleGraph.invalidateModule(mod);
        }
        server.ws.send({ type: 'full-reload' });
      });
      portal(server, server.config.server.port || 5173);
      // /assets/... rechtstreeks uit de bestaande site.
      server.middlewares.use('/assets', (req, res, next) => {
        let file;
        try {
          file = path.join(ASSETS, decodeURIComponent(req.url.split('?')[0]));
        } catch {
          return next();
        }
        if (!file.startsWith(ASSETS + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return next();
        // Deze twee bevatten alle dealeradressen; die komen alleen via de API.
        if (/[\\/]js[\\/](dealers|main)\.js$/i.test(fs.realpathSync.native(file))) return next();
        res.setHeader('Content-Type', TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
        fs.createReadStream(file).pipe(res);
      });
    },
    configurePreviewServer(server) {
      portal(server, server.config.preview.port || 4173);
    },
    // In "dev" is er geen prerender die de <head> invult.
    transformIndexHtml(html, ctx) {
      if (!ctx.server) return;
      return html.replace('<!--app-head-->', [
        '<title>Alke badmeubelen</title>',
        '<meta name="description" content="">',
        '<meta property="og:title" content="">',
        '<meta property="og:description" content="">',
        '<link rel="icon" href="assets/img/favicon.ico" sizes="any">',
        '<link rel="stylesheet" href="assets/vendor/leaflet/leaflet.css">',
        '<link rel="stylesheet" href="assets/css/style.css">',
      ].join('\n'));
    },
  };
}
