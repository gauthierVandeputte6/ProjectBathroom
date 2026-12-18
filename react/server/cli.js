// Beheer vanaf de opdrachtregel:
//   npm run demo [-- --force]             verzonnen testklanten en -bestellingen laden
//   npm run import [-- <map>]             CSV-bestanden nu verwerken
//   npm run support -- add <naam>         account voor een medewerker van Alke
//   npm run support -- remove <naam>
//   npm run link -- <klantnummer>         wachtwoordlink voor een klant (7 dagen geldig)
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createAuth } from './auth.js';
import { config } from './config.js';
import { runImport } from './import.js';
import { createStore } from './store.js';

const settings = config();
const store = createStore(settings.dataDir);
const auth = createAuth(store);
const [command, ...args] = process.argv.slice(2);
const week = 7 * 24 * 60 * 60 * 1000;
const link = number => `${settings.url}/wachtwoord.html#token=${auth.issueLink(number, week)}`;

function stop(message) {
  console.error(message);
  process.exit(1);
}

if (command === 'import') {
  // Alleen uit de eigen importmap worden bestanden na verwerking gewist.
  const dir = args[0] ? path.resolve(args[0]) : settings.importDir;
  const done = await runImport({ config: settings, store, dir, remove: !args[0] });
  if (!done.length) console.log(`Niets te verwerken in ${dir}`);
  if (done.some(report => report.error)) process.exit(1);
} else if (command === 'demo') {
  if (store.read('customers', null) && !args.includes('--force')) {
    stop('Er staan al klantgegevens in het portaal. Voeg --force toe om die door testgegevens te vervangen.');
  }
  const dir = fileURLToPath(new URL('./demo', import.meta.url));
  await runImport({ config: settings, store, dir });
  console.log('\nStart "npm run dev" en open deze link om voor testklant 90001 een wachtwoord te kiezen:');
  console.log(link('90001'));
} else if (command === 'support' && ['add', 'remove'].includes(args[0])) {
  const name = args[1] || '';
  if (!/^[a-z][a-z0-9._-]{1,30}$/i.test(name)) stop('Geef een naam die met een letter begint, bv. dries.');
  if (args[0] === 'add') {
    const password = crypto.randomBytes(12).toString('base64url');
    await auth.addSupport(name, password);
    console.log(`Account "${name.toLowerCase()}" aangemaakt. Wachtwoord (wordt maar één keer getoond): ${password}`);
  } else {
    console.log(auth.removeSupport(name) ? 'Verwijderd.' : 'Die naam bestaat niet.');
  }
} else if (command === 'link') {
  const client = auth.customer(args[0]);
  if (!client) stop('Onbekend klantnummer.');
  console.log(link(client.number));
} else {
  stop('Gebruik: import [map] | demo [--force] | support add|remove <naam> | link <klantnummer>');
}
