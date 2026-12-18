// De API onder /api/. Werkt als middleware, in Vite zowel als in de eigen server.
import { createAuth, key, limiter, MIN_PASSWORD } from './auth.js';
import { createDealers } from './dealers.js';
import { sendMail } from './mail.js';
import { check, createRegistrations, Invalid } from './registrations.js';
import { createStore } from './store.js';

const COOKIE = 'alke_portaal';
const HOUR = 60 * 60 * 1000;
const QUARTER = HOUR / 4;

class Failure extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function body(req) {
  if (!String(req.headers['content-type']).startsWith('application/json')) throw new Failure(415, 'Ongeldig verzoek.');
  let text = '';
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 4096) throw new Failure(413, 'Ongeldig verzoek.');
  }
  try {
    const value = JSON.parse(text || '{}');
    if (value && typeof value === 'object') return value;
  } catch { /* hieronder */ }
  throw new Failure(400, 'Ongeldig verzoek.');
}

export function createApp(config, log = console.log) {
  const store = createStore(config.dataDir);
  const auth = createAuth(store);
  const dealers = createDealers(store, config);
  const registrations = createRegistrations(store);

  const limits = {
    login: limiter(5, QUARTER),
    loginIp: limiter(30, QUARTER),
    reset: limiter(3, HOUR),
    register: limiter(5, HOUR),
    registerDay: limiter(100, 24 * HOUR),
    resetIp: limiter(10, HOUR),
    search: limiter(120, 10 * 60 * 1000),
    details: limiter(15, 10 * 60 * 1000),
    detailsDay: limiter(60, 24 * HOUR),
  };
  const allow = ok => {
    if (!ok) throw new Failure(429, 'Te veel pogingen. Probeer het later opnieuw.');
  };

  const address = req => (config.trustProxy && String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim())
    || req.socket.remoteAddress;
  const token = req => new RegExp(`(?:^|;\\s*)${COOKIE}=([\\w-]+)`).exec(req.headers.cookie || '')?.[1];
  const cookie = (req, value, extra = '') => {
    const secure = config.url.startsWith('https:') || (config.trustProxy && req.headers['x-forwarded-proto'] === 'https');
    return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}${extra}`;
  };

  const signedIn = req => {
    const session = auth.session(token(req));
    if (!session) throw new Failure(401, 'Meld u eerst aan.');
    return session;
  };
  const staff = req => {
    const session = signedIn(req);
    if (session.type !== 'support') throw new Failure(403, 'Geen toegang.');
    return session;
  };
  const clean = value => (typeof value === 'string' ? value.trim() : '');
  const summary = c => ({ number: c.number, name: c.name, city: c.city });

  function who(session) {
    if (!session) return { user: null };
    if (session.type === 'dealer') return { user: { type: 'dealer', ...summary(auth.customer(session.id)) } };
    const viewing = session.viewing && auth.customer(session.viewing);
    return { user: { type: 'support', name: session.id, viewing: viewing ? summary(viewing) : null } };
  }

  // Wie raadpleegt welke dealer: bewaard in het portaal zelf, niet enkel in de console.
  function audit(session, action, number) {
    const entries = store.read('audit', []);
    entries.push({ at: new Date().toISOString(), staff: session.id, action, number });
    store.write('audit', entries.slice(-5000));
    log(`Support ${session.id} ${action} klant ${number}`);
  }

  const routes = {
    // Zoeken op postcode gebeurt hier: de browser krijgt nooit de volledige dealerlijst.
    'POST /api/dealers/search': async req => {
      const { country, q } = await body(req);
      const ip = address(req);
      allow(limits.search(ip));
      if (typeof q !== 'string' || q.length > 12) throw new Failure(400, 'Ongeldige postcode.');
      return dealers.search(String(country), q);
    },

    'POST /api/dealers/details': async req => {
      const { id } = await body(req);
      const ip = address(req);
      allow(limits.details(ip) && limits.detailsDay(ip));
      const found = dealers.details(String(id));
      if (!found) throw new Failure(404, 'Dealer niet gevonden.');
      return found;
    },

    'GET /api/session': req => who(auth.session(token(req))),

    'POST /api/login': async (req, res) => {
      const { login, password } = await body(req);
      if (typeof login !== 'string' || typeof password !== 'string') throw new Failure(400, 'Vul beide velden in.');
      const ip = address(req);
      const attempt = `${ip}|${key(login)}`;
      allow(limits.loginIp(ip) && limits.login(attempt));
      const session = await auth.login(login, password.slice(0, 200));
      if (!session) throw new Failure(401, 'Klantnummer of wachtwoord is niet juist.');
      limits.login.reset(attempt);
      auth.logout(token(req));
      res.setHeader('Set-Cookie', cookie(req, session));
      return who(auth.session(session));
    },

    'POST /api/logout': async (req, res) => {
      await body(req);
      auth.logout(token(req));
      res.setHeader('Set-Cookie', cookie(req, '', '; Max-Age=0'));
      return { ok: true };
    },

    'POST /api/password/request': async req => {
      const { login } = await body(req);
      const ip = address(req);
      allow(limits.resetIp(ip));
      const client = auth.customer(String(login));
      // Altijd hetzelfde antwoord: zo is niet na te gaan welke klantnummers bestaan.
      if (client?.email && limits.reset(key(client.number))) {
        sendMail(config, {
          to: client.email,
          subject: 'Uw wachtwoord voor het Alke-dealerportaal',
          text: [
            `Beste ${client.name},`,
            '',
            `Stel via deze link een wachtwoord in voor klantnummer ${client.number}:`,
            `${config.url}/wachtwoord.html#token=${auth.issueLink(client.number, HOUR)}`,
            '',
            'De link is een uur geldig en werkt één keer. Vroeg u dit niet aan? Dan hoeft u niets te doen.',
          ].join('\n'),
        }, log);
      }
      return { ok: true };
    },

    'POST /api/password/set': async req => {
      const { token: link, password } = await body(req);
      if (typeof password !== 'string' || password.length < MIN_PASSWORD || password.length > 200) {
        throw new Failure(400, `Kies een wachtwoord van minstens ${MIN_PASSWORD} tekens.`);
      }
      allow(limits.loginIp(address(req)));
      const number = await auth.redeemLink(link, password);
      if (!number) throw new Failure(400, 'Deze link is verlopen of al gebruikt. Vraag een nieuwe aan.');
      return { ok: true, number };
    },

    // Een dealer zonder account vraagt er hier een aan. Altijd hetzelfde antwoord, zodat niet
    // te achterhalen is of een e-mailadres al bekend is. Toegang volgt pas na controle door Alke.
    'POST /api/register': async req => {
      const input = await body(req);
      allow(limits.register(address(req)) && limits.registerDay('alle'));
      // Verborgen veld: mensen laten het leeg, eenvoudige robots vullen het in.
      if (clean(input.website)) return { ok: true };
      let fields;
      try {
        fields = check(input);
      } catch (error) {
        if (error instanceof Invalid) throw new Failure(400, error.message);
        throw error;
      }
      const entry = registrations.add(fields);
      if (entry) {
        const text = [
          `Beste ${entry.firstName},`,
          '',
          'Wij hebben uw aanvraag voor een account op het Alke-dealerportaal ontvangen.',
          'Na controle krijgt u op dit e-mailadres een link om een wachtwoord in te stellen.',
          '',
          'Vroeg u dit niet aan? Dan hoeft u niets te doen.',
        ].join('\n');
        sendMail(config, { to: entry.email, subject: 'Uw aanvraag voor het Alke-dealerportaal', text }, log);
        const staffMail = config.supportMail || config.itMail;
        if (staffMail) {
          sendMail(config, {
            to: staffMail,
            subject: `Nieuwe dealeraanvraag: ${entry.company}`,
            text: `${entry.company} (${entry.city}) vraagt een account aan.\nBekijk de aanvraag in het dealerportaal: ${config.url}/portal.html`,
          }, log);
        }
      }
      return { ok: true };
    },

    'GET /api/orders': req => {
      const session = signedIn(req);
      const number = session.type === 'dealer' ? session.id : session.viewing;
      const client = number && auth.customer(number);
      if (!client) throw new Failure(404, 'Kies eerst een klant.');
      const { at = null, items = [] } = store.read('orders', {});
      return {
        customer: summary(client),
        at,
        orders: items.filter(o => key(o.number) === key(client.number))
          .sort((a, b) => b.date.localeCompare(a.date))
          .map(({ id, year, reference, date, status }) => ({ id, year, reference, date, status })),
      };
    },

    // Voor medewerkers van Alke: het portaal bekijken zoals een klant het ziet.
    'GET /api/support/customers': (req, res, url) => {
      staff(req);
      const q = (url.searchParams.get('q') || '').trim().toLowerCase();
      const found = store.read('customers', { items: [] }).items
        .filter(c => `${c.number} ${c.name} ${c.city}`.toLowerCase().includes(q));
      return {
        total: found.length,
        customers: found.slice(0, 50).map(c => ({ ...summary(c), active: Boolean(auth.account(c.number)), email: Boolean(c.email) })),
      };
    },

    // Wanneer de laatste geldige import van elk bestand binnenkwam, en de recentste raadplegingen.
    'GET /api/support/status': req => {
      staff(req);
      const status = store.read('status', {});
      return {
        imports: ['dealers', 'customers', 'orders'].map(name => ({
          name,
          lastOk: status[name]?.lastOk || null,
          lastTry: status[name]?.at || null,
          error: status[name]?.error || null,
        })),
        audit: store.read('audit', []).slice(-20).reverse(),
      };
    },

    // Openstaande aanvragen van dealers zonder account, met bestaande klanten die erbij kunnen passen.
    'GET /api/support/registrations': req => {
      staff(req);
      const customers = store.read('customers', { items: [] }).items;
      return {
        registrations: registrations.open().map(r => ({
          id: r.id, at: r.at, company: r.company, firstName: r.firstName, lastName: r.lastName,
          city: r.city, email: r.email, phone: r.phone, suggestions: registrations.suggest(r, customers),
        })),
      };
    },

    // Goedkeuren: koppel de aanvraag aan een klantnummer. De wachtwoordlink gaat naar het
    // e-mailadres van de aanvrager, nooit naar de medewerker.
    'POST /api/support/registrations/approve': async req => {
      const { id, number } = await body(req);
      const session = staff(req);
      const entry = registrations.find(String(id));
      if (!entry || entry.status !== 'open') throw new Failure(404, 'Deze aanvraag bestaat niet meer.');
      const client = auth.customer(String(number ?? ''));
      if (!client) throw new Failure(404, 'Onbekend klantnummer.');
      if (auth.account(client.number)) throw new Failure(409, 'Deze klant heeft al een account. Gebruik "Wachtwoordlink" bij de klanten.');
      registrations.close(entry.id, 'approved', session.id, client.number);
      audit(session, 'aanvraag goedgekeurd', client.number);
      sendMail(config, {
        to: entry.email,
        subject: 'Uw account voor het Alke-dealerportaal',
        text: [
          `Beste ${entry.firstName},`,
          '',
          `Uw aanvraag is goedgekeurd. Uw klantnummer is ${client.number}.`,
          'Stel via deze link een wachtwoord in:',
          `${config.url}/wachtwoord.html#token=${auth.issueLink(client.number, 7 * 24 * HOUR)}`,
          '',
          'De link is 7 dagen geldig en werkt één keer.',
        ].join('\n'),
      }, log);
      return { ok: true, email: entry.email };
    },

    'POST /api/support/registrations/reject': async req => {
      const { id } = await body(req);
      const session = staff(req);
      if (!registrations.close(String(id), 'rejected', session.id)) throw new Failure(404, 'Deze aanvraag bestaat niet meer.');
      audit(session, 'aanvraag afgewezen', '-');
      return { ok: true };
    },

    'POST /api/support/view': async req => {
      const { number } = await body(req);
      const session = staff(req);
      if (number && !auth.customer(number)) throw new Failure(404, 'Onbekende klant.');
      session.viewing = number ? key(number) : null;
      if (number) audit(session, 'bekijkt', key(number));
      return who(session);
    },

    'POST /api/support/link': async req => {
      const { number } = await body(req);
      const session = staff(req);
      const client = auth.customer(number);
      if (!client) throw new Failure(404, 'Onbekende klant.');
      audit(session, 'wachtwoordlink', client.number);
      return { url: `${config.url}/wachtwoord.html#token=${auth.issueLink(client.number, 7 * 24 * HOUR)}` };
    },
  };

  async function handle(req, res, next) {
    // Niet met new URL(): dat gooit een fout op adressen als "//[".
    const [pathname] = req.url.split('?', 1);
    if (!pathname.startsWith('/api/')) return next();
    const url = { searchParams: new URLSearchParams(req.url.slice(pathname.length)) };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      const route = routes[`${req.method} ${pathname}`];
      if (!route) throw new Failure(404, 'Niet gevonden.');
      const origin = req.headers.origin;
      if (req.method === 'POST' && origin && origin.replace(/^https?:\/\//, '') !== req.headers.host) {
        throw new Failure(403, 'Verzoek van een andere website geweigerd.');
      }
      res.end(JSON.stringify(await route(req, res, url)));
    } catch (error) {
      if (!(error instanceof Failure)) log(error);
      res.statusCode = error instanceof Failure ? error.status : 500;
      res.end(JSON.stringify({ error: error instanceof Failure ? error.message : 'Er ging iets mis.' }));
    }
  }

  return { handle, store, auth };
}
