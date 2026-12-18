// Aanvragen van dealers die nog geen account hebben. Een aanvraag geeft nooit zelf toegang:
// een medewerker van Alke koppelt ze eerst aan een klantnummer.
import crypto from 'node:crypto';
import { key } from './auth.js';

const KEEP_DONE = 90 * 24 * 60 * 60 * 1000;
const MAX_OPEN = 500;
const EMAIL = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;

// Per veld: label (voor de foutmelding) en maximale lengte.
const FIELDS = {
  company: ['bedrijfsnaam', 120],
  lastName: ['naam', 80],
  firstName: ['voornaam', 80],
  city: ['stad', 80],
  email: ['e-mailadres', 120],
  phone: ['telefoon', 40],
};

// Eén regel, zonder stuurtekens: de waarden komen later in e-mails terecht.
const clean = value => String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();

export class Invalid extends Error {}

// Geeft de gecontroleerde velden terug, of gooit Invalid met een melding voor de bezoeker.
export function check(input) {
  const out = {};
  for (const [name, [label, max]] of Object.entries(FIELDS)) {
    const raw = input[name];
    if (raw !== undefined && typeof raw !== 'string') throw new Invalid(`Controleer het veld ${label}.`);
    out[name] = clean(raw);
    if (!out[name] && name !== 'phone') throw new Invalid(`Vul ${label} in.`);
    if (out[name].length > max) throw new Invalid(`Het veld ${label} is te lang.`);
  }
  if (!EMAIL.test(out.email)) throw new Invalid('Dit e-mailadres lijkt niet juist.');
  out.email = out.email.toLowerCase();
  return out;
}

const words = text => key(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(w => w.length > 2);

export function createRegistrations(store) {
  const all = () => store.read('registrations', []);

  return {
    open: () => all().filter(r => r.status === 'open'),
    find: id => all().find(r => r.id === id),

    // false als dit e-mailadres al een open aanvraag heeft (er komt dan geen tweede).
    add(fields) {
      const now = Date.now();
      const kept = all().filter(r => r.status === 'open' || now - Date.parse(r.handledAt) < KEEP_DONE);
      if (kept.some(r => r.status === 'open' && r.email === fields.email)) return null;
      if (kept.filter(r => r.status === 'open').length >= MAX_OPEN) return null;
      const entry = { id: crypto.randomBytes(8).toString('hex'), at: new Date(now).toISOString(), status: 'open', ...fields };
      store.write('registrations', [...kept, entry]);
      return entry;
    },

    // Zet een open aanvraag op "approved" of "rejected". Geeft de aanvraag terug, of null.
    close(id, status, staff, number = null) {
      const list = all();
      const found = list.find(r => r.id === id && r.status === 'open');
      if (!found) return null;
      Object.assign(found, { status, handledBy: staff, handledAt: new Date().toISOString(), number });
      store.write('registrations', list);
      return found;
    },

    // Bestaande klanten die op het eerste gezicht bij de aanvraag horen: ter hulp van de medewerker.
    suggest(entry, customers) {
      const mine = new Set(words(entry.company));
      const city = key(entry.city);
      return customers
        .map(c => {
          const shared = words(c.name).filter(w => mine.has(w)).length;
          return { c, score: shared * 2 + (city && key(c.city) === city ? 1 : 0), shared };
        })
        .filter(x => x.shared > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map(({ c }) => ({ number: c.number, name: c.name, city: c.city }));
    },
  };
}
