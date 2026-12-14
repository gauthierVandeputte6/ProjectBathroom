import {
  Btns, Button, Card, Cards, Crumbs, Cta, Facts, Files, Flank, PageHead, paras, Row, Section,
} from '../components/basics.jsx';
import DealerFinder from '../components/DealerFinder.jsx';
import { BuildError, content, resolve } from '../lib/content.js';
import { page } from './shared.jsx';

const crumb = (label) => <Crumbs items={[[label, '']]} />;

export function brochures() {
  const o = content.brochures;
  const extra = (o.extra || []).filter((f) => resolve(f.url));
  return page('brochures.html', o.title, o.description, [
    <PageHead title={o.title} text={o.text} crumb={crumb('Brochures')} photo={o.photo} />,
    <Section>
      <Cards>
        {o.items
          .filter((b) => resolve(b.link))
          .map((b, i) => (
            <Card key={i} href={b.link} photo={b.photo} title={b.title} text={b.text} more="Download PDF" contain />
          ))}
      </Cards>
    </Section>,
    extra.length ? (
      <Flank left={o.photo_left} right={o.photo_right}>
        <h2>{o.extra_title}</h2>
        <div className="left">
          <Files items={extra} />
        </div>
      </Flank>
    ) : null,
    <Cta />,
  ]);
}

export function about() {
  const o = content.about;
  return page(
    'over-alke.html',
    o.title,
    o.description,
    [
      <PageHead title={o.title} text={o.text} crumb={crumb('Over Alke')} photo={o.photo} />,
      <Section label={o.label}>
        {o.blocks.map((b, i) => (
          <Row key={i} photo={b.photo} alt={b.alt} flip={i % 2 === 1}>
            <h2>{b.title}</h2>
            {paras(b.paras)}
            {b.button && <Button b={b.button} />}
          </Row>
        ))}
      </Section>,
      <Section>
        <Facts items={o.facts} />
      </Section>,
      <Cta title={o.cta_title} text={o.cta_text} />,
    ],
    'over-alke.html'
  );
}

const MONTHS = [
  'januari', 'februari', 'maart', 'april', 'mei', 'juni',
  'juli', 'augustus', 'september', 'oktober', 'november', 'december',
];

function dutchDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  const [year, month, day] = match ? match.slice(1).map(Number) : [];
  const date = match && new Date(Date.UTC(year, month - 1, day));
  if (!date || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new BuildError(`Ongeldige datum bij een nieuwsbericht: '${iso}'.`);
  }
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

export function news() {
  const o = content.news;
  const fallback = content.about.blocks[0].photo;
  const items = [...o.items].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return page('nieuws.html', o.title, o.description, [
    <PageHead title={o.title} crumb={crumb('Nieuws')} photo={o.photo} />,
    <Section>
      <div className="news">
        {items.map((n, i) => (
          <Row key={n.id} id={n.id} photo={n.photo || fallback} alt={n.title} flip={i % 2 === 1}>
            <time dateTime={n.date}>{dutchDate(n.date)}</time>
            <h2>{n.title}</h2>
            {paras(n.paras)}
          </Row>
        ))}
      </div>
    </Section>,
    <Cta />,
  ]);
}

export function dealers() {
  const o = content.pages.dealers;
  return page(
    'dealers.html',
    'Vind een Alke-dealer',
    'Zoek een Alke-dealer in uw buurt.',
    [
      <PageHead title={o.title} text={o.text} crumb={crumb('Dealers')} photo={o.photo} />,
      <Section>
        <DealerFinder phone={content.site.phone} />
      </Section>,
      <Cta />,
    ],
    'dealers.html'
  );
}

/* Eenvoudige opmaak: "## titel", "### ondertitel", "- punt" en alinea's. */
function markup(text) {
  const out = [];
  const list = () => {
    const last = out[out.length - 1];
    if (last?.tag === 'ul') return last.items;
    const block = { tag: 'ul', items: [] };
    out.push(block);
    return block.items;
  };

  for (const block of (text || '').trim().split(/\n\s*\n/)) {
    let lines = [];
    const flush = () => {
      if (!lines.length) return;
      if (lines.every((l) => l.startsWith('- '))) list().push(...lines.map((l) => l.slice(2).trim()));
      else out.push({ tag: 'p', text: lines.join(' ') });
      lines = [];
    };
    for (const line of block.split('\n').map((l) => l.trim()).filter(Boolean)) {
      const heading = /^(##|###) (.*)$/.exec(line);
      if (!heading) {
        lines.push(line);
        continue;
      }
      flush();
      out.push({ tag: heading[1] === '##' ? 'h2' : 'h3', text: heading[2].trim() });
    }
    flush();
  }

  return out.map(({ tag: Tag, text: t, items }, i) =>
    Tag === 'ul' ? (
      <ul key={i}>
        {items.map((x, j) => (
          <li key={j}>{x}</li>
        ))}
      </ul>
    ) : (
      <Tag key={i} id={Tag === 'h2' && t.toLowerCase() === 'cookies' ? 'cookies' : undefined}>
        {t}
      </Tag>
    )
  );
}

export function privacy() {
  const o = content.privacy;
  return page('privacy.html', o.title, 'Privacyverklaring en cookiebeleid van Alke, Group De Keyzer.', [
    <PageHead title={o.title} crumb={crumb('Privacy')} />,
    <Section wrap="wrap narrow">
      <div className="prose">{markup(o.text)}</div>
    </Section>,
  ]);
}

export function notFound() {
  const o = content.pages.not_found;
  return page('404.html', 'Pagina niet gevonden', 'Pagina niet gevonden.', [
    <PageHead title={o.title} text={o.text} photo={o.photo} />,
    <Section>
      <div className="center">
        <Btns
          items={[
            ['Naar de startpagina', 'index.html'],
            ['Bekijk de collecties', 'collecties.html'],
          ]}
        />
      </div>
    </Section>,
  ]);
}
