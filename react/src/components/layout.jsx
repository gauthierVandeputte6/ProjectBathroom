// Header, menu, footer en "terug naar boven": op elke pagina hetzelfde.
import { Fragment, useEffect, useRef, useState } from 'react';
import { content, resolve, ext, telLink } from '../lib/content.js';

const site = content.site;

const collectionLinks = () =>
  content.collections.items.map((c) => [c.name, `collectie-${c.slug}.html`]);

const colorLinks = () => (content.colors ? [['Kleuren', 'kleuren.html']] : []);

function navItems() {
  return [
    ['Home', 'index.html'],
    ['Collecties', 'collecties.html', collectionLinks()],
    ['Producten', 'spiegels.html', [
      ['Spiegelkasten', 'spiegels.html'],
      ['Vrijhangende spiegels', 'vrijhangende-spiegels.html'],
      ['Toiletmeubel', 'new-flush-pure.html'],
      ['Extra comfort', 'extra-comfort.html'],
      ['Wastafelbladen', 'wastafelbladen.html'],
      ...colorLinks(),
    ]],
    ['Alke', 'over-alke.html'],
    ['Verkooppunten', 'dealers.html'],
    ['Contact', 'contact.html'],
  ];
}

function menuItems() {
  return [
    ['Collecties', [['Alle collecties', 'collecties.html'], ...collectionLinks()]],
    ['Spiegels & comfort', [
      ...content.mirrors.cabinets.map((c) => [c.name, `${c.slug}.html`]),
      ['Vrijhangende spiegels', 'vrijhangende-spiegels.html'],
      ['Extra comfort', 'extra-comfort.html'],
      ['Wastafelbladen', 'wastafelbladen.html'],
      ...colorLinks(),
    ]],
    ['Alke', [
      ['Over Alke', 'over-alke.html'],
      ['Nieuws', 'nieuws.html'],
      ['Brochures', 'brochures.html'],
      ['Onderhoud', 'onderhoud.html'],
      ['Montagehandleiding', 'doc:assembly'],
    ]],
    ['Contact', [
      ['Vind een dealer in uw buurt', 'dealers.html'],
      ['Algemeen', 'contact.html#algemeen'],
      ['Product info', 'contact.html#product-info'],
      ['Service aanvraag', 'contact.html#service'],
      ['Dealer worden', 'contact.html#dealer-worden'],
    ]],
  ];
}

function Links({ items, active }) {
  return (
    <ul>
      {items.map(([label, link]) => {
        const href = resolve(link);
        if (!href) return null;
        return (
          <li key={label}>
            <a href={href} aria-current={href === active ? 'page' : undefined} {...ext(href)}>{label}</a>
          </li>
        );
      })}
    </ul>
  );
}

const Logo = ({ alt }) => <img src="assets/img/logo.png" width="170" height="93" alt={alt} />;

function Header({ active, open, onToggle, burgerRef }) {
  const ref = useRef(null);

  useEffect(() => {
    const header = ref.current;
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      header.classList.toggle('is-solid', y > 40);
      header.classList.toggle('is-hidden', y > 500 && y > lastY && !header.contains(document.activeElement));
      lastY = y;
    };
    const onFocus = () => header.classList.remove('is-hidden');
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    header.addEventListener('focusin', onFocus);
    return () => {
      window.removeEventListener('scroll', onScroll);
      header.removeEventListener('focusin', onFocus);
    };
  }, []);

  return (
    <header className="header" ref={ref}>
      <a className="logo" href="index.html" aria-label="Alke, naar de startpagina"><Logo alt="Alke bathroom furniture" /></a>
      <nav className="nav" aria-label="Hoofdmenu">
        {navItems().map(([label, href, sub]) => {
          if (!sub) {
            return <a key={label} href={href} aria-current={href === active ? 'page' : undefined}>{label}</a>;
          }
          const current = active === href || sub.some(([, h]) => h === active);
          return (
            <div className="nav-dd" key={label}>
              <a href={href} aria-current={current ? 'true' : undefined}>{label}</a>
              <ul className="dd">
                {sub.map(([text, link]) => (
                  <li key={link}><a href={link} aria-current={link === active ? 'page' : undefined}>{text}</a></li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>
      <button className="burger" type="button" aria-expanded={open} aria-controls="menu" aria-label="Menu openen"
        ref={burgerRef} onClick={onToggle}><span></span><span></span><span></span></button>
    </header>
  );
}

function Menu({ active, open, onClose, menuRef, closeRef }) {
  const foot = [
    <div className="lang" key="lang">
      <a href="index.html" aria-current="true" lang="nl">NL</a>
      {site.fr_url && <a href={site.fr_url} lang="fr" hrefLang="fr" {...ext(site.fr_url)}>FR</a>}
    </div>,
    ...[['Dealer log in', 'portal.html'], ['Registreren', 'registreren.html'], ['Facebook', site.facebook], ['Instagram', site.instagram]]
      .filter(([, url]) => url)
      .map(([label, url]) => <a key={label} href={url} {...ext(url)}>{label}</a>),
  ];

  return (
    <div className="menu" id="menu" role="dialog" aria-modal="true" aria-label="Menu" ref={menuRef}
      onClick={(e) => { if (e.target.closest('a')) onClose(false); }}>
      <div className="menu-top">
        <a href="index.html"><Logo alt="Alke" /></a>
        <button className="menu-close" type="button" ref={closeRef} onClick={() => onClose(true)}>Sluiten</button>
      </div>
      <div className="menu-grid">
        {menuItems().map(([title, items]) => (
          <div key={title}><h2>{title}</h2><Links items={items} active={active} /></div>
        ))}
      </div>
      <div className="menu-foot">
        {foot.map((item, i) => <Fragment key={item.key}>{i > 0 && '\n'}{item}</Fragment>)}
      </div>
    </div>
  );
}

function Footer() {
  const address = [...site.address];
  const columns = [
    ['Collecties', collectionLinks()],
    ['Over Alke', [
      ['Over Alke', 'over-alke.html'],
      ['Nieuws', 'nieuws.html'],
      ['Brochures', 'brochures.html'],
      ['Facebook', site.facebook],
      ['Instagram', site.instagram],
      ['Dekeyzer keukens', site.sister_url],
    ]],
    ['Producten', [
      ['Spiegelkasten', 'spiegels.html'],
      ['Vrijhangende spiegels', 'vrijhangende-spiegels.html'],
      ['Toiletmeubel', 'new-flush-pure.html'],
      ['Extra comfort', 'extra-comfort.html'],
      ['Wastafelbladen', 'wastafelbladen.html'],
      ...colorLinks(),
    ]],
    ['Service & hulp', [
      ['Vind een dealer', 'dealers.html'],
      ['Contact', 'contact.html'],
      ['Product info', 'contact.html#product-info'],
      ['Service aanvraag', 'contact.html#service'],
      ['Onderhoud', 'onderhoud.html'],
      ['Montagehandleiding', 'doc:assembly'],
      ['Dealer log in', 'portal.html'],
      ['Dealer registreren', 'registreren.html'],
    ]],
  ];

  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <h2>Alke Experience Center</h2>
          <address>
            {address.map((line, i) => <Fragment key={i}>{i > 0 && <br />}{line}</Fragment>)}
            <br /><a href={telLink(site.phone)}>{`T ${site.phone}`}</a>
            <br /><a href={`mailto:${site.email}`}>{site.email}</a>
            {(site.hours || []).map((hour, i) => <Fragment key={i}><br />{hour}</Fragment>)}
          </address>
        </div>
        {columns.map(([title, items]) => (
          <div key={title}><h2>{title}</h2><Links items={items} active="" /></div>
        ))}
      </div>
      <div className="footer-bottom">
        <span suppressHydrationWarning>{`© Alke ${new Date().getFullYear()} — Group De Keyzer`}</span>
        <nav aria-label="Juridisch"><a href="privacy.html#cookies">Cookiebeleid</a><a href="privacy.html">Privacybeleid</a></nav>
      </div>
    </footer>
  );
}

function TopButton() {
  const ref = useRef(null);

  useEffect(() => {
    const onScroll = () => ref.current.classList.toggle('is-on', window.scrollY > 900);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button className="totop" type="button" aria-label="Terug naar boven" ref={ref}
      onClick={() => window.scrollTo({ top: 0 })}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    </button>
  );
}

// Alles rond de pagina-inhoud. header, menu, main, footer en knop blijven broers van elkaar (CSS rekent daarop).
export function Layout({ name, active, children }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const burgerRef = useRef(null);
  const closeRef = useRef(null);
  const focusBurger = useRef(false);
  const first = useRef(true);

  const close = (focus) => {
    focusBurger.current = focus;
    setOpen(false);
  };

  useEffect(() => {
    const menu = menuRef.current;
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    document.body.classList.toggle('menu-open', open);
    const behind = document.querySelectorAll('#root > header, #root > main, #root > footer, #root > .totop');
    behind.forEach((el) => { el.inert = open; });
    if (first.current) {
      first.current = false;
      return undefined;
    }
    if (!open) {
      if (focusBurger.current) burgerRef.current.focus();
      return undefined;
    }
    const timer = setTimeout(() => closeRef.current.focus(), 60);
    const onKey = (e) => { if (e.key === 'Escape') close(true); };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Ook bij "vorige/volgende" in de browser gaat het menu dicht.
  useEffect(() => { close(false); }, [name]);

  return (
    <>
      <a className="skip" href="#inhoud">Naar de inhoud</a>
      <Header active={active} open={open} burgerRef={burgerRef}
        onToggle={() => (open ? close(true) : setOpen(true))} />
      <Menu active={active} open={open} onClose={close} menuRef={menuRef} closeRef={closeRef} />
      <main id="inhoud" key={name}>{children}</main>
      <Footer />
      <TopButton />
    </>
  );
}
