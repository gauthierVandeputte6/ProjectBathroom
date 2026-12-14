import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.jsx';
import { buildPages } from './pages/index.jsx';
import { pageName } from './router.js';

const pages = buildPages();
const root = document.getElementById('root');
// Na "npm run build" staat de paginanaam in de HTML; tijdens "npm run dev" komt ze uit het adres.
const wanted = root.dataset.page || pageName(location.pathname);
const initial = pages.has(wanted) ? wanted : '404.html';

const app = (
  <StrictMode>
    <App pages={pages} initial={initial} />
  </StrictMode>
);

if (root.dataset.page) hydrateRoot(root, app);
else createRoot(root).render(app);
