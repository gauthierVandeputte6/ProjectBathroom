import { BuildError } from '../lib/content.js';
import { collections } from './collections.jsx';
import { contact } from './contact.jsx';
import { colours, comfort, tops } from './guides.jsx';
import { home } from './home.jsx';
import { about, brochures, dealers, news, notFound, privacy } from './info.jsx';
import { password, portal, register } from './portal.jsx';
import { mirrors, models } from './products.jsx';

const NAME = /^[a-z0-9][a-z0-9-]*\.html$/;

/* Alle pagina's van de site, in dezelfde volgorde als de Python-build. */
export function buildPages() {
  const pages = [
    home(),
    ...collections(),
    ...models(),
    ...mirrors(),
    comfort(),
    colours(),
    ...tops(),
    brochures(),
    about(),
    news(),
    dealers(),
    contact(),
    privacy(),
    portal(),
    password(),
    register(),
    notFound(),
  ];

  const byName = new Map();
  for (const p of pages) {
    if (!NAME.test(p.name)) {
      throw new BuildError(`Ongeldige paginanaam: '${p.name}'. Gebruik enkel kleine letters, cijfers en streepjes.`);
    }
    if (byName.has(p.name)) {
      throw new BuildError(`Twee pagina's zouden '${p.name}' heten. Geef het model of de collectie een andere naam.`);
    }
    byName.set(p.name, p);
  }
  return byName;
}
