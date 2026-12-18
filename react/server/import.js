// Verwerkt de CSV-bestanden die Alke in de importmap zet.
import fs from 'node:fs';
import path from 'node:path';
import { sendMail } from './mail.js';
import { parseCustomers, parseDealers, parseOrders } from './csv.js';

export const FEEDS = {
  dealers: { file: 'klantenalke.csv', parse: parseDealers },
  customers: { file: 'klaweb.csv', parse: parseCustomers },
  orders: { file: 'ordweb.csv', parse: parseOrders },
};

function save(name, items, store) {
  store.write(name, { at: new Date().toISOString(), items });
}

// Mislukte of geweigerde import: de vorige geldige gegevens blijven staan, IT krijgt een bericht.
function notify(config, report, log) {
  if (!config.itMail) return;
  sendMail(config, {
    to: config.itMail,
    subject: `Dealerportaal: import van ${report.file} ${report.error ? 'mislukt' : 'geweigerd'}`,
    text: [
      `Het bestand ${report.file} is op ${report.at} niet verwerkt: ${report.error}.`,
      'De laatst geldige gegevens blijven in gebruik. Controleer de export en plaats het bestand opnieuw.',
    ].join('\n'),
  }, log);
}

// remove: verwerkte bestanden wissen (klaweb.csv hoort niet op de server te blijven staan).
// minAge: bestanden overslaan die misschien nog geüpload worden.
export async function runImport({ config, store, dir = config.importDir, remove = false, minAge = 0, log = console.log }) {
  let names;
  try {
    names = fs.readdirSync(dir);
  } catch {
    return [];
  }
  const done = [];
  for (const [name, feed] of Object.entries(FEEDS)) {
    const found = names.find(entry => entry.toLowerCase() === feed.file);
    if (!found) continue;
    const file = path.join(dir, found);
    const { mtimeMs } = fs.statSync(file);
    // Alleen met minAge: op Windows kan een vers bestand een tijdstip net ná Date.now() hebben.
    if (minAge && Date.now() - mtimeMs < minAge) continue;
    const status = store.read('status', {});
    if (minAge && status[name]?.rejected === mtimeMs) continue;

    const { items, total, bad, duplicates = 0 } = feed.parse(fs.readFileSync(file));
    const report = { name, file: found, count: items.length, bad, duplicates, at: new Date().toISOString() };
    if (!items.length || bad > total / 10) {
      // Vorige gegevens behouden; het bestand blijft staan om na te kijken.
      report.error = `geweigerd: ${bad} van ${total} regels onleesbaar`;
      report.rejected = mtimeMs;
      report.lastOk = status[name]?.lastOk || null;
      notify(config, report, log);
    } else {
      save(name, items, store);
      report.lastOk = report.at;
      if (remove) fs.rmSync(file);
    }
    store.write('status', { ...store.read('status', {}), [name]: report });
    log(`Import ${found}: ${report.error || `${items.length} regels${bad ? `, ${bad} overgeslagen` : ''}`}`);
    done.push(report);
  }
  return done;
}

// Kijkt elke vijf minuten in de importmap.
export function schedule(config, store, log = console.log) {
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      await runImport({ config, store, remove: true, minAge: 60_000, log });
    } catch (error) {
      log(`Import mislukt: ${error.message}`);
      if (config.itMail) sendMail(config, { to: config.itMail, subject: 'Dealerportaal: import mislukt', text: `De import gaf een fout: ${error.message}\nDe laatst geldige gegevens blijven in gebruik.` }, log);
    }
    busy = false;
  };
  fs.mkdirSync(config.importDir, { recursive: true });
  tick();
  const timer = setInterval(tick, 5 * 60_000);
  timer.unref();
  return timer;
}
