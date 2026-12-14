import {
  Btns, Cards, Crumbs, Cta, Facts, Flank, Gallery, Hero, PageHead, paras, Section, SectionHead,
} from '../components/basics.jsx';
import { content, firstWide, groupRefs, isWide, sidePhotos } from '../lib/content.js';
import { collectionRow, modelCard, page } from './shared.jsx';

function overview() {
  const o = content.collections;
  return page(
    'collecties.html',
    'Collecties',
    o.description,
    [
      <PageHead title={o.title} text={o.text} crumb={<Crumbs items={[['Collecties', '']]} />} photo={o.photo} />,
      <Section>{o.items.map((c, i) => collectionRow(c, c.photo, c.name, i))}</Section>,
      <Cta />,
    ],
    'collecties.html'
  );
}

/* De hero vraagt een liggende foto; anders de eerste liggende uit de reeks. */
function heroPhoto(c) {
  if (c.photo && isWide(c.photo)) return c.photo;
  return firstWide(c.photos) || (c.photos?.length ? c.photos[0] : c.photo);
}

function detail(c) {
  const ref = heroPhoto(c);
  const [left, right] = sidePhotos(c.photos, groupRefs('nw'), ref);
  const models = content.models.items.filter((m) => m.collection === c.slug);
  const mod = models.length > 4 ? 'thumbs' : [2, 4].includes(models.length) ? '2' : '';

  return page(
    `collectie-${c.slug}.html`,
    c.name,
    `${c.line} ${c.title}`,
    [
      <Hero
        photo={ref}
        title={c.name}
        text={c.line}
        crumb={<Crumbs items={[['Collecties', 'collecties.html'], [c.name, '']]} />}
        buttons={
          <Btns
            items={[
              ['Download de catalogus', 'doc:catalog'],
              ['Vind een dealer', 'dealers.html'],
            ]}
          />
        }
      />,
      <Flank left={left} right={right} label={c.name}>
        <h2>{c.title}</h2>
        {paras(c.text)}
      </Flank>,
      c.stats?.length ? (
        <Section>
          <Facts items={c.stats} />
        </Section>
      ) : null,
      models.length ? (
        <Section head={<SectionHead title="De modellen" />}>
          <Cards mod={mod}>{models.map(modelCard)}</Cards>
        </Section>
      ) : null,
      c.photos?.length ? (
        <Section head={<SectionHead title="In beeld" />}>
          <Gallery photos={c.photos} title={c.name} />
        </Section>
      ) : null,
      <Cta />,
    ],
    'collecties.html'
  );
}

export const collections = () => [overview(), ...content.collections.items.map(detail)];
