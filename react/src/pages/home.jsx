import {
  Band, Btns, Button, Card, Cards, Cta, DealerBand, Deco, Facts, Flank, Hero,
  Img, paras, Row, Section, SectionHead,
} from '../components/basics.jsx';
import { collection, content } from '../lib/content.js';
import { collectionRow, FIGURE_SIZES, page } from './shared.jsx';

function showcase({ title, paras: text, button, photos }) {
  const figures = photos.map((p, i) => (
    <figure key={i} className="reveal">
      <Img photo={p.photo} alt={p.alt} sizes={FIGURE_SIZES} />
    </figure>
  ));
  return (
    <section className="dark">
      <Deco kind="ring ring--dark" parallax="0.16" />
      <Deco kind="line line--light" />
      <Deco kind="line line--bottom line--l line--light line--long" />
      <Deco kind="line line--bottom line--r line--light" />
      <div className="wrap">
        <div className="show-top">{figures.slice(0, 2)}</div>
        <div className="show-text reveal">
          <h2>{title}</h2>
          <div>
            {paras(text)}
            <Button b={button} />
          </div>
        </div>
        <div className="show-bottom">{figures.slice(2)}</div>
      </div>
    </section>
  );
}

export function home() {
  const h = content.home;
  const he = h.hero;
  const { intro, materials: mt, steps: st, craft: cr, more: mo } = h;

  return page('index.html', h.title, h.description, [
    <Hero
      photo={he.photo}
      title={he.title}
      text={he.text}
      short={false}
      alt={he.alt}
      buttons={
        <Btns
          items={[
            ['Play-it collectie', 'collectie-play-it.html'],
            ['Designer collectie', 'collectie-designers.html'],
          ]}
        />
      }
    />,
    <Flank left={intro.photo_left} right={intro.photo_right} label={intro.label}>
      <h2>{intro.title}</h2>
      {paras(intro.paras)}
      <Button b={intro.button} />
    </Flank>,
    <Section label={h.collections_label} right>
      {h.collections.map((e, i) => {
        const c = collection(e.collection);
        return collectionRow(c, e.photo || c.photo, `${c.name} badmeubel van Alke`, i);
      })}
    </Section>,
    showcase(h.showcase),
    <Section head={<SectionHead title={mt.title} text={mt.text} />} wrap="wrap duo">
      {mt.blocks.map((b, i) => (
        <div key={i} className="reveal">
          <figure>
            <Img photo={b.photo} alt={b.alt} sizes={FIGURE_SIZES} />
          </figure>
          <div className="copy">
            <h3>{b.title}</h3>
            <p>{b.text}</p>
            <Button b={b.button} />
          </div>
        </div>
      ))}
    </Section>,
    <Band photo={st.photo}>
      <SectionHead title={st.title} />
      <ol className="steps reveal">
        {st.items.map((item, i) => (
          <li key={i}>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </li>
        ))}
      </ol>
    </Band>,
    <Section label={cr.label}>
      <Row photo={cr.photo} alt={cr.alt}>
        <h2>{cr.title}</h2>
        {paras(cr.paras)}
        <Button b={cr.button} />
      </Row>
      <Facts items={h.facts} />
    </Section>,
    <DealerBand />,
    <Section head={<SectionHead title={mo.title} />}>
      <Cards>
        {mo.cards.map((c, i) => (
          <Card key={i} href={c.link} photo={c.photo} title={c.title} text={c.text} />
        ))}
      </Cards>
    </Section>,
    <Cta />,
  ]);
}
