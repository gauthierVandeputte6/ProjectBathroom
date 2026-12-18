// Enkel voor de build: maakt van elke pagina gewone HTML.
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App.jsx';
import { buildPages } from './pages/index.jsx';
import { hasHero } from './router.js';

export function prerender() {
  const pages = buildPages();
  return [...pages.values()].map((page) => ({
    name: page.name,
    title: page.title,
    desc: page.desc,
    noindex: page.noindex,
    hasHero: hasHero(page),
    html: renderToString(
      <StrictMode>
        <App pages={pages} initial={page.name} />
      </StrictMode>
    ),
  }));
}
