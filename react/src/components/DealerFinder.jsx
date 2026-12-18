import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { CountryOptions } from './basics.jsx';

const PAGE = 24;
const COUNTRY = { BE: 'België', NL: 'Nederland', LU: 'Luxemburg', FR: 'Frankrijk', CH: 'Zwitserland', DE: 'Duitsland', IN: 'India' };
const LOADING = 'Dealers in de buurt worden gezocht…';

// De lijst bevat alleen naam en gemeente. Straat, telefoon en e-mail (`details`) komen
// pas van de server nadat de bezoeker er zelf om vraagt.
const mapsUrl = (d, details) => 'https://www.google.com/maps/search/?api=1&query='
  + encodeURIComponent([d.n, details.s, `${d.p || ''} ${d.c}`.trim(), COUNTRY[d.l] || d.l].join(', '));

const REVEAL = 'Toon adresgegevens';

function DealerCard({ dealer: d, dist, rank, address, onReveal }) {
  const details = address?.details;
  return (
    <li className={rank ? 'dealer dealer--top' : 'dealer'}>
      {rank ? <div className="badge">{rank === 1 ? 'Dichtstbij' : 'Dichtbij'}</div> : null}
      <h3>{d.n}</h3>
      {dist !== null && <div className="dist">± {Math.max(1, Math.round(dist))} km</div>}
      <div aria-live="polite">
        <address>
          {details && <>{details.s}<br /></>}
          {(d.p ? d.p + ' ' : '') + d.c}
          {d.l !== 'BE' && <><br />{COUNTRY[d.l] || d.l}</>}
        </address>
        {details && (
          <p>
            {details.t && <><a href={'tel:' + details.tl}>{details.t}</a><br /></>}
            {details.e && <a href={'mailto:' + details.e}>{details.e}</a>}
          </p>
        )}
        {address?.error && <p>{address.error}</p>}
      </div>
      {details
        ? <a className="btn" href={mapsUrl(d, details)} target="_blank" rel="noopener">Route</a>
        : <button type="button" className="btn" disabled={Boolean(address?.pending)} onClick={() => onReveal(d.id)}>{REVEAL}</button>}
    </li>
  );
}

function node(tag, text, attrs) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (attrs) Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
  return el;
}

function popup(d, address, onReveal) {
  const el = node('div', '', { class: 'pin' });
  const place = (d.p ? d.p + ' ' : '') + d.c + (d.l !== 'BE' ? ', ' + (COUNTRY[d.l] || d.l) : '');
  const details = address?.details;
  el.append(node('strong', d.n), node('br'));
  if (details) el.append(details.s, node('br'));
  el.append(place, node('br'));
  if (details) {
    if (details.t) el.append(node('a', details.t, { href: 'tel:' + details.tl }), node('br'));
    if (details.e) el.append(node('a', details.e, { href: 'mailto:' + details.e }), node('br'));
    el.append(node('a', 'Route', { href: mapsUrl(d, details), target: '_blank', rel: 'noopener' }));
  } else {
    if (address?.error) el.append(address.error, node('br'));
    const button = node('button', REVEAL, { type: 'button', class: 'btn' });
    button.addEventListener('click', () => {
      // Niet meteen hertekenen: Leaflet sluit de popup als de aangeklikte knop al weg is.
      button.disabled = true;
      onReveal();
    });
    el.append(button);
  }
  return el;
}

const DOT = { radius: 6, color: '#f8f6f3', weight: 2, fillColor: '#120000', fillOpacity: 1 };
const DOT_TOP = { radius: 9, weight: 3, fillColor: '#120000', color: '#fff' };

export default function DealerFinder({ phone }) {
  // Resultaat van de laatste zoekopdracht: enkel de dichtstbijzijnde dealers, nooit de hele lijst.
  const [query, setQuery] = useState({ origin: null, items: [], shown: PAGE, message: '' });
  const [mounted, setMounted] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [addresses, setAddresses] = useState({});
  const known = useRef(addresses);
  const input = useRef(null);
  const select = useRef(null);
  const mapEl = useRef(null);
  const map = useRef(null);
  const busy = useRef(0);

  // Eén aanvraag per dealer, gedeeld door de kaartjes en de popups.
  const reveal = useCallback((id) => {
    const entry = known.current[id];
    if (entry?.details) return Promise.resolve();
    if (entry?.pending) return entry.pending;
    const store = (next) => {
      known.current = { ...known.current, [id]: next };
      setAddresses(known.current);
    };
    const pending = api('dealers/details', { id }).then(
      (details) => store({ details }),
      (error) => store({ error: error.message }),
    );
    store({ pending });
    return pending;
  }, []);

  const sitePhone = useRef(phone || '');

  // Het nummer van Alke onthouden vóór er resultaten met dealernummers op de pagina staan.
  useEffect(() => {
    sitePhone.current = document.querySelector('a[href^="tel:"]')?.textContent || phone || '';
  }, [phone]);

  const failed = () => `De dealers konden niet opgezocht worden. Probeer het later opnieuw of bel ons op ${sitePhone.current}.`;
  const empty = { origin: null, items: [], shown: PAGE };

  const search = useCallback(async () => {
    const raw = input.current.value.trim();
    const country = select.current.value;
    const id = ++busy.current;
    if (!raw) {
      setQuery({ ...empty, message: '' });
      input.current.focus();
      return;
    }
    setQuery((q) => ({ ...q, shown: PAGE, message: LOADING }));
    let found;
    try {
      found = await api('dealers/search', { country, q: raw });
    } catch (error) {
      if (id === busy.current) setQuery({ ...empty, message: error.status === 429 ? error.message : failed() });
      return;
    }
    if (id !== busy.current) return;
    setQuery({
      origin: found.origin,
      items: found.items,
      shown: PAGE,
      message: found.origin ? '' : `Wij vonden de postcode “${raw}” niet. Controleer de postcode en het land, of bel ons op ${sitePhone.current} en wij helpen u verder.`,
    });
  }, []);

  // ?land= / ?pc= uit het adres overnemen.
  useEffect(() => {
    setMounted(true);
    const params = new URLSearchParams(location.search);
    const land = params.get('land');
    if (/^(BE|NL|LU|FR)$/.test(land || '')) select.current.value = land;
    const pc = params.get('pc');
    if (pc) {
      input.current.value = pc;
      search();
    }
  }, [search]);

  // Kaart één keer opbouwen; de markeringen volgen de zoekopdracht.
  useEffect(() => {
    let alive = true;
    import('leaflet').then((module) => {
      if (!alive) return;
      const L = module.default || module;
      const el = mapEl.current;
      const view = L.map(el, { scrollWheelZoom: false, zoomSnap: 0.25, zoomDelta: 0.5 });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 18,
        attribution: '© <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap</a>',
      }).addTo(view);
      const enable = () => view.scrollWheelZoom.enable();
      const disable = () => view.scrollWheelZoom.disable();
      el.addEventListener('mousedown', enable);
      el.addEventListener('mouseleave', disable);
      const home = L.latLngBounds([[49.4, 2.5], [53.6, 7.3]]);
      view.fitBounds(home, { padding: [12, 12] });
      map.current = { L, view, layer: L.layerGroup().addTo(view), home, pin: null, off: () => {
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
  }, []);

  const { origin, items, shown, message } = query;
  const rows = origin ? items.map((d) => ({ d, dist: d.d })) : [];

  // Dichtstbijzijnde dealers en uw postcode op de kaart tonen.
  useEffect(() => {
    if (!mapReady || !map.current) return;
    const state = map.current;
    const { L, view, layer, home } = state;
    layer.clearLayers();
    view.closePopup();
    if (state.pin) {
      state.pin.remove();
      state.pin = null;
    }
    if (!origin) {
      view.fitBounds(home, { padding: [12, 12] });
      return;
    }
    items.forEach((d, i) => {
      const best = i < 3;
      const marker = L.circleMarker([d.y, d.x], best ? { ...DOT, ...DOT_TOP } : { ...DOT })
        .bindPopup(() => popup(d, known.current[d.id], () => reveal(d.id).then(() => marker.getPopup().update())), { closeButton: true, autoPanPadding: [30, 30] })
        .bindTooltip(node('span', d.n + ' · ' + d.c), { direction: 'top', offset: [0, -6] })
        .addTo(layer);
      if (best) marker.bringToFront();
    });
    state.pin = L.marker([origin.y, origin.x], {
      icon: L.divIcon({ className: 'origin-pin', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11] }),
      keyboard: false,
      zIndexOffset: 1000,
    }).bindTooltip('Uw postcode', { direction: 'top', offset: [0, -10] }).addTo(view);
    const bounds = L.latLngBounds([[origin.y, origin.x], ...items.slice(0, 3).map((d) => [d.y, d.x])]);
    view.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
  }, [mapReady, origin, items, reveal]);

  let status = '';
  if (message) status = message;
  else if (origin) status = 'De dichtstbijzijnde dealers bij ' + origin.label;
  else status = 'Vul uw postcode in om de dichtstbijzijnde dealers te zien.';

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
      setQuery({ ...empty, message: '' });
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
      <div id="dealer-map" className="dealer-map" role="region" aria-label="Kaart met de dichtstbijzijnde Alke-verkooppunten" ref={mapEl} />
      <p id="dealer-status" className="dealer-status" aria-live="polite">{status}</p>
      <ul id="dealer-list" className="dealers">
        {rows.slice(0, shown).map((row, i) => (
          <DealerCard key={row.d.id} dealer={row.d} dist={row.dist} rank={origin && i < 3 ? i + 1 : 0} address={addresses[row.d.id]} onReveal={reveal} />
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
