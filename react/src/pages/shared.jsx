import { decorate, Btns, Card, Row } from '../components/basics.jsx';
import { modelImage } from '../lib/content.js';

export const FIGURE_SIZES = '(max-width: 800px) 100vw, 45vw';

/* Eén pagina: bestandsnaam, gegevens voor de <head>, inhoud en het actieve menu-item. */
export function page(name, title, desc, main, active = '') {
  return {
    name,
    title: name === 'index.html' ? title : `${title} | Alke badmeubelen`,
    desc,
    main: decorate(main.flat()),
    active,
  };
}

export const quoteButtons = () => (
  <Btns
    items={[
      ['Vraag meer info', 'contact.html#product-info'],
      ['Vind een dealer', 'dealers.html'],
    ]}
  />
);

export const collectionRow = (c, ref, alt, i) => (
  <Row key={c.slug} photo={ref} alt={alt} flip={i % 2 === 1}>
    <h2>{c.name}</h2>
    <p>{c.line}</p>
    {c.text?.length > 0 && <p>{c.text[0]}</p>}
    <Btns items={[[`Ontdek ${c.name}`, `collectie-${c.slug}.html`]]} />
  </Row>
);

export const modelCard = (m) => (
  <Card
    key={m.slug}
    href={`${m.slug}.html`}
    photo={modelImage(m)}
    title={m.name}
    text={m.tagline}
    isNew={!!m.new}
  />
);
