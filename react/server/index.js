// De server voor de hosting: de gebouwde website (dist/) plus de API en de dagelijkse import.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { config } from './config.js';
import { schedule } from './import.js';

const DIST = path.resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.pdf': 'application/pdf', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
};

const settings = config(process.env, `http://localhost:${Number(process.env.PORT) || 8080}`);
if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('De website is nog niet gebouwd. Voer eerst "npm run build" uit.');
  process.exit(1);
}
const app = createApp(settings);

const isFile = file => file.startsWith(DIST + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile();

function serve(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    return res.end();
  }
  let file = null;
  try {
    const name = decodeURIComponent(req.url.split('?')[0]);
    file = path.join(DIST, name.endsWith('/') ? `${name}index.html` : name);
  } catch { /* ongeldig adres: 404 */ }
  if (!file || !isFile(file)) {
    res.statusCode = 404;
    file = path.join(DIST, '404.html');
    if (!isFile(file)) return res.end('Niet gevonden');
  }
  res.setHeader('Content-Type', TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
}

http.createServer((req, res) => app.handle(req, res, () => serve(req, res)))
  .listen(settings.port, settings.host, () => {
    console.log(`Website en portaal op http://${settings.host === '127.0.0.1' ? 'localhost' : settings.host}:${settings.port}`);
    console.log(`Importmap: ${settings.importDir}`);
    schedule(settings, app.store);
  });
