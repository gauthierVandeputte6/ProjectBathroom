import {
  Accordion, Btns, Button, Card, Cards, Crumbs, Cta, Files, Flank, Gallery, Img,
  PageHead, paras, Row, Section, SectionHead, Table,
} from '../components/basics.jsx';
import { content, resolve } from '../lib/content.js';
import { page } from './shared.jsx';

/* ---------- Kleuren ---------- */

const swatches = (colors) => (
  <ul className="swatches">
    {colors.map((c, i) => (
      <li key={i}>
        <span className="chip">
          {c.image && <img src={`assets/img/${c.image}`} alt="" loading="lazy" />}
          {c.new && <span className="tag">Nieuw</span>}
        </span>
        <strong>{c.code}</strong>
        <span>{c.name}</span>
      </li>
    ))}
  </ul>
);

/* Kleuren van één model: "alle" of een reeks codes zoals "101, 104". */
export function colourBlock(codes) {
  const spec = (codes || '').trim().toLowerCase();
  if (!spec) return null;
  let colours = content.colors.groups.flatMap((g) => g.colors).filter((c) => !c.tops_only);
  if (spec !== 'alle') {
    const byCode = new Map(colours.map((c) => [String(c.code).replace(/\D/g, ''), c]));
    colours = (spec.match(/\d+/g) || []).map((n) => byCode.get(n)).filter(Boolean);
  }
  if (!colours.length) return null;
  return (
    <Section head={<SectionHead title="Kleuren" text={`Verkrijgbaar in ${colours.length} kleuren.`} />}>
      <div className="reveal">{swatches(colours)}</div>
      <Btns items={[['Alle kleuren', 'kleuren.html']]} />
    </Section>
  );
}

export function colours() {
  const o = content.colors;
  return page(
    'kleuren.html',
    'Kleuren',
    o.description,
    [
      <PageHead title={o.title} text={o.text} crumb={<Crumbs items={[['Kleuren', '']]} />} photo={o.photo} />,
      ...o.groups.map((g) => (
        <Section head={<SectionHead title={g.title} text={g.text} />}>
          <div className="reveal">{swatches(g.colors)}</div>
        </Section>
      )),
      <Flank left={o.photo_left} right={o.photo_right}>
        <h2>{o.notes_title}</h2>
        {paras(o.notes)}
        <Btns
          items={[
            ['Download de kleurenkaart', 'doc:colors'],
            ['Vind een dealer', 'dealers.html'],
          ]}
        />
      </Flank>,
      <Cta />,
    ],
    'kleuren.html'
  );
}

/* ---------- Extra comfort ---------- */

function drawingList(refs) {
  return (
    <div className="drawings" data-gallery="">
      {refs.map((ref) => (
        <a key={ref} href={`assets/img/${ref}.webp`}>
          <Img photo={ref} alt={`Maattekening kast ${ref.split('-').pop()}`} sizes="200px" />
        </a>
      ))}
    </div>
  );
}

export function comfort() {
  const o = content.comfort;
  const sizes = o.sizes.map((s) => ({
    id: s.id,
    title: s.title,
    body: (
      <>
        <p>{s.note}</p>
        <Table headers={['Type', 'Hoogte', 'Diepte', 'Breedte']} rows={s.rows.map((r) => [r.type, r.height, r.depth, r.width])} />
      </>
    ),
  }));
  if (o.drawings?.length) {
    sizes.push({
      id: 'maattekeningen',
      title: o.drawings_title,
      body: (
        <>
          <p>{o.drawings_note}</p>
          {drawingList(o.drawings)}
        </>
      ),
    });
  }

  return page(
    'extra-comfort.html',
    'Extra comfort en kasten',
    o.description,
    [
      <PageHead title={o.title} text={o.text} crumb={<Crumbs items={[['Extra comfort', '']]} />} photo={o.photo} />,
      <Section label={o.label}>
        {o.standard.map((x, i) => (
          <Row key={i} photo={x.photo} alt={x.title} flip={i % 2 === 1}>
            <h2>{x.title}</h2>
            <p>{x.text}</p>
          </Row>
        ))}
      </Section>,
      <Section head={<SectionHead title={o.options_title} text={o.options_text} />}>
        <div className="narrow center reveal">
          <p>{o.options.join(' · ')}</p>
        </div>
        <Gallery photos={o.options_photos} title="Opties voor extra comfort" />
      </Section>,
      <Section head={<SectionHead title={o.sizes_title} />}>
        <Accordion items={sizes} />
      </Section>,
      <Cta />,
    ],
    'extra-comfort.html'
  );
}

/* ---------- Wastafelbladen en onderhoud ---------- */

function surfaces() {
  const o = content.tops;
  const h = o.highlight;
  const files = (o.files || []).filter((f) => resolve(f.url));
  return page('wastafelbladen.html', o.title, o.description, [
    <PageHead title={o.title} text={o.text} crumb={<Crumbs items={[['Wastafelbladen', '']]} />} photo={o.photo} />,
    <Section>
      <Row photo={h.photo} alt={h.alt}>
        <h2>{h.title}</h2>
        {paras(h.paras)}
        <Button b={h.button} />
      </Row>
    </Section>,
    <Section head={<SectionHead title={o.materials_title} />}>
      <Cards mod="4">
        {o.materials.map((m) => (
          <Card key={m.key} href={`onderhoud.html#${m.key}`} photo={m.photo} title={m.name} text={m.short} more="Onderhoud" />
        ))}
      </Cards>
    </Section>,
    files.length ? (
      <Flank left={o.photo_left} right={o.photo_right}>
        <h2>Documentatie</h2>
        <div className="left">
          <Files items={files} />
        </div>
      </Flank>
    ) : null,
    <Cta />,
  ]);
}

function care() {
  const { care: c, materials } = content.tops;
  const items = materials.map((m) => ({
    id: m.key,
    title: m.name,
    body: (
      <>
        {paras(m.care)}
        <Files items={[{ label: `Productinformatie ${m.name.toLowerCase()}`, url: m.pdf }]} />
      </>
    ),
  }));
  return page('onderhoud.html', c.title, c.description, [
    <PageHead title={c.title} text={c.text} crumb={<Crumbs items={[['Onderhoud', '']]} />} photo={c.photo} />,
    <Flank left={c.photo_left} right={c.photo_right}>
      <h2>{c.heading}</h2>
      <div className="left">
        <Accordion items={items} />
      </div>
    </Flank>,
    <Cta />,
  ]);
}

export const tops = () => [surfaces(), care()];
