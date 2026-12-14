// Kleine eigen router: gewone links (<a href="pagina.html">) wisselen van pagina zonder te herladen.
// Elke pagina bestaat ook als echt HTML-bestand, dus de adressen blijven dezelfde als vroeger.
import { useEffect, useLayoutEffect, useState } from 'react';
import { Hero, PageHead } from './components/basics.jsx';

// Begint de pagina met een grote foto? Dan krijgt <body> de klasse "has-hero".
export function hasHero(page) {
  if (page.name === 'index.html') return true;
  const first = page.main[0];
  return Boolean(first) && (first.type === Hero || (first.type === PageHead && Boolean(first.props.photo)));
}

export function pageName(pathname) {
  return pathname.slice(pathname.lastIndexOf('/') + 1) || 'index.html';
}

const newKey = () => Math.random().toString(36).slice(2);

function ensureKey() {
  if (history.state?.key === undefined) history.replaceState({ ...history.state, key: newKey() }, '');
  return history.state.key;
}

function setMeta(selector, value) {
  document.querySelector(selector)?.setAttribute('content', value);
}

export function useRouter(pages, initial) {
  const [route, setRoute] = useState({ name: initial, hash: '', y: null, samePage: false, id: 0 });
  const { name } = route;

  useLayoutEffect(() => {
    const page = pages.get(name);
    document.title = page.title;
    setMeta('meta[name="description"]', page.desc);
    setMeta('meta[property="og:title"]', page.title);
    setMeta('meta[property="og:description"]', page.desc);
    document.body.classList.toggle('has-hero', hasHero(page));
  }, [pages, name]);

  useEffect(() => {
    // De map waarin de site staat; die verandert niet tijdens het surfen.
    const base = new URL('.', location.href).pathname;
    const positions = new Map();
    let current = initial;
    let key = ensureKey();

    const pageFor = (url) => {
      if (url.protocol === 'file:' || url.origin !== location.origin || !url.pathname.startsWith(base)) return null;
      const found = url.pathname.slice(base.length) || 'index.html';
      return pages.has(found) ? found : null;
    };

    const show = (next, hash, y) => {
      const samePage = next === current;
      current = next;
      setRoute((old) => ({ name: next, hash, y, samePage, id: old.id + 1 }));
    };

    const onClick = (event) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href]');
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return;
      const url = new URL(link.href);
      const next = pageFor(url);
      if (!next) return;
      // Een anker op dezelfde pagina regelt de browser zelf.
      if (url.pathname === location.pathname && url.search === location.search && url.hash) return;
      event.preventDefault();
      positions.set(key, window.scrollY);
      history.scrollRestoration = 'manual';
      if (url.href !== location.href) {
        key = newKey();
        history.pushState({ key }, '', url.href);
      }
      document.activeElement?.blur?.();
      show(next, url.hash, null);
    };

    const onPop = () => {
      const next = pageFor(new URL(location.href));
      if (!next) return;
      positions.set(key, window.scrollY);
      key = ensureKey();
      const y = positions.get(key);
      if (next === current && y === undefined) return;
      show(next, location.hash, y ?? null);
    };

    // Na herladen mag de browser de scrollpositie weer zelf terugzetten.
    const onHide = () => { history.scrollRestoration = 'auto'; };

    document.addEventListener('click', onClick);
    window.addEventListener('popstate', onPop);
    window.addEventListener('pagehide', onHide);
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('pagehide', onHide);
    };
  }, [pages, initial]);

  // Na een paginawissel: naar het anker, de vorige positie of bovenaan.
  useEffect(() => {
    if (!route.id) return undefined;
    // Zelfde pagina: tabbladen en accordeons moeten het nieuwe anker nog horen.
    if (route.samePage) window.dispatchEvent(new HashChangeEvent('hashchange'));
    const frame = requestAnimationFrame(() => {
      if (route.y !== null) {
        window.scrollTo({ top: route.y, behavior: 'instant' });
        return;
      }
      const target = route.hash && document.getElementById(route.hash.slice(1));
      if (target) target.scrollIntoView({ behavior: 'instant' });
      else window.scrollTo({ top: 0, behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [route]);

  return name;
}
