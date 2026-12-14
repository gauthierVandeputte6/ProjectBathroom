import { Fragment } from 'react';
import { Btns, Crumbs, Cta, Flank, Img, PageHead, Section } from '../components/basics.jsx';
import { ContactForm, Tabs } from '../components/interactive.jsx';
import { content, ext, telLink } from '../lib/content.js';
import { page } from './shared.jsx';

function Field({ fid, label, name, kind = 'text', full = false, auto }) {
  return (
    <div className={full ? 'field field--full' : 'field'}>
      <label htmlFor={fid}>{label}</label>
      {kind === 'textarea' ? (
        <textarea id={fid} name={name} data-label={label} rows="5" required />
      ) : (
        <input id={fid} type={kind} name={name} data-label={label} autoComplete={auto} required />
      )}
    </div>
  );
}

function form(key, mail, subject, extra = false) {
  return (
    <ContactForm mail={mail} subject={subject}>
      <Field fid={`${key}-naam`} label="Naam" name="naam" auto="name" />
      {extra && (
        <>
          <Field fid={`${key}-bedrijf`} label="Bedrijfsnaam" name="bedrijf" auto="organization" />
          <Field fid={`${key}-straat`} label="Straat en nummer" name="straat" auto="street-address" />
          <Field fid={`${key}-stad`} label="Stad" name="stad" auto="address-level2" />
        </>
      )}
      <Field fid={`${key}-mail`} label="E-mail" name="email" kind="email" auto="email" />
      <Field fid={`${key}-bericht`} label="Uw bericht" name="bericht" kind="textarea" full />
    </ContactForm>
  );
}

export function contact() {
  const o = content.contact;
  const s = content.site;
  const t = o.tabs;

  const login = s.login_url ? (
    <p>
      Al dealer maar nog geen account? Neem contact met ons op. Hebt u er wel een: <a href={s.login_url} {...ext(s.login_url)}>log in</a>.
    </p>
  ) : null;

  const panel = (text, body) => (
    <>
      <p>{text}</p>
      {body}
    </>
  );

  const tabs = [
    { id: 'algemeen', label: 'Algemeen', content: panel(t.algemeen, form('algemeen', s.email, 'Contactvraag via alke.be')) },
    { id: 'product-info', label: 'Product info', content: panel(t.product, form('product', s.email, 'Productinfo via alke.be')) },
    { id: 'service', label: 'Service aanvraag', content: panel(t.service, form('service', s.email_service, 'Service aanvraag via alke.be')) },
    {
      id: 'dealer-worden',
      label: 'Dealer worden',
      content: panel(
        t.dealer,
        <>
          {form('dealer', s.email, 'Aanvraag dealerschap via alke.be', true)}
          {login}
        </>
      ),
    },
  ];

  const mails = [s.email, s.email_quote, s.email_service].filter(Boolean);

  return page('contact.html', o.title, o.description, [
    <PageHead title={o.title} text={o.text} crumb={<Crumbs items={[['Contact', '']]} />} photo={o.photo} />,
    <Flank left={o.photo_left} right={o.photo_right}>
      <Tabs items={tabs} />
    </Flank>,
    <Section>
      <div className="contact-cols">
        <div>
          <h3>{o.showroom_title}</h3>
          <address>
            {s.address.filter(Boolean).map((line, i) => (
              <Fragment key={i}>
                {i > 0 && <br />}
                {line}
              </Fragment>
            ))}
          </address>
          <p>{o.visit_note}</p>
          <Btns items={[['Route', s.maps_url]]} />
        </div>
        <div>
          <h3>Telefoon</h3>
          <p>
            <a href={telLink(s.phone)}>{s.phone}</a>
            {s.fax && (
              <>
                <br />
                {`Fax ${s.fax}`}
              </>
            )}
          </p>
        </div>
        <div>
          <h3>E-mail</h3>
          <p>
            {mails.map((m, i) => (
              <Fragment key={m}>
                {i > 0 && <br />}
                <a href={`mailto:${m}`}>{m}</a>
              </Fragment>
            ))}
          </p>
        </div>
      </div>
    </Section>,
    /* Zonder de decoratie van <Cta>: de knop gaat hier naar de catalogus. */
    <section className="cta">
      <Img photo={s.cta.photo} alt={s.cta.alt || ''} />
      <div className="reveal">
        <h2>{o.cta_title}</h2>
        <p>{o.cta_text}</p>
        <Btns items={[['Download de catalogus', 'doc:catalog']]} />
      </div>
    </section>,
  ]);
}
