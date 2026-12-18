// Dealerlijst voor "Vind een dealer". De lijst zelf bevat geen straat, telefoon of e-mail:
// die komen pas per dealer, na een uitdrukkelijke klik van de bezoeker.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const norm = value => String(value).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const round = value => (typeof value === 'number' ? Math.round(value * 100) / 100 : null);

export function createDealers(store, config) {
  const files = new Map();
  let cache;

  function read(name, parse) {
    const file = path.join(config.siteJs, name);
    let mtime;
    try {
      mtime = fs.statSync(file).mtimeMs;
    } catch {
      return null;
    }
    const hit = files.get(name);
    if (hit?.mtime === mtime) return hit.value;
    const value = parse(fs.readFileSync(file, 'utf8'));
    files.set(name, { mtime, value });
    return value;
  }

  // De lijst van de bestaande site: reserve zolang er nog niets geïmporteerd is,
  // en bron voor de coördinaten van geïmporteerde dealers.
  const existing = () => read('dealers.js', text => text.split('window.DEALERS=[')[1].split('\n')
    .map(line => line.trim().replace(/,$/, ''))
    .filter(line => line.startsWith('{'))
    .map(line => JSON.parse(line))
    .map(d => ({
      name: d.n, street: d.s, postcode: d.p, city: d.c, country: d.l, phone: d.t,
      email: [...(d.e || '')].reverse().join(''), lat: d.y ?? null, lon: d.x ?? null,
    }))) || [];

  // Middelpunt van de postcode, voor dealers die nog niet op de kaart stonden.
  function centre(dealer) {
    const table = /^[A-Z]{2}$/.test(dealer.country) && read(`postcodes-${dealer.country.toLowerCase()}.js`,
      text => JSON.parse(text.slice(text.indexOf('={') + 1, text.lastIndexOf('}') + 1)));
    const code = dealer.postcode.replace(/^[A-Z]-?/i, '').trim();
    const hit = table && (table[code] || table[code.slice(0, 4)]);
    return hit ? { lat: hit[0], lon: hit[1] } : { lat: null, lon: null };
  }

  function all() {
    const imported = store.read('dealers', null);
    const known = existing();
    if (cache?.imported === imported && cache?.known === known) return cache.value;
    const byName = new Map(known.map(d => [`${norm(d.name)}|${norm(d.postcode)}`, d]));
    const list = !imported ? known : imported.items.map(d => {
      const match = byName.get(`${norm(d.name)}|${norm(d.postcode)}`);
      return { ...d, ...(match && match.lat != null ? { lat: match.lat, lon: match.lon } : centre(d)) };
    });
    const value = new Map(list.map(d => [
      crypto.createHash('sha256').update(`${d.name}|${d.postcode}|${d.street}`).digest('hex').slice(0, 16), d,
    ]));
    cache = { imported, known, value };
    return value;
  }

  const table = land => read(`postcodes-${land.toLowerCase()}.js`,
    text => JSON.parse(text.slice(text.indexOf('={') + 1, text.lastIndexOf('}') + 1)));

  // Franse postcodes die niet in de tabel staan: gemiddelde van de dealers in hetzelfde departement.
  function guess(land, code) {
    const near = [...all().values()].filter(d => d.country === land && d.lat != null
      && String(d.postcode).slice(0, 2) === code.slice(0, 2));
    if (!near.length) return null;
    return [near.reduce((s, d) => s + d.lat, 0) / near.length, near.reduce((s, d) => s + d.lon, 0) / near.length];
  }

  // Postcode van de bezoeker omzetten naar een punt op de kaart.
  function origin(country, raw) {
    const t = String(raw).replace(/\s+/g, '').toUpperCase().replace(/^L-/, '');
    const land = ['BE', 'NL', 'LU', 'FR'].includes(country) ? country : (/^\d{4}$/.test(t) ? 'BE' : '');
    if (!land) return null;
    const m = t.match(land === 'NL' ? /^(\d{4})[A-Z]{0,2}$/ : land === 'FR' ? /^\d{5}$/ : /^\d{4}$/);
    if (!m) return null;
    const code = m[1] || m[0];
    const hit = table(land)?.[code] || (land === 'FR' ? guess(land, code) : null);
    return hit ? { y: hit[0], x: hit[1], label: code + (hit[2] ? ` ${hit[2]}` : '') } : null;
  }

  const distance = (a, b) => {
    const rad = Math.PI / 180;
    const h = Math.sin(((b.y - a.y) * rad) / 2) ** 2
      + Math.cos(a.y * rad) * Math.cos(b.y * rad) * Math.sin(((b.x - a.x) * rad) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  };

  return {
    // Alleen de dichtstbijzijnde dealers voor één postcode, nooit de volledige lijst.
    // Zonder straat, telefoon en e-mail: die komen pas via details().
    search(country, raw, limit = 48) {
      const from = origin(country, raw);
      if (!from) return { origin: null, items: [] };
      const items = [...all()]
        .filter(([, d]) => d.lat != null && d.lon != null)
        .map(([id, d]) => ({ id, d, km: distance(from, { y: d.lat, x: d.lon }) }))
        .sort((a, b) => a.km - b.km)
        .slice(0, limit)
        .map(({ id, d, km }) => ({
          id, n: d.name, p: d.postcode, c: d.city, l: d.country, y: round(d.lat), x: round(d.lon), d: Math.round(km * 10) / 10,
        }));
      return { origin: { y: from.y, x: from.x, label: from.label }, items };
    },
    count: () => [...all().values()].filter(d => d.lat != null && d.lon != null).length,
    details(id) {
      const d = all().get(id);
      return d ? { s: d.street, t: d.phone, tl: d.phone.replace(/[^\d+]/g, ''), e: d.email, y: d.lat, x: d.lon } : null;
    },
  };
}
