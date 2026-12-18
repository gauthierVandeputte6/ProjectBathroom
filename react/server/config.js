// Instellingen van het dealerportaal, via omgevingsvariabelen aan te passen.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));

export function config(env = process.env, defaultUrl = 'http://localhost:5173') {
  // Bewust buiten react/: deze gegevens mogen nooit als bestand op te vragen zijn.
  const base = env.PORTAAL_DATA ? path.resolve(env.PORTAAL_DATA) : path.join(ROOT, 'portaal-data');
  return {
    // Hier zet Alke de CSV-bestanden via (S)FTP neer.
    importDir: env.PORTAAL_IMPORT ? path.resolve(env.PORTAAL_IMPORT) : path.join(base, 'import'),
    dataDir: path.join(base, 'data'),
    outbox: path.join(base, 'outbox'),
    siteJs: path.join(ROOT, 'site', 'assets', 'js'),
    port: Number(env.PORT) || 8080,
    host: env.HOST || '127.0.0.1',
    // Adres in de e-mails. Komt nooit uit de Host-header van een bezoeker.
    url: (env.PORTAAL_URL || defaultUrl).replace(/\/+$/, ''),
    // Wie een melding krijgt als een import mislukt of geweigerd wordt (leeg: geen mail).
    itMail: (env.PORTAAL_IT_MAIL || '').trim(),
    // Wie een melding krijgt bij een nieuwe dealeraanvraag (leeg: PORTAAL_IT_MAIL, anders geen mail).
    supportMail: (env.PORTAAL_SUPPORT_MAIL || '').trim(),
    trustProxy: env.TRUST_PROXY === '1',
  };
}
