import {
  Card, Cards, Crumbs, Cta, Deco, Dl, Files, Flank, Gallery, Hero, Img,
  PageHead, paras, Row, Section, SectionHead,
} from '../components/basics.jsx';
import { collection, content, firstWide, modelImage, sidePhotos } from '../lib/content.js';
import { colourBlock } from './guides.jsx';
import { modelCard, page, quoteButtons } from './shared.jsx';

const dlFrom = (specs) => <Dl items={(specs || []).map((s) => [s.label, s.value])} />;

/* ---------- Modellen ---------- */

/* Enkel als er een liggende foto is krijgt het model een grote hero. */
function modelTop(m, crumb) {
  const ref = modelImage(m);
  if (m.hero || firstWide(m.photos)) {
    return <Hero photo={ref} title={m.name} text={m.tagline} crumb={crumb} />;
  }
  return (
    <section className="split-hero">
      <Deco kind="ring ring--split" parallax="0.1" />
      <div className="copy">
        {crumb}
        <h1>{m.name}</h1>
        <p>{m.tagline}</p>
      </div>
      <figure>
        <Img photo={ref} alt={m.name} sizes="(max-width: 800px) 100vw, 50vw" eager />
      </figure>
    </section>
  );
}

function model(m) {
  const c = collection(m.collection);
  const crumb = (
    <Crumbs
      items={[
        ['Collecties', 'collecties.html'],
        [c.name, `collectie-${c.slug}.html`],
        [m.name, ''],
      ]}
    />
  );
  const ref = modelImage(m);
  const beside = sidePhotos(m.photos, c.photos, ref);
  const around = sidePhotos(m.photos, c.photos, ref, ...beside);
  const photos = m.photos || [];
  const specs = m.specs || [];
  const files = m.files || [];

  let details = null;
  if (specs.length || files.length || m.mat) {
    const extra =
      specs.length + files.length > 3 ? sidePhotos(m.photos, c.photos, ref, ...beside, ...around)[0] : null;
    const hasRight = specs.length > 0 || files.length > 0;
    details = (
      <Section wrap="wrap specs reveal">
          <div className="copy">
            <h2>Samenstellen</h2>
            {m.mat && <p>{m.mat}</p>}
            {quoteButtons()}
            {extra && (
              <figure>
                <Img photo={extra} alt={m.name} sizes="(max-width: 960px) 1px, 480px" />
              </figure>
            )}
          </div>
          <div className="data">
            {specs.length > 0 && (
              <>
                <h3>Afmetingen</h3>
                {dlFrom(specs)}
              </>
            )}
            {files.length > 0 && (
              <>
                <h3>Documentatie</h3>
                <Files items={files} />
              </>
            )}
            {!hasRight && (
              <>
                <h3>Documentatie</h3>
                <Files items={[{ label: 'Inspiratiegids 2026-2027', url: 'doc:catalog' }]} />
              </>
            )}
          </div>
      </Section>
    );
  }

  const family = content.models.items.filter((x) => x.collection === m.collection);
  const i = family.findIndex((x) => x.slug === m.slug);
  const others = [...family.slice(i + 1), ...family.slice(0, i)].slice(0, 3);

  return page(
    `${m.slug}.html`,
    m.name,
    `${m.name}: ${m.tagline}`,
    [
      modelTop(m, crumb),
      <Flank left={beside[0]} right={beside[1]} label={c.name}>
        <h2>{m.tagline}</h2>
        {paras(m.paras)}
      </Flank>,
      details,
      colourBlock(m.colors || ''),
      m.points?.length ? (
        <Flank left={around[0]} right={around[1]}>
          <h2>Goed om te weten</h2>
          <div className="left">
            <Dl items={m.points.map((p) => [p.title, p.text])} />
          </div>
        </Flank>
      ) : null,
      photos.length > 1 ? (
        <Section head={<SectionHead title="In beeld" />}>
          <Gallery photos={photos} title={m.name} mod={[2, 4].includes(photos.length) ? '2' : ''} />
        </Section>
      ) : null,
      others.length ? (
        <Section head={<SectionHead title={`Ook in ${c.name}`} />}>
          <Cards mod={others.length === 2 ? '2' : ''}>{others.map(modelCard)}</Cards>
        </Section>
      ) : null,
      <Cta />,
    ],
    'collecties.html'
  );
}

export const models = () => content.models.items.map(model);

/* ---------- Spiegels en spiegelkasten ---------- */

function mirrorOverview() {
  const o = content.mirrors;
  const free = o.free;
  return page(
    'spiegels.html',
    'Spiegelkasten en spiegels',
    o.description,
    [
      <PageHead title={o.title} text={o.text} crumb={<Crumbs items={[['Spiegels', '']]} />} photo={o.photo} />,
      <Section>
        <Cards mod="2">
          {o.cabinets.map((m) => (
            <Card
              key={m.slug}
              href={`${m.slug}.html`}
              photo={m.photos?.length ? m.photos[0] : m.hero}
              title={m.name}
              text={m.tag}
            />
          ))}
          <Card href="vrijhangende-spiegels.html" photo={free.card_photo} title={free.title} text={free.card_text} />
        </Cards>
      </Section>,
      <Cta />,
    ],
    'spiegels.html'
  );
}

function cabinet(m) {
  const files = content.mirrors.cabinet_files || [];
  return page(
    `${m.slug}.html`,
    m.name,
    `${m.name} van Alke. ${m.tag}`,
    [
      <PageHead
        title={m.name}
        crumb={<Crumbs items={[['Spiegels', 'spiegels.html'], [m.name, '']]} />}
        photo={m.hero}
      />,
      <Section wrap="wrap specs">
        <div className="copy">
          <h2>{m.tag}</h2>
          {paras(m.paras)}
          {quoteButtons()}
        </div>
        <div className="data">
          {m.specs?.length > 0 && (
            <>
              <h3>Afmetingen</h3>
              {dlFrom(m.specs)}
            </>
          )}
          {m.options?.length > 0 && (
            <>
              <h3>Opties</h3>
              <ul>
                {m.options.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </>
          )}
          {files.length > 0 && (
            <>
              <h3>Documentatie</h3>
              <Files items={files} />
            </>
          )}
        </div>
      </Section>,
      m.photos?.length ? (
        <Section head={<SectionHead title="In beeld" />}>
          <Gallery photos={m.photos} title={m.name} />
        </Section>
      ) : null,
      <Cta />,
    ],
    'spiegels.html'
  );
}

function freeMirrors() {
  const free = content.mirrors.free;
  return page(
    'vrijhangende-spiegels.html',
    free.title,
    free.description,
    [
      <PageHead
        title={free.title}
        text={free.text}
        crumb={<Crumbs items={[['Spiegels', 'spiegels.html'], ['Vrijhangende spiegels', '']]} />}
        photo={free.photo}
      />,
      <Section>
        {free.items.map((it, i) => (
          <Row key={it.id} id={it.id} photo={it.photo} alt={it.name} flip={i % 2 === 1}>
            <h2>{it.name}</h2>
            {paras(it.paras)}
            {dlFrom(it.specs)}
          </Row>
        ))}
      </Section>,
      <Cta />,
    ],
    'spiegels.html'
  );
}

export const mirrors = () => [mirrorOverview(), ...content.mirrors.cabinets.map(cabinet), freeMirrors()];
