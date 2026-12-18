// Tests voor het dealerportaal. Draaien met "npm test". Alle gegevens zijn verzonnen
// en alles wordt in een tijdelijke map geschreven.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createApp } from '../server/app.js';
import { createAuth } from '../server/auth.js';
import { config } from '../server/config.js';
import { parseCustomers, parseDealers, parseOrders } from '../server/csv.js';
import { runImport } from '../server/import.js';

const DEMO = fileURLToPath(new URL('../server/demo', import.meta.url));
const temps = [];
const servers = [];
const quiet = () => {};

after(() => {
  for (const server of servers) {
    server.closeAllConnections();
    server.close();
  }
  for (const dir of temps) fs.rmSync(dir, { recursive: true, force: true });
});

function temp() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'alke-test-'));
  temps.push(dir);
  return dir;
}

// Een eigen instelling per test: lege gegevensmap en (standaard) geen dealerlijst.
function settings(env = {}) {
  const base = temp();
  return { ...config({ PORTAAL_DATA: base, ...env }), siteJs: temp() };
}

async function start(setup = settings(), { demo = true } = {}) {
  const log = [];
  const app = createApp(setup, line => log.push(line));
  if (demo) await runImport({ config: setup, store: app.store, dir: DEMO, log: quiet });
  const server = http.createServer((req, res) => app.handle(req, res, () => {
    res.statusCode = 299;
    res.end('site');
  }));
  servers.push(server);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const host = `127.0.0.1:${port}`;

  // Een "browser" met een eigen cookie.
  function client() {
    let cookie = '';
    return async (url, body, headers = {}) => {
      const response = await fetch(`http://${host}/api/${url}`, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(cookie ? { Cookie: cookie } : {}),
          ...headers,
        },
        body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
      });
      const set = response.headers.get('set-cookie');
      if (set) cookie = set.split(';')[0];
      return { status: response.status, data: await response.json(), headers: response.headers };
    };
  }

  return { app, config: setup, client, port, host, log };
}

const linkToken = url => url.split('#token=')[1];

function mails(setup) {
  if (!fs.existsSync(setup.outbox)) return [];
  return fs.readdirSync(setup.outbox).map(name => fs.readFileSync(path.join(setup.outbox, name), 'utf8'));
}

// Ruwe HTTP-aanvraag, voor adressen die fetch zelf zou rechtzetten.
function raw(port, target) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: target }, res => {
      res.resume();
      res.on('end', () => resolve(res.statusCode));
    });
    req.on('error', reject);
    req.setTimeout(2000, () => req.destroy(new Error('geen antwoord')));
    req.end();
  });
}

describe('CSV lezen', () => {
  it('dealers: BOM, opvulspaties, puntkomma in het e-mailveld', () => {
    const csv = '﻿Zaak Een  ;Straat 1 ;9000 ;Gent ;B ;000 ;a@example.com; b@example.com ;Oost-Vlaanderen\r\n\r\n';
    const { items, total, bad } = parseDealers(Buffer.from(csv));
    assert.equal(total, 1);
    assert.equal(bad, 0);
    assert.equal(items[0].name, 'Zaak Een');
    assert.equal(items[0].country, 'BE');
    assert.equal(items[0].email, 'a@example.com, b@example.com');
    assert.equal(items[0].province, 'Oost-Vlaanderen');
  });

  it('leest ook Windows-1252', () => {
    const csv = Buffer.from('Caf\xe9;Rue 1;1000;Li\xe8ge;B;0;x@example.com;Luik', 'latin1');
    assert.equal(parseDealers(csv).items[0].name, 'Café');
  });

  it('klanten: enkel een e-mailadres, nooit een wachtwoord', () => {
    const line = 'guid;123;Naam;Straat;9000;Gent;B;0;0;';
    assert.equal(parseCustomers(Buffer.from(`${line}Info@Example.com`)).items[0].email, 'info@example.com');
    const website = parseCustomers(Buffer.from(`${line}geheim;wachtwoord`)).items[0];
    assert.equal(website.email, '');
    assert.equal('password' in website, false);
  });

  it('bestellingen: puntkomma in de klantreferentie en datums', () => {
    const csv = 'o1;c1;2026;REF;123;deel een;deel twee;Model;5/03/2026 0:00:00;1112;;In behandeling';
    const [order] = parseOrders(Buffer.from(csv)).items;
    assert.equal(order.clientReference, 'deel een;deel twee');
    assert.equal(order.date, '2026-03-05');
    assert.equal(order.status, 'In behandeling');
  });

  it('telt onleesbare regels', () => {
    assert.deepEqual(parseOrders(Buffer.from('rommel\nnog;meer')), { items: [], total: 2, bad: 2, duplicates: 0 });
  });
});

describe('import', () => {
  it('verwerkt de testbestanden en wist ze op vraag', async () => {
    const setup = settings();
    const { app } = await start(setup, { demo: false });
    fs.mkdirSync(setup.importDir, { recursive: true });
    for (const name of fs.readdirSync(DEMO)) fs.copyFileSync(path.join(DEMO, name), path.join(setup.importDir, name));
    const done = await runImport({ config: setup, store: app.store, remove: true, log: quiet });
    assert.deepEqual(done.map(r => [r.name, r.count, r.bad]), [['customers', 2, 0], ['orders', 5, 0]]);
    assert.deepEqual(fs.readdirSync(setup.importDir), []);
  });

  it('weigert een kapot bestand en houdt de vorige gegevens', async () => {
    const { app, config: setup } = await start();
    const dir = temp();
    fs.writeFileSync(path.join(dir, 'ordweb.csv'), '<html>fout</html>\n');
    const [report] = await runImport({ config: setup, store: app.store, dir, remove: true, log: quiet });
    assert.match(report.error, /geweigerd/);
    assert.equal(app.store.read('orders').items.length, 5);
    assert.equal(fs.existsSync(path.join(dir, 'ordweb.csv')), true);
  });

  it('slaat een bestand over dat nog geüpload kan worden', async () => {
    const { app, config: setup } = await start(settings(), { demo: false });
    const dir = temp();
    fs.copyFileSync(path.join(DEMO, 'ordweb.csv'), path.join(dir, 'ordweb.csv'));
    fs.utimesSync(path.join(dir, 'ordweb.csv'), new Date(), new Date());
    assert.deepEqual(await runImport({ config: setup, store: app.store, dir, minAge: 60_000, log: quiet }), []);
  });

  it('bewaart nooit een wachtwoord uit klaweb.csv', async () => {
    const setup = settings();
    const { app, client } = await start(setup, { demo: false });
    const dir = temp();
    fs.writeFileSync(path.join(dir, 'klaweb.csv'), 'g1;555;Zaak;Straat;9000;Gent;B;0;0;zeer-geheim-woord\n');
    await runImport({ config: setup, store: app.store, dir, remove: true, log: quiet });
    for (const name of fs.readdirSync(setup.dataDir)) {
      assert.doesNotMatch(fs.readFileSync(path.join(setup.dataDir, name), 'utf8'), /zeer-geheim-woord/);
    }
    assert.equal((await client()('login', { login: '555', password: 'zeer-geheim-woord' })).status, 401);
  });

  it('negeert een dubbele bestelling en een tweede verwerking van hetzelfde bestand', async () => {
    const setup = settings();
    const { app } = await start(setup, { demo: false });
    const dir = temp();
    const line = 'o1;c1;2026;REF;555;Klant;Model;5/03/2026 0:00:00;1112;;In behandeling';
    fs.writeFileSync(path.join(dir, 'ordweb.csv'), `${line}\n${line}\no2;c1;2026;REF2;555;Klant;Model;6/03/2026 0:00:00;1112;;Navragen\n`);
    await runImport({ config: setup, store: app.store, dir, log: quiet });
    await runImport({ config: setup, store: app.store, dir, log: quiet });
    assert.equal(app.store.read('orders').items.length, 2);
    assert.equal(app.store.read('status').orders.duplicates, 1);
  });

  it('weigert een leeg of kapot bestand, houdt de vorige gegevens en verwittigt IT', async () => {
    const setup = settings({ PORTAAL_IT_MAIL: 'it@example.com' });
    const { app } = await start(setup);
    const before = app.store.read('orders').items.length;
    const lastOk = app.store.read('status').orders.lastOk;
    assert.ok(before > 0 && lastOk);
    for (const content of ['', 'rommel zonder puntkomma\nnog meer rommel\n']) {
      const dir = temp();
      fs.writeFileSync(path.join(dir, 'ordweb.csv'), content);
      await runImport({ config: setup, store: app.store, dir, log: quiet });
      assert.equal(app.store.read('orders').items.length, before);
      assert.equal(app.store.read('status').orders.lastOk, lastOk);
      assert.ok(app.store.read('status').orders.error);
    }
    assert.ok(mails(setup).some(mail => mail.includes('it@example.com') && /geweigerd|mislukt/.test(mail)));
  });

  it('weigert regels zonder klantnummer', () => {
    const csv = 'o1;c1;2026;REF;;Klant;Model;5/03/2026 0:00:00;1112;;In behandeling';
    assert.deepEqual(parseOrders(Buffer.from(csv)).items, []);
    assert.deepEqual(parseCustomers(Buffer.from('g;;Naam;Straat;9000;Gent;B;0;0;a@example.com')).items, []);
  });
});

describe('dealerlijst', () => {
  const rows = [];
  for (let i = 0; i < 60; i++) {
    rows.push(`Zaak ${i};Geheimstraat ${i};${9000 + (i % 40)};Gent;B;09 111 22 ${String(i).padStart(2, '0')};verborgen${i}@example.com;Oost-Vlaanderen`);
  }

  it('zoekt op postcode en geeft enkel de dichtstbijzijnde dealers zonder adres of contactgegevens', async () => {
    const setup = { ...settings(), siteJs: config().siteJs };
    const { app, client, config: used } = await start(setup, { demo: false });
    const dir = temp();
    fs.writeFileSync(path.join(dir, 'klantenAlke.csv'), rows.join('\n') + '\n');
    await runImport({ config: used, store: app.store, dir, log: quiet });
    const browser = client();
    const found = await browser('dealers/search', { country: 'BE', q: '9000' });
    assert.equal(found.status, 200);
    assert.ok(found.data.origin);
    assert.ok(found.data.items.length > 0 && found.data.items.length <= 48);
    assert.doesNotMatch(JSON.stringify(found.data), /Geheimstraat|111 22|verborgen/);
    const distances = found.data.items.map(item => item.d);
    assert.deepEqual(distances, [...distances].sort((a, b) => a - b));
    assert.equal((await browser('dealers')).status, 404);
    const details = await browser('dealers/details', { id: found.data.items[0].id });
    assert.match(details.data.s, /^Geheimstraat/);
    assert.equal((await browser('dealers/details', { id: 'bestaat-niet' })).status, 404);
  });

  it('weigert ongeldige postcodes en geeft niets terug zonder resultaat', async () => {
    const { client } = await start(settings(), { demo: false });
    const browser = client();
    assert.equal((await browser('dealers/search', { country: 'BE', q: 'x'.repeat(40) })).status, 400);
    const none = await browser('dealers/search', { country: 'BE', q: 'abc' });
    assert.equal(none.status, 200);
    assert.equal(none.data.origin, null);
    assert.deepEqual(none.data.items, []);
  });

  it('begrenst het aantal opgevraagde adressen', async () => {
    const { client } = await start(settings(), { demo: false });
    const browser = client();
    const statuses = [];
    for (let i = 0; i < 16; i++) statuses.push((await browser('dealers/details', { id: 'x' })).status);
    assert.equal(statuses.at(-2), 404);
    assert.equal(statuses.at(-1), 429);
  });
});

describe('aanmelden en bestellingen', () => {
  async function activate(browser, app, number, password = 'een-lang-wachtwoord') {
    const token = createAuth(app.store).issueLink(number, 60_000);
    assert.equal((await browser('password/set', { token, password })).status, 200);
    return browser('login', { login: number, password });
  }

  it('een dealer ziet alleen de eigen bestellingen', async () => {
    const { app, client } = await start();
    const browser = client();
    assert.equal((await browser('orders')).status, 401);
    const login = await activate(browser, app, '90001');
    assert.equal(login.data.user.type, 'dealer');
    assert.match(login.headers.get('set-cookie'), /HttpOnly; SameSite=Lax$/);
    const { data } = await browser('orders');
    assert.equal(data.orders.length, 4);
    assert.ok(data.orders.every(o => !o.reference.includes('2001')));
    assert.equal(data.orders[0].date, '2026-12-02');
    assert.equal((await browser('support/customers')).status, 403);
    await browser('logout', {});
    assert.equal((await browser('orders')).status, 401);
  });

  it('de wachtwoordlink werkt één keer en komt per e-mail', async () => {
    const { client, config: setup } = await start(settings({ PORTAAL_URL: 'https://voorbeeld.example/' }));
    const browser = client();
    assert.deepEqual((await browser('password/request', { login: '90001' })).data, { ok: true });
    assert.deepEqual((await browser('password/request', { login: 'onbekend' })).data, { ok: true });
    const sent = mails(setup);
    assert.equal(sent.length, 1);
    assert.match(sent[0], /^Aan: demo@example\.com/);
    const token = linkToken(sent[0].match(/https:\/\/voorbeeld\.example\/wachtwoord\.html#token=\S+/)[0]);
    assert.equal((await browser('password/set', { token, password: 'kort' })).status, 400);
    assert.equal((await browser('password/set', { token, password: 'lang-genoeg-zo' })).status, 200);
    assert.equal((await browser('password/set', { token, password: 'nog-een-andere' })).status, 400);
    const login = await browser('login', { login: ' 90001 ', password: 'lang-genoeg-zo' });
    assert.match(login.headers.get('set-cookie'), /; Secure$/);
  });

  it('stopt na vijf foute pogingen', async () => {
    const { client } = await start();
    const browser = client();
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await browser('login', { login: '90001', password: 'fout' })).status);
    assert.deepEqual(statuses, [401, 401, 401, 401, 401, 429]);
  });

  it('een medewerker van Alke kan als klant meekijken', async () => {
    const { app, client } = await start();
    await app.auth.addSupport('dries', 'support-wachtwoord');
    const browser = client();
    await browser('login', { login: 'Dries', password: 'support-wachtwoord' });
    assert.equal((await browser('orders')).status, 404);
    const list = await browser('support/customers?q=test');
    assert.deepEqual(list.data.customers.map(c => c.number), ['90002']);
    assert.equal((await browser('support/view', { number: '12345' })).status, 404);
    await browser('support/view', { number: '90002' });
    assert.equal((await browser('orders')).data.orders.length, 1);
    const link = await browser('support/link', { number: '90002' });
    assert.match(link.data.url, /wachtwoord\.html#token=/);
    app.auth.removeSupport('dries');
    assert.equal((await browser('orders')).status, 401);
  });

  it('een dealer krijgt van een bestelling enkel nummer, datum en status', async () => {
    const { app, client } = await start();
    const browser = client();
    await activate(browser, app, '90001');
    for (const order of (await browser('orders')).data.orders) {
      assert.deepEqual(Object.keys(order).sort(), ['date', 'id', 'reference', 'status', 'year']);
    }
  });

  it('dealer A ziet de bestellingen van dealer B niet, ook niet met een eigen adres', async () => {
    const { app, client } = await start();
    const browser = client();
    await activate(browser, app, '90001');
    const own = (await browser('orders')).data.orders.map(o => o.id);
    const other = (await browser('orders?customer=90002')).data.orders.map(o => o.id);
    assert.deepEqual(other, own);
    assert.equal((await browser('support/view', { number: '90002' })).status, 403);
    assert.equal((await browser('support/status')).status, 403);
    assert.deepEqual((await browser('orders')).data.orders.map(o => o.id), own);
  });

  it('support: logboek van raadplegingen en tijdstip van de laatste geldige import', async () => {
    const { app, client } = await start();
    await app.auth.addSupport('dries', 'support-wachtwoord');
    const browser = client();
    await browser('login', { login: 'dries', password: 'support-wachtwoord' });
    await browser('support/view', { number: '90002' });
    const { status, data } = await browser('support/status');
    assert.equal(status, 200);
    assert.deepEqual(data.imports.map(i => i.name), ['dealers', 'customers', 'orders']);
    assert.ok(data.imports.find(i => i.name === 'orders').lastOk);
    assert.equal(data.audit[0].staff, 'dries');
    assert.equal(data.audit[0].number, '90002');
    assert.equal(app.store.read('audit').length, 1);
  });

  it('een klant die uit klaweb.csv verdwijnt, is meteen afgemeld', async () => {
    const { app, client, config: setup } = await start();
    const browser = client();
    await activate(browser, app, '90001');
    const dir = temp();
    fs.writeFileSync(path.join(dir, 'klaweb.csv'), 'g;90002;Ander;Straat;9000;Gent;B;0;0;test@example.com\n');
    await runImport({ config: setup, store: app.store, dir, log: quiet });
    assert.equal((await browser('orders')).status, 401);
  });
});

describe('dealer zonder account', () => {
  const request = (extra = {}) => ({
    company: 'Test Badkamers', lastName: 'Voorbeeld', firstName: 'Vera', city: 'Gent', email: 'Vera@Example.com', phone: '', ...extra,
  });
  const staffBrowser = async (app, client) => {
    await app.auth.addSupport('dries', 'support-wachtwoord');
    const browser = client();
    await browser('login', { login: 'dries', password: 'support-wachtwoord' });
    return browser;
  };

  it('neemt een aanvraag aan, bevestigt per e-mail en geeft nooit toegang', async () => {
    const { app, client, config: setup } = await start(settings({ PORTAAL_IT_MAIL: 'it@example.com' }));
    const browser = client();
    assert.deepEqual((await browser('register', request())).data, { ok: true });
    assert.equal(app.store.read('registrations', []).length, 1);
    assert.equal(app.store.read('registrations', [])[0].email, 'vera@example.com');
    const sent = mails(setup);
    assert.equal(sent.length, 2);
    assert.ok(sent.some(m => /^Aan: vera@example\.com/.test(m) && !/token=/.test(m)));
    assert.ok(sent.some(m => /^Aan: it@example\.com/.test(m)));
    assert.equal((await browser('login', { login: 'vera@example.com', password: 'x' })).status, 401);
    assert.equal((await browser('orders')).status, 401);
  });

  it('controleert de invoer en weigert onzin', async () => {
    const { client } = await start();
    const browser = client();
    for (const bad of [{ company: '' }, { email: 'geen-adres' }, { city: 'x'.repeat(200) }, { firstName: 5 }, { lastName: ['a'] }]) {
      assert.equal((await browser('register', request(bad))).status, 400, JSON.stringify(bad));
    }
  });

  it('negeert het verborgen veld, dubbele aanvragen en gooit regeleinden weg', async () => {
    const { app, client, config: setup } = await start();
    const browser = client();
    assert.deepEqual((await browser('register', request({ website: 'https://spam.example' }))).data, { ok: true });
    assert.equal(app.store.read('registrations', []).length, 0);
    await browser('register', request({ company: 'Test\r\nBcc: kwaad@example.com' }));
    const again = await browser('register', request());
    assert.deepEqual(again.data, { ok: true });
    const saved = app.store.read('registrations', []);
    assert.equal(saved.length, 1);
    assert.equal(saved[0].company, 'Test Bcc: kwaad@example.com');
    assert.equal(mails(setup).length, 1);
  });

  it('stopt na vijf aanvragen per uur vanaf hetzelfde adres', async () => {
    const { client } = await start();
    const browser = client();
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await browser('register', request({ email: `a${i}@example.com` }))).status);
    assert.deepEqual(statuses, [200, 200, 200, 200, 200, 429]);
  });

  it('enkel medewerkers zien en behandelen aanvragen', async () => {
    const { client } = await start();
    const browser = client();
    await browser('register', request());
    assert.equal((await browser('support/registrations')).status, 401);
    assert.equal((await browser('support/registrations/approve', { id: 'x', number: '90002' })).status, 401);
    assert.equal((await browser('support/registrations/reject', { id: 'x' })).status, 401);
  });

  it('een dealer kan de aanvragen niet zien', async () => {
    const { app, client } = await start();
    const dealer = client();
    const token = createAuth(app.store).issueLink('90001', 60_000);
    await dealer('password/set', { token, password: 'een-lang-wachtwoord' });
    await dealer('login', { login: '90001', password: 'een-lang-wachtwoord' });
    assert.equal((await dealer('support/registrations')).status, 403);
  });

  it('goedkeuren koppelt aan een klantnummer en mailt de link naar de aanvrager', async () => {
    const { app, client, config: setup } = await start(settings({ PORTAAL_URL: 'https://voorbeeld.example' }));
    await client()('register', request({ company: 'Test Badkamers', email: 'vera@example.com' }));
    const staff = await staffBrowser(app, client);
    const list = (await staff('support/registrations')).data.registrations;
    assert.equal(list.length, 1);
    assert.equal(list[0].email, 'vera@example.com');
    assert.ok(Array.isArray(list[0].suggestions));
    assert.equal((await staff('support/registrations/approve', { id: list[0].id, number: '00000' })).status, 404);
    assert.equal((await staff('support/registrations/approve', { id: 'bestaat-niet', number: '90002' })).status, 404);
    assert.equal((await staff('support/registrations/approve', { id: list[0].id, number: '90002' })).status, 200);
    const link = mails(setup).find(m => /token=/.test(m));
    assert.match(link, /^Aan: vera@example\.com/);
    const token = linkToken(link.match(/https:\/\/voorbeeld\.example\/wachtwoord\.html#token=\S+/)[0]);
    const dealer = client();
    assert.equal((await dealer('password/set', { token, password: 'lang-genoeg-zo' })).status, 200);
    assert.equal((await dealer('login', { login: '90002', password: 'lang-genoeg-zo' })).status, 200);
    assert.equal((await staff('support/registrations')).data.registrations.length, 0);
    assert.equal((await staff('support/registrations/approve', { id: list[0].id, number: '90002' })).status, 404);
    assert.ok(app.store.read('audit', []).some(e => e.action === 'aanvraag goedgekeurd' && e.number === '90002'));
  });

  it('afwijzen stuurt geen link en sluit de aanvraag', async () => {
    const { app, client, config: setup } = await start();
    await client()('register', request());
    const staff = await staffBrowser(app, client);
    const [entry] = (await staff('support/registrations')).data.registrations;
    assert.equal((await staff('support/registrations/reject', { id: entry.id })).status, 200);
    assert.equal((await staff('support/registrations')).data.registrations.length, 0);
    assert.ok(!mails(setup).some(m => /token=/.test(m)));
    assert.equal(app.store.read('registrations', [])[0].status, 'rejected');
  });
});

describe('bescherming van de API', () => {
  it('weigert andere websites, formulieren en onleesbare invoer', async () => {
    const { client, host } = await start();
    const browser = client();
    const body = { login: '90001', password: 'x' };
    assert.equal((await browser('login', body, { Origin: 'https://kwaad.example' })).status, 403);
    assert.equal((await browser('login', body, { Origin: `http://${host}` })).status, 401);
    assert.equal((await browser('login', 'login=1', { 'Content-Type': 'application/x-www-form-urlencoded' })).status, 415);
    assert.equal((await browser('login', '{kapot')).status, 400);
    assert.equal((await browser('login', 'null')).status, 400);
    assert.equal((await browser('bestaat-niet')).status, 404);
    assert.equal((await browser('dealers/search', { country: 'BE', q: '9000' })).headers.get('cache-control'), 'no-store');
  });

  it('weigert te grote invoer', async () => {
    const { client } = await start();
    const answer = await client()('login', { login: '90001', password: 'x'.repeat(100_000) });
    assert.equal(answer.status, 413);
  });

  it('blijft overeind bij een vreemd adres', async () => {
    const { port } = await start();
    for (const target of ['//', '//[', '/\\', 'http://[', '/api/%']) {
      assert.ok(await raw(port, target) < 500, target);
    }
    assert.equal(await raw(port, '/index.html'), 299);
  });
});
