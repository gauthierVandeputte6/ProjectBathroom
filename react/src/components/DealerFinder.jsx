import { useCallback, useEffect, useRef, useState } from 'react';
import { CountryOptions } from './basics.jsx';

const PAGE = 24;
const COUNTRY = { BE: 'België', NL: 'Nederland', LU: 'Luxemburg', FR: 'Frankrijk', CH: 'Zwitserland', DE: 'Duitsland', IN: 'India' };
const LOADING = 'Dealers in de buurt worden gezocht…';

const hasCoords = (d) => d.y != null && d.x != null;

function km(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.y - a.y) * rad) / 2) ** 2
    + Math.cos(a.y * rad) * Math.cos(b.y * rad) * Math.sin(((b.x - a.x) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

// Franse postcodes die niet in de lijst staan: gemiddelde van de dealers in hetzelfde departement.
function fromDealers(dealers, land, code) {
  const near = dealers.filter((d) => d.l === land && d.y != null && String(d.p).slice(0, 2) === code.slice(0, 2));
  if (!near.length) return null;
  const sum = near.reduce((acc, d) => ({ y: acc.y + d.y, x: acc.x + d.x }), { y: 0, x: 0 });
  return { y: sum.y / near.length, x: sum.x / near.length };
}

function loadPostcodes(land) {
  return new Promise((done) => {
    if (window.PC && window.PC[land]) {
      done();
      return;
    }
    const script = document.createElement('script');
    script.src = `assets/js/postcodes-${land.toLowerCase()}.js`;
    script.onload = done;
    script.onerror = done;
    document.head.appendChild(script);
  });
}

async function locate(dealers, country, raw) {
  const t = raw.replace(/\s+/g, '').toUpperCase().replace(/^L-/, '');
  const land = country || (/^\d{4}$/.test(t) ? 'BE' : '');
  const pattern = land === 'NL' ? /^(\d{4})[A-Z]{0,2}$/ : land === 'FR' ? /^\d{5}$/ : /^\d{4}$/;
  const m = t.match(pattern);
  if (!m) return null;
  const code = m[1] || m[0];
  await loadPostcodes(land);
  const entry = window.PC?.[land]?.[code];
  if (entry) return { y: entry[0], x: entry[1], label: code + (entry[2] ? ' ' + entry[2] : '') };
  const guess = land === 'FR' ? fromDealers(dealers, land, code) : null;
  return guess ? { ...guess, label: code } : null;
}

const mapsUrl = (d) => 'https://www.google.com/maps/search/?api=1&query='
  + encodeURIComponent([d.n, d.s, `${d.p || ''} ${d.c}`.trim(), COUNTRY[d.l] || d.l].join(', '));

const mailOf = (d) => [...d.e].reverse().join('');

function DealerCard({ dealer: d, dist, rank }) {
  return (
    <li className={rank ? 'dealer dealer--top' : 'dealer'}>
      {rank ? <div className="badge">{rank === 1 ? 'Dichtstbij' : 'Dichtbij'}</div> : null}
      <h3>{d.n}</h3>
      {dist !== null && <div className="dist">± {Math.max(1, Math.round(dist))} km</div>}
      <address>
        {d.s}<br />
        {(d.p ? d.p + ' ' : '') + d.c}
        {d.l !== 'BE' && <><br />{COUNTRY[d.l] || d.l}</>}
      </address>
      <p>
        {d.t && <><a href={'tel:' + d.tl}>{d.t}</a><br /></>}
        {d.e && <a href={'mailto:' + mailOf(d)}>{mailOf(d)}</a>}
      </p>
      <a className="btn" href={mapsUrl(d)} target="_blank" rel="noopener">Route</a>
    </li>
  );
}

function node(tag, text, attrs) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (attrs) Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
  return el;
}

function popup(d) {
  const el = node('div', '', { class: 'pin' });
  const place = (d.p ? d.p + ' ' : '') + d.c + (d.l !== 'BE' ? ', ' + (COUNTRY[d.l] || d.l) : '');
  el.append(node('strong', d.n), node('br'), d.s, node('br'), place);
  if (d.t) el.append(node('br'), node('a', d.t, { href: 'tel:' + d.tl }));
  el.append(node('br'), node('a', 'Route', { href: mapsUrl(d), target: '_blank', rel: 'noopener' }));
  return el;
}

const DOT = { radius: 6, color: '#f8f6f3', weight: 2, fillColor: '#120000', fillOpacity: 1 };
const DOT_TOP = { radius: 9, weight: 3, fillColor: '#120000', color: '#fff' };

export default function DealerFinder({ phone }) {
  const [dealers, setDealers] = useState(null);
  const [query, setQuery] = useState({ origin: null, shown: PAGE, message: '' });
  const [mounted, setMounted] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const input = useRef(null);
  const select = useRef(null);
  const mapEl = useRef(null);
  const map = useRef(null);
  const data = useRef(null);
  const busy = useRef(0);

  const load = useCallback(() => {
    if (!data.current) data.current = import('virtual:dealers').then((m) => m.default);
    return data.current;
  }, []);

  const sitePhone = useRef(phone || '');

  // Het nummer van Alke onthouden vóór er resultaten met dealernummers op de pagina staan.
  useEffect(() => {
    sitePhone.current = document.querySelector('a[href^="tel:"]')?.textContent || phone || '';
  }, [phone]);

  const search = useCallback(async () => {
    const raw = input.current.value.trim();
    const country = select.current.value;
    const id = ++busy.current;
    if (!raw) {
      setQuery({ origin: null, shown: PAGE, message: '' });
      input.current.focus();
      return;
    }
    setQuery((q) => ({ ...q, shown: PAGE, message: LOADING }));
    const found = await locate(await load(), country, raw);
    if (id !== busy.current) return;
    setQuery({
      origin: found,
      shown: PAGE,
      message: found ? '' : `Wij vonden de postcode “${raw}” niet. Controleer de postcode en het land, of bel ons op ${sitePhone.current} en wij helpen u verder.`,
    });
  }, [load]);

  // Gegevens laden en ?land= / ?pc= uit het adres overnemen.
  useEffect(() => {
    let alive = true;
    setMounted(true);
    const params = new URLSearchParams(location.search);
    const land = params.get('land');
    if (/^(BE|NL|LU|FR)$/.test(land || '')) select.current.value = land;
    load().then((list) => {
      if (!alive) return;
      setDealers(list);
      const pc = params.get('pc');
      if (pc) {
        input.current.value = pc;
        search();
      }
    });
    return () => {
      alive = false;
    };
  }, [load, search]);

  // Kaart opbouwen zodra de dealers geladen zijn.
  useEffect(() => {
    if (!dealers) return undefined;
    let alive = true;
    import('leaflet').then((module) => {
      if (!alive) return;
      const L = module.default || module;
      const el = mapEl.current;
      const placed = dealers.filter(hasCoords);
      const view = L.map(el, { scrollWheelZoom: false, zoomSnap: 0.25, zoomDelta: 0.5 });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '© <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a>',
      }).addTo(view);
      const enable = () => view.scrollWheelZoom.enable();
      const disable = () => view.scrollWheelZoom.disable();
      el.addEventListener('mousedown', enable);
      el.addEventListener('mouseleave', disable);

      const markers = new Map();
      placed.forEach((d) => {
        const marker = L.circleMarker([d.y, d.x], { ...DOT })
          .bindPopup(popup(d), { closeButton: true, autoPanPadding: [30, 30] })
          .bindTooltip(node('span', d.n + ' · ' + d.c), { direction: 'top', offset: [0, -6] })
          .addTo(view);
        markers.set(d, marker);
      });
      const local = placed.filter((d) => ['BE', 'LU', 'NL'].includes(d.l));
      const home = L.latLngBounds((local.length ? local : placed).map((d) => [d.y, d.x]));
      view.fitBounds(home, { padding: [12, 12] });

      map.current = { L, view, markers, home, pin: null, off: () => {
        el.removeEventListener('mousedown', enable);
        el.removeEventListener('mouseleave', disable);
      } };
      setMapReady(true);
    });
    return () => {
      alive = false;
      if (map.current) {
        map.current.off();
        map.current.view.remove();
        map.current = null;
      }
      setMapReady(false);
    };
  }, [dealers]);

  const { origin, shown, message } = query;
  const placed = dealers ? dealers.filter(hasCoords) : [];
  // zoals main.js: zonder gevonden postcode blijft de lijst leeg
  const rows = dealers && origin
    ? placed.map((d) => ({ d, dist: km(origin, d) })).sort((a, b) => a.dist - b.dist)
    : [];

  // Dichtstbijzijnde dealers en uw postcode op de kaart tonen.
  useEffect(() => {
    if (!mapReady || !map.current) return;
    const state = map.current;
    const { L, view, markers, home } = state;
    const top = origin ? rows.slice(0, 3).map((row) => row.d) : [];
    markers.forEach((marker, d) => {
      const best = top.includes(d);
      marker.setStyle(best ? DOT_TOP : DOT);
      marker.setRadius(best ? DOT_TOP.radius : DOT.radius);
      if (best) marker.bringToFront();
    });
    if (state.pin) {
      state.pin.remove();
      state.pin = null;
    }
    if (!origin) {
      view.closePopup();
      view.fitBounds(home, { padding: [12, 12] });
      return;
    }
    state.pin = L.marker([origin.y, origin.x], {
      icon: L.divIcon({ className: 'origin-pin', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11] }),
      keyboard: false,
      zIndexOffset: 1000,
    }).bindTooltip('Uw postcode', { direction: 'top', offset: [0, -10] }).addTo(view);
    const bounds = L.latLngBounds([[origin.y, origin.x], ...top.map((d) => [d.y, d.x])]);
    view.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
  }, [mapReady, origin]);

  let status = '';
  if (message) status = message;
  else if (dealers) {
    if (origin) status = 'De dichtstbijzijnde dealers bij ' + origin.label;
    else status = mapReady
      ? `Alle ${placed.length} verkooppunten staan op de kaart. Vul uw postcode in om de dichtstbijzijnde te zien.`
      : 'Vul uw postcode in om de dichtstbijzijnde dealers te zien.';
  }

  const onSubmit = (event) => {
    event.preventDefault();
    search();
  };
  const onInput = () => {
    const t = input.current.value.replace(/\s+/g, '');
    const complete = select.current.value === 'FR' ? /^\d{5}$/ : /^\d{4}$/;
    if (complete.test(t)) search();
  };
  const onCountry = () => {
    if (input.current.value.trim()) search();
    else {
      busy.current += 1;
      setQuery({ origin: null, shown: PAGE, message: '' });
    }
  };

  return (
    <>
      <form id="dealer-form" className="finder" noValidate onSubmit={onSubmit}>
        <div className="finder-main">
          <div className="field">
            <label htmlFor="dealer-pc">Uw postcode</label>
            <input id="dealer-pc" name="pc" type="text" inputMode="numeric" autoComplete="postal-code" maxLength={8} placeholder="bijvoorbeeld 9000" ref={input} onChange={onInput} />
          </div>
          <div className="field">
            <label htmlFor="dealer-land">Land</label>
            <select id="dealer-land" name="land" ref={select} onChange={onCountry}>
              <CountryOptions />
            </select>
          </div>
          <button id="dealer-go" className="btn btn--solid" type="submit">Toon dealers in mijn buurt</button>
        </div>
      </form>
      <div id="dealer-map" className="dealer-map" role="region" aria-label="Kaart met alle Alke-verkooppunten" ref={mapEl} />
      <p id="dealer-status" className="dealer-status" aria-live="polite">{status}</p>
      <ul id="dealer-list" className="dealers">
        {rows.slice(0, shown).map((row, i) => (
          <DealerCard key={dealers.indexOf(row.d)} dealer={row.d} dist={row.dist} rank={origin && i < 3 ? i + 1 : 0} />
        ))}
      </ul>
      <div className="more">
        <button
          id="dealer-more"
          className="btn"
          type="button"
          hidden={mounted && (!origin || rows.length <= shown)}
          onClick={() => setQuery((q) => ({ ...q, shown: q.shown + PAGE }))}
        >
          Toon meer
        </button>
      </div>
      <p className="dealer-note">
        Afstanden zijn berekend in vogelvlucht vanaf het midden van uw postcodezone. Bel gerust vooraf om een afspraak te maken. Postcodegegevens: <a href="https://www.geonames.org" rel="noopener">GeoNames</a> (CC BY 4.0). Kaart: © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a>-bijdragers.
      </p>
      <noscript><p>Voor de dealerzoeker is JavaScript nodig. Bel ons op {phone} en wij helpen u verder.</p></noscript>
    </>
  );
}
