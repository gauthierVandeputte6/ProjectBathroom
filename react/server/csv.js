// Leest de drie CSV-bestanden van Alke: puntkomma's, geen kopregel, geen aanhalingstekens,
// velden opgevuld met spaties.
const EMAIL = /^[^\s@;,<>]+@[^\s@;,<>]+\.[^\s@;,<>]+$/;
const COUNTRY = { B: 'BE', BE: 'BE', NL: 'NL', L: 'LU', LU: 'LU', F: 'FR', FR: 'FR', D: 'DE', DE: 'DE', CH: 'CH', IN: 'IN' };

export function decode(buffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return new TextDecoder('windows-1252').decode(buffer);
  }
}

const rows = buffer => decode(buffer).split(/\r?\n/)
  .filter(line => line.trim())
  .map(line => line.split(';').map(field => field.trim()));

// Elke lezer geeft { items, total, bad, duplicates } terug. Een tweede regel met dezelfde sleutel
// (zelfde bestelling twee keer in de export) wordt genegeerd, zodat niets dubbel verschijnt.
function collect(buffer, read, identify) {
  const lines = rows(buffer);
  const seen = new Set();
  let duplicates = 0;
  const items = lines.map(read).filter(item => {
    if (!item) return false;
    if (identify) {
      const id = identify(item);
      if (seen.has(id)) {
        duplicates += 1;
        return false;
      }
      seen.add(id);
    }
    return true;
  });
  return { items, total: lines.length, bad: lines.length - items.length - duplicates, duplicates };
}

// klantenalke.csv: Naam;Straat;Postcode;Plaats;Land;Telefoon;E-mail;Provincie
export const parseDealers = buffer => collect(buffer, row => {
  if (row.length < 8 || !row[0]) return null;
  const [name, street, postcode, city, land, phone] = row;
  // Het e-mailveld kan zelf een puntkomma bevatten; de provincie staat altijd achteraan.
  const email = row.slice(6, -1).join(' ').split(/[\s;,]+/).filter(part => EMAIL.test(part)).join(', ');
  return { name, street, postcode, city, country: COUNTRY[land.toUpperCase()] || land.toUpperCase(), phone, email, province: row.at(-1) };
});

// klaweb.csv: GUID;Klantnummer;Naam;Adres;Postcode;Plaats;Land;Tel;Fax;E-mail
// De laatste kolom wordt enkel als e-mailadres gelezen. Een wachtwoord dat daar toch in zou staan,
// wordt nooit bewaard: dealers kiezen zelf een wachtwoord via een geverifieerd e-mailadres.
export const parseCustomers = buffer => collect(buffer, row => {
  if (row.length < 10 || !/^[\w.-]+$/.test(row[1])) return null;
  const [guid, number, name, street, postcode, city, land, phone] = row;
  const last = row.slice(9).join(';');
  const customer = { guid, number, name, street, postcode, city, country: COUNTRY[land.toUpperCase()] || land.toUpperCase(), phone, email: '' };
  if (EMAIL.test(last)) customer.email = last.toLowerCase();
  return customer;
}, customer => customer.number.toLowerCase());

function isoDate(value) {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(value);
  return match ? `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}` : '';
}

// ordweb.csv: OrderID;KlantID;Jaar;Referentie;Klantnummer;Klantreferentie;Model;Besteldatum;Leverweek;Datum;Status
export const parseOrders = buffer => collect(buffer, row => {
  if (row.length < 11 || !row[4] || !row[0]) return null;
  const [id, , year, reference, number] = row;
  // Een puntkomma in de vrij in te vullen klantreferentie schuift de rest niet op.
  const [model, date, week, , status] = row.slice(-5);
  return { id, year, reference, number, clientReference: row.slice(5, -5).join(';'), model, date: isoDate(date), week, status };
}, order => order.id);
