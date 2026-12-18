// Het dealerportaal: aanmelden, openstaande orders en een wachtwoord kiezen.
// De inhoud komt pas in de browser binnen; in de vooraf gebouwde HTML staan geen klantgegevens.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

// Houdt bij of een formulier bezig is en wat er eventueel misliep.
function useSubmit(action) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      await action(fields);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };
  return { busy, error, submit };
}

function useSession() {
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setError('');
    try {
      setSession(await api('session'));
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  return { session, setSession, error, load };
}

const Field = ({ label, name, ...input }) => (
  <p className="field field--full">
    <label htmlFor={`portaal-${name}`}>{label}</label>
    <input id={`portaal-${name}`} name={name} required {...input} />
  </p>
);

function Send({ busy, error, label }) {
  return (
    <>
      <p className="form-actions"><button type="submit" className="btn btn--solid" disabled={busy}>{label}</button></p>
      <p className="form-note" role="alert">{error}</p>
    </>
  );
}

const Loading = ({ error, retry }) => (
  <>
    {error ? (
      <p role="alert">{error} <button type="button" className="btn" onClick={retry}>Opnieuw proberen</button></p>
    ) : (
      <p>Bezig met laden…</p>
    )}
    <noscript><p>Om in te loggen moet JavaScript aanstaan.</p></noscript>
  </>
);

function Login({ onDone }) {
  const { busy, error, submit } = useSubmit(async (fields) => onDone(await api('login', fields)));
  return (
    <>
      <p>Gelieve u eerst in te loggen om uw openstaande orders te bekijken.</p>
      <form className="form" onSubmit={submit}>
        <Field label="Klantnummer" name="login" autoComplete="username" />
        <Field label="Wachtwoord" name="password" type="password" autoComplete="current-password" />
        <Send busy={busy} error={error} label="Inloggen" />
      </form>
      <p><a href="wachtwoord.html">Eerste keer of wachtwoord vergeten?</a></p>
      <p>Alke-dealer maar nog geen account? <a href="registreren.html">Vraag een account aan</a>.</p>
    </>
  );
}

// 2026-01-31 wordt 31/01/2026.
const day = (iso) => String(iso || '').slice(0, 10).split('-').reverse().join('/');
const moment = (iso) => new Date(iso).toLocaleString('nl-BE', { dateStyle: 'short', timeStyle: 'short' });

const COLUMNS = ['Ordernummer', 'Besteldatum', 'Status'];

function Orders({ onExpired }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api('orders').then(
      (found) => active && setData(found),
      (e) => {
        if (!active) return;
        if (e.status === 401) onExpired();
        else setError(e.message);
      },
    );
    return () => { active = false; };
  }, [onExpired]);

  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p>Bezig met laden…</p>;
  return (
    <>
      <h2>Openstaande orders</h2>
      {data.orders.length === 0 ? (
        <p>Er zijn op dit moment geen openstaande orders.</p>
      ) : (
        <div className="table-scroll">
          <table className="sizes">
            <thead>
              <tr>{COLUMNS.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
            </thead>
            <tbody>
              {data.orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.reference}</td>
                  <td>{day(o.date)}</td>
                  <td>{o.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data.at && <p><small>Bijgewerkt op {moment(data.at)}</small></p>}
    </>
  );
}

const IMPORT_NAMES = { dealers: 'Dealerlijst', customers: 'Klanten', orders: 'Bestellingen' };

// Voor medewerkers: wanneer kwam de laatste geldige export binnen, en wie keek recent naar welke dealer.
function Status() {
  const [data, setData] = useState(null);
  useEffect(() => {
    let active = true;
    api('support/status').then((found) => active && setData(found), () => {});
    return () => { active = false; };
  }, []);
  if (!data) return null;
  return (
    <>
      <h2>Laatste imports</h2>
      <div className="table-scroll">
        <table className="sizes">
          <thead><tr>{['Bestand', 'Laatste geldige import', 'Laatste poging'].map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>
            {data.imports.map((i) => (
              <tr key={i.name}>
                <td>{IMPORT_NAMES[i.name]}</td>
                <td>{i.lastOk ? moment(i.lastOk) : 'nog niet'}</td>
                <td>{i.lastTry ? moment(i.lastTry) : '–'}{i.error && <> · <strong>{i.error}</strong></>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.audit.length > 0 && (
        <details>
          <summary>Recente raadplegingen door medewerkers</summary>
          <ul>
            {data.audit.map((e, i) => <li key={i}>{moment(e.at)} · {e.staff} · {e.action} · klant {e.number}</li>)}
          </ul>
        </details>
      )}
    </>
  );
}

function Customers({ onSession }) {
  const [result, setResult] = useState(null);
  const [link, setLink] = useState(null);
  const [problem, setProblem] = useState('');
  const run = async (action) => {
    setProblem('');
    try {
      await action();
    } catch (e) {
      setProblem(e.message);
    }
  };
  const search = async (q) => setResult(await api('support/customers?q=' + encodeURIComponent(q)));
  const { busy, error, submit } = useSubmit(({ q }) => search(q));
  useEffect(() => { run(() => search('')); }, []);

  return (
    <>
      <form className="form" onSubmit={submit}>
        <Field label="Zoek een klant op nummer, naam of plaats" name="q" type="search" required={false} />
        <Send busy={busy} error={error || problem} label="Zoeken" />
      </form>
      {link && (
        <p className="field">
          <label htmlFor="portaal-link">Wachtwoordlink voor {link.name} (7 dagen geldig, werkt één keer)</label>
          <input id="portaal-link" readOnly value={link.url} onFocus={(e) => e.target.select()} />
        </p>
      )}
      {result && (
        <>
          <p>{result.total} {result.total === 1 ? 'klant' : 'klanten'}{result.total > result.customers.length && `, de eerste ${result.customers.length} getoond`}</p>
          <div className="table-scroll">
            <table className="sizes">
              <thead>
                <tr>
                  {['Klantnummer', 'Naam', 'Plaats', 'Toegang', ''].map((c, i) => <th key={i} scope="col">{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {result.customers.map((c) => (
                  <tr key={c.number}>
                    <td>{c.number}</td>
                    <td>{c.name}</td>
                    <td>{c.city}</td>
                    <td>{c.active ? 'actief' : 'nog niet'}</td>
                    <td>
                      <button type="button" className="btn" onClick={() => run(async () => onSession(await api('support/view', { number: c.number })))}>
                        Bekijk als
                      </button>{' '}
                      <button type="button" className="btn" onClick={() => run(async () => setLink({ name: c.name, ...await api('support/link', { number: c.number }) }))}>
                        Wachtwoordlink
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

export function Portal() {
  const { session, setSession, error, load } = useSession();
  const [problem, setProblem] = useState('');
  if (!session) return <Loading error={error} retry={load} />;
  const { user } = session;
  if (!user) return <Login onDone={setSession} />;

  const act = async (path, body) => {
    setProblem('');
    try {
      const next = await api(path, body);
      if (next.ok) await load();
      else setSession(next);
    } catch (e) {
      setProblem(e.message);
    }
  };
  const viewing = user.type === 'support' && user.viewing;

  return (
    <>
      <p>
        {user.type === 'dealer' ? <>Welkom, <strong>{user.name}</strong> · {user.city}</> : <>Ingelogd als medewerker <strong>{user.name}</strong></>}
        {' '}
        <button type="button" className="btn" onClick={() => act('logout', {})}>Uitloggen</button>
      </p>
      {problem && <p role="alert">{problem}</p>}
      {user.type === 'dealer' && <Orders onExpired={load} />}
      {viewing && (
        <>
          <p>
            U bekijkt het portaal als <strong>{viewing.name}</strong> ({viewing.number}).{' '}
            <button type="button" className="btn" onClick={() => act('support/view', { number: null })}>Andere klant</button>
          </p>
          <Orders key={viewing.number} onExpired={load} />
        </>
      )}
      {user.type === 'support' && !viewing && <><Status /><Registrations /><Customers onSession={setSession} /></>}
    </>
  );
}

const MINIMUM = 10; // Gelijk aan MIN_PASSWORD in server/auth.js.

function NewPassword({ token }) {
  const [number, setNumber] = useState('');
  const { busy, error, submit } = useSubmit(async ({ password, repeat }) => {
    if (password !== repeat) throw new Error('De twee wachtwoorden zijn niet gelijk.');
    setNumber((await api('password/set', { token, password })).number);
    history.replaceState(history.state, '', location.pathname + location.search);
  });
  if (number) {
    return (
      <p role="status">
        Uw wachtwoord is ingesteld. <a href="portal.html">Log nu in</a> met klantnummer <strong>{number}</strong>.
      </p>
    );
  }
  const password = { type: 'password', autoComplete: 'new-password', minLength: MINIMUM, maxLength: 200 };
  return (
    <>
      <p>Kies een wachtwoord van minstens {MINIMUM} tekens.</p>
      <form className="form" onSubmit={submit}>
        <Field label="Nieuw wachtwoord" name="password" {...password} />
        <Field label="Herhaal het wachtwoord" name="repeat" {...password} />
        <Send busy={busy} error={error} label="Wachtwoord instellen" />
      </form>
      <p><a href="wachtwoord.html" onClick={() => { location.hash = ''; }}>Nieuwe link aanvragen</a></p>
    </>
  );
}

// Voor dealers die nog geen account hebben. Alke controleert de aanvraag en mailt daarna een link.
export function Register() {
  const [sent, setSent] = useState(false);
  const { busy, error, submit } = useSubmit(async (fields) => {
    await api('register', fields);
    setSent(true);
  });
  if (sent) {
    return (
      <p role="status">
        Bedankt, wij hebben uw aanvraag ontvangen. Na controle krijgt u een e-mail met een link om uw wachtwoord in te stellen.
        Dat kan een paar werkdagen duren.
      </p>
    );
  }
  return (
    <>
      <p>Bent u een Alke-dealer maar hebt u geen account? Vraag er hier een aan. Wij controleren uw gegevens en sturen u daarna een link om zelf een wachtwoord te kiezen.</p>
      <form className="form" onSubmit={submit}>
        <Field label="Bedrijfsnaam" name="company" autoComplete="organization" maxLength={120} />
        <Field label="Naam" name="lastName" autoComplete="family-name" maxLength={80} />
        <Field label="Voornaam" name="firstName" autoComplete="given-name" maxLength={80} />
        <Field label="Stad" name="city" autoComplete="address-level2" maxLength={80} />
        <Field label="E-mail" name="email" type="email" autoComplete="email" maxLength={120} />
        <Field label="Telefoon (niet verplicht)" name="phone" type="tel" autoComplete="tel" required={false} maxLength={40} />
        <p aria-hidden="true" style={{ position: 'absolute', left: '-10000px' }}>
          <label htmlFor="portaal-website">Website, laat leeg</label>
          <input id="portaal-website" name="website" tabIndex={-1} autoComplete="off" />
        </p>
        <Send busy={busy} error={error} label="Aanvraag versturen" />
      </form>
      <p><a href="portal.html">Terug naar inloggen</a></p>
    </>
  );
}

// Voor medewerkers: aanvragen koppelen aan een bestaand klantnummer of afwijzen.
function Registrations() {
  const [list, setList] = useState(null);
  const [problem, setProblem] = useState('');
  const [done, setDone] = useState('');
  const load = useCallback(async () => {
    try {
      setList((await api('support/registrations')).registrations);
    } catch (e) {
      setProblem(e.message);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  const act = async (path, payload, message) => {
    setProblem('');
    setDone('');
    try {
      await api(path, payload);
      setDone(message);
      await load();
    } catch (e) {
      setProblem(e.message);
    }
  };
  if (!list) return problem ? <p role="alert">{problem}</p> : null;
  return (
    <>
      <h2>Aanvragen voor een account ({list.length})</h2>
      <p className="form-note" role="alert">{problem}</p>
      <p role="status">{done}</p>
      {list.length === 0 && <p>Geen openstaande aanvragen.</p>}
      {list.map((r) => (
        <form
          key={r.id}
          className="form"
          onSubmit={(event) => {
            event.preventDefault();
            const number = new FormData(event.currentTarget).get('number');
            act('support/registrations/approve', { id: r.id, number }, `Link verstuurd naar ${r.email}.`);
          }}
        >
          <p>
            <strong>{r.company}</strong>, {r.city}<br />
            {r.firstName} {r.lastName}, {r.email}{r.phone && `, ${r.phone}`}<br />
            Aangevraagd op {moment(r.at)}
            {r.suggestions.length > 0 && <><br />Mogelijk: {r.suggestions.map((c) => `${c.number} ${c.name} (${c.city})`).join('; ')}</>}
          </p>
          <Field label="Klantnummer" name="number" list={`klanten-${r.id}`} defaultValue={r.suggestions.length === 1 ? r.suggestions[0].number : ''} />
          <datalist id={`klanten-${r.id}`}>{r.suggestions.map((c) => <option key={c.number} value={c.number}>{c.name}</option>)}</datalist>
          <p className="form-actions">
            <button type="submit" className="btn btn--solid">Goedkeuren en link mailen</button>{' '}
            <button type="button" className="btn" onClick={() => act('support/registrations/reject', { id: r.id }, 'Aanvraag afgewezen.')}>Afwijzen</button>
          </p>
        </form>
      ))}
    </>
  );
}

function RequestLink() {
  const [sent, setSent] = useState(false);
  const { busy, error, submit } = useSubmit(async (fields) => {
    await api('password/request', fields);
    setSent(true);
  });
  if (sent) {
    return (
      <p role="status">
        Als dit klantnummer bij ons bekend is met een e-mailadres, ontvangt u zo dadelijk een e-mail met een link.
        Niets ontvangen? <a href="contact.html">Neem contact met ons op</a>.
      </p>
    );
  }
  return (
    <>
      <p>Vul uw klantnummer in. U ontvangt een e-mail met een link om uw wachtwoord in te stellen.</p>
      <form className="form" onSubmit={submit}>
        <Field label="Klantnummer" name="login" autoComplete="username" />
        <Send busy={busy} error={error} label="Stuur mij de link" />
      </form>
    </>
  );
}

export function Password() {
  const { session, error, load } = useSession();
  const [token, setToken] = useState(null);
  useEffect(() => {
    const read = () => setToken(/^#token=([\w-]+)$/.exec(location.hash)?.[1] || '');
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  if (!session || token === null) return <Loading error={error} retry={load} />;
  return token ? <NewPassword key={token} token={token} /> : <RequestLink />;
}
