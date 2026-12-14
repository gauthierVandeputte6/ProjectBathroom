import { cloneElement } from 'react';
import { content, ext, photo, resolve } from '../lib/content.js';

/* ---------- Kleine bouwstenen ---------- */

export function Img({ photo: ref, alt = '', sizes = '100vw', eager = false }) {
  if (!ref) return null;
  const e = photo(ref);
  const src = `assets/img/${ref}.webp`;
  return (
    <img
      src={src}
      srcSet={e.s ? `assets/img/${ref}-s.webp 800w, ${src} ${e.w}w` : undefined}
      sizes={e.s ? sizes : undefined}
      width={e.w}
      height={e.h}
      alt={alt}
      fetchPriority={eager ? 'high' : undefined}
      loading={eager ? undefined : 'lazy'}
    />
  );
}

export const paras = (list) => (list || []).map((p, i) => <p key={i}>{p}</p>);

export function Deco({ kind, parallax }) {
  const classes = ['deco', ...kind.split(' ').map((k) => `deco-${k}`)].join(' ');
  return <span className={classes} aria-hidden="true" data-parallax={parallax} />;
}

/* Knoppen: [label, link]. Lege labels of links vallen weg. */
export function Btns({ items }) {
  const shown = items
    .map(([label, link]) => [label, resolve(link)])
    .filter(([label, href]) => label && href);
  if (!shown.length) return null;
  return (
    <div className="btns">
      {shown.map(([label, href], i) => (
        <a key={i} className="btn" href={href} {...ext(href)}>{label}</a>
      ))}
    </div>
  );
}

export function Button({ b }) {
  return b ? <Btns items={[[b.label || '', b.link || '']]} /> : null;
}

export function Crumbs({ items }) {
  return (
    <nav className="crumbs" aria-label="Kruimelpad">
      <a href="index.html">Home</a>
      {items.map(([label, href], i) =>
        href ? <a key={i} href={href}>{label}</a> : <span key={i}>{label}</span>
      )}
    </nav>
  );
}

/* ---------- Koppen ---------- */

export function Hero({ photo: ref, title, text = '', crumb, short = true, buttons, alt, kicker, head = false }) {
  const tag = kicker ?? (short ? '' : 'Alke / Badkamermeubelen uit Menen');
  return (
    <section className={`hero${short ? ' hero--short' : ''}${head ? ' hero--head' : ''}`}>
      <Img photo={ref} alt={alt || title} eager />
      <Deco kind="bar" />
      <Deco kind="line line--bottom line--light" />
      <div className="hero-text">
        {tag && <p className="kicker">{tag}</p>}
        {crumb}
        <h1>{title}</h1>
        {text && <p>{text}</p>}
        {buttons}
      </div>
      {!short && (
        <button className="scroll-hint" type="button">
          Scroll om te ontdekken <span aria-hidden="true">↓</span>
        </button>
      )}
    </section>
  );
}

export function PageHead({ title, text = '', crumb, photo: ref }) {
  if (ref) return <Hero photo={ref} title={title} text={text} crumb={crumb} head />;
  return (
    <div className="page-head">
      <Deco kind="ring ring--head" parallax="0.1" />
      {crumb}
      <h1>{title}</h1>
      {text && <p>{text}</p>}
    </div>
  );
}

export function SectionHead({ title, text = '' }) {
  return (
    <div className="section-head reveal">
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}

export function VLabel({ text, right = false }) {
  if (!text) return null;
  return (
    <div className={`vlabel${right ? ' vlabel--right' : ''}`} aria-hidden="true">
      <span>{text}</span>
    </div>
  );
}

/* ---------- Secties ---------- */

const SECTION_DECO = [
  <Deco key="deco" kind="ring ring--left" parallax="0.1" />,
  <Deco key="deco" kind="line line--r" />,
  <Deco key="deco" kind="ring ring--right" parallax="0.14" />,
  <Deco key="deco" kind="line line--l" />,
];

/* Geeft elke sectie met class "section", van boven naar onder, de volgende versiering. */
export function decorate(blocks) {
  let n = 0;
  return blocks.filter(Boolean).map((block, i) =>
    block.type.decorated
      ? cloneElement(block, { key: i, deco: SECTION_DECO[n++ % SECTION_DECO.length] })
      : cloneElement(block, { key: i })
  );
}

export function Section({ deco, wrap = 'wrap', head, label, right, children }) {
  return (
    <section className="section">
      {deco}
      <VLabel text={label} right={right} />
      {head}
      <div className={wrap}>{children}</div>
    </section>
  );
}
Section.decorated = true;

export function Flank({ deco, left, right, label, children }) {
  const sizes = '(max-width: 1100px) 50vw, 25vw';
  return (
    <section className="section">
      {deco}
      <VLabel text={label} />
      <div className="flank">
        {left && (
          <figure className="flank-img flank-img--l reveal" data-parallax="0.07">
            <Img photo={left} sizes={sizes} />
          </figure>
        )}
        <div className="flank-copy reveal">{children}</div>
        {right && (
          <figure className="flank-img flank-img--r reveal" data-parallax="-0.07">
            <Img photo={right} sizes={sizes} />
          </figure>
        )}
      </div>
    </section>
  );
}
Flank.decorated = true;

export function Band({ photo: ref, children }) {
  return (
    <section className="band">
      <Img photo={ref} />
      <div className="wrap">{children}</div>
    </section>
  );
}

export function Row({ photo: ref, alt = '', flip = false, tall = false, id, children }) {
  const classes = ['row', flip && 'row--flip', tall && 'row--tall', !ref && 'row--solo', 'reveal']
    .filter(Boolean)
    .join(' ');
  return (
    <div className={classes} id={id || undefined}>
      <div className="copy">{children}</div>
      {ref && (
        <figure className="media">
          <Img photo={ref} alt={alt} sizes="(max-width: 800px) 100vw, 55vw" />
        </figure>
      )}
    </div>
  );
}

/* ---------- Kaarten, foto's, bestanden ---------- */

export function Card({ href, photo: ref, title, text = '', more = 'Ontdek', contain = false, isNew = false }) {
  const url = resolve(href);
  return (
    <li className="reveal">
      <a className={`card${contain ? ' card--contain' : ''}`} href={url} {...ext(url)}>
        <figure>
          <Img photo={ref} alt={title} sizes="(max-width: 600px) 100vw, 40vw" />
          {isNew && <span className="tag">Nieuw</span>}
        </figure>
        <h3>{title}</h3>
        {text && <p>{text}</p>}
        <span className="btn">{more}</span>
      </a>
    </li>
  );
}

export function Cards({ mod = '', children }) {
  return <ul className={`cards${mod ? ` cards--${mod}` : ''}`}>{children}</ul>;
}

export function Gallery({ photos, title, mod = '' }) {
  if (!photos || !photos.length) return null;
  return (
    <div className={`gallery${mod ? ` gallery--${mod}` : ''}`} data-gallery="">
      {photos.map((ref, i) => (
        <a key={i} href={`assets/img/${ref}.webp`}>
          <Img photo={ref} alt={`${title} — foto ${ref.split('-').pop()}`} sizes="(max-width: 600px) 100vw, 33vw" />
        </a>
      ))}
    </div>
  );
}

/* Alleen de bestanden met een label én een link. Lege lijst betekent: niets tonen. */
export const fileItems = (items) =>
  (items || [])
    .map((f) => ({ label: f.label, href: resolve(f.url) }))
    .filter((f) => f.label && f.href);

export function Files({ items }) {
  const shown = fileItems(items);
  if (!shown.length) return null;
  return (
    <ul className="files">
      {shown.map((f, i) => (
        <li key={i}>
          <a href={f.href} {...ext(f.href)}>
            {f.label} <small>{f.href.startsWith('mailto:') ? 'E-mail' : 'PDF'}</small>
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Dl({ items }) {
  if (!items || !items.length) return null;
  return (
    <dl className="dl-list">
      {items.map(([term, value], i) => (
        <div key={i}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Facts({ items }) {
  if (!items || !items.length) return null;
  return (
    <ul className={`facts${items.length === 3 ? ' facts--3' : ''} reveal`}>
      {items.map((f, i) => (
        <li key={i}>
          <strong>{f.number}</strong> {f.label}
        </li>
      ))}
    </ul>
  );
}

export function Table({ headers, rows }) {
  return (
    <div className="table-scroll">
      <table className="sizes">
        <thead>
          <tr>{headers.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              <th scope="row">{row[0]}</th>
              {row.slice(1).map((cell, j) => <td key={j}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Accordion({ items }) {
  return (
    <div className="accordion">
      {items.map((item) => (
        <details key={item.id} id={item.id}>
          <summary>{item.title}</summary>
          <div className="body">{item.body}</div>
        </details>
      ))}
    </div>
  );
}

/* ---------- Afsluiters ---------- */

export function Cta({ title, text }) {
  const c = content.site.cta;
  return (
    <section className="cta">
      <Img photo={c.photo} alt={c.alt || ''} />
      <Deco kind="bar" />
      <Deco kind="ring ring--cta" parallax="0.12" />
      <div className="reveal">
        <h2>{title || c.title}</h2>
        <p>{text || c.text}</p>
        <Btns items={[['Download de catalogus', 'doc:catalog'], ['Vind een dealer', 'dealers.html']]} />
      </div>
    </section>
  );
}

export function DealerBand() {
  return (
    <section className="section dealerband">
      <div className="wrap">
        <div className="dealerband-box">
          <div className="dealerband-text">
            <h2>Een Alke-dealer in uw buurt</h2>
            <p>Vul uw postcode in en ontdek meteen welke dealers het dichtst bij u zijn, met adres, telefoon en route.</p>
          </div>
          <form className="finder finder--home" action="dealers.html" method="get">
            <div className="field">
              <label htmlFor="home-pc">Uw postcode</label>
              <input id="home-pc" name="pc" type="text" inputMode="numeric" autoComplete="postal-code" maxLength="8" placeholder="bijvoorbeeld 9000" required />
            </div>
            <div className="field">
              <label htmlFor="home-land">Land</label>
              <select id="home-land" name="land"><CountryOptions /></select>
            </div>
            <button className="btn btn--solid" type="submit">Zoek dealers</button>
          </form>
        </div>
      </div>
    </section>
  );
}

export function CountryOptions() {
  return (
    <>
      <option value="BE">België</option>
      <option value="NL">Nederland</option>
      <option value="LU">Luxemburg</option>
      <option value="FR">Frankrijk</option>
    </>
  );
}
