// E-mail. Lokaal wordt elk bericht als tekstbestand in de outbox gezet.
// Voor de echte hosting moet sendMail() aan een SMTP-server gekoppeld worden.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export function sendMail(config, { to, subject, text }, log = console.log) {
  fs.mkdirSync(config.outbox, { recursive: true });
  const file = path.join(config.outbox, `${Date.now()}-${crypto.randomBytes(3).toString('hex')}.txt`);
  fs.writeFileSync(file, `Aan: ${to}\nOnderwerp: ${subject}\n\n${text}\n`, { mode: 0o600 });
  log(`E-mail klaargezet: ${file}`);
  return file;
}
