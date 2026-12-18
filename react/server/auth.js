// Aanmelden, sessies en wachtwoordlinks.
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(crypto.scrypt);
const IDLE = 8 * 60 * 60 * 1000;
export const MIN_PASSWORD = 10;

const random = () => crypto.randomBytes(32).toString('base64url');
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
const own = (object, key) => (Object.hasOwn(object, key) ? object[key] : undefined);
export const key = value => String(value ?? '').trim().toLowerCase();

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = await scrypt(password, salt, 32);
  return `${salt.toString('base64')}:${hash.toString('base64')}`;
}

async function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':').map(part => Buffer.from(part, 'base64'));
  return crypto.timingSafeEqual(await scrypt(password, salt, hash.length), hash);
}

// Hoogstens "max" pogingen per sleutel binnen het tijdvak.
export function limiter(max, windowMs) {
  const hits = new Map();
  const take = id => {
    const now = Date.now();
    if (hits.size > 5000) for (const [k, list] of hits) if (now - list.at(-1) > windowMs) hits.delete(k);
    const list = (hits.get(id) || []).filter(time => now - time < windowMs);
    const free = list.length < max;
    if (free) list.push(now);
    hits.set(id, list);
    return free;
  };
  take.reset = id => hits.delete(id);
  return take;
}

export function createAuth(store) {
  const sessions = new Map();
  // Voor onbekende accounts evenveel rekenwerk, zodat de responstijd niets verraadt.
  const dummy = hashPassword(random());

  const customer = number => store.read('customers', { items: [] }).items.find(c => key(c.number) === key(number));
  // Een account geldt alleen zolang dezelfde klant in de laatste klaweb.csv staat.
  const account = number => {
    const found = own(store.read('accounts', {}), key(number));
    const client = customer(number);
    return found && client && found.guid === client.guid ? found : undefined;
  };
  const support = name => own(store.read('support', {}), key(name));

  function start(type, id) {
    const token = random();
    sessions.set(token, { type, id: key(id), viewing: null, expires: Date.now() + IDLE });
    return token;
  }

  function drop(type, id) {
    for (const [token, session] of sessions) if (session.type === type && session.id === key(id)) sessions.delete(token);
  }

  return {
    customer,
    account,
    async login(name, password) {
      const staff = support(name);
      const found = staff || account(name);
      const ok = await verifyPassword(password, found ? found.hash : await dummy);
      return found && ok ? start(staff ? 'support' : 'dealer', name) : null;
    },
    session(token) {
      const session = sessions.get(token);
      if (!session) return null;
      const valid = session.expires > Date.now() && (session.type === 'support' ? support(session.id) : account(session.id));
      if (!valid) {
        sessions.delete(token);
        return null;
      }
      session.expires = Date.now() + IDLE;
      return session;
    },
    logout: token => sessions.delete(token),

    // Eenmalige link om een wachtwoord in te stellen. Alleen de hash wordt bewaard.
    issueLink(number, ttl) {
      const token = random();
      const tokens = Object.fromEntries(Object.entries(store.read('tokens', {}))
        .filter(([, t]) => t.expires > Date.now() && t.number !== key(number)));
      tokens[sha(token)] = { number: key(number), expires: Date.now() + ttl };
      store.write('tokens', tokens);
      return token;
    },
    async redeemLink(token, password) {
      const tokens = { ...store.read('tokens', {}) };
      const id = sha(String(token));
      const found = own(tokens, id);
      const client = found && found.expires > Date.now() ? customer(found.number) : null;
      if (!client) return null;
      // Meteen verbruiken, zodat twee gelijktijdige verzoeken niet allebei slagen.
      delete tokens[id];
      store.write('tokens', tokens);
      const hash = await hashPassword(password);
      store.write('accounts', { ...store.read('accounts', {}), [found.number]: { guid: client.guid, hash, setAt: new Date().toISOString() } });
      drop('dealer', found.number);
      return client.number;
    },

    async addSupport(name, password) {
      store.write('support', { ...store.read('support', {}), [key(name)]: { hash: await hashPassword(password) } });
    },
    removeSupport(name) {
      const all = { ...store.read('support', {}) };
      const existed = Object.hasOwn(all, key(name));
      delete all[key(name)];
      store.write('support', all);
      drop('support', name);
      return existed;
    },
  };
}
