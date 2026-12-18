import { Crumbs, PageHead, Section } from '../components/basics.jsx';
import { Password, Portal, Register } from '../components/Portal.jsx';
import { page } from './shared.jsx';

// Persoonlijke pagina's horen niet in zoekmachines.
const hidden = (name, title, desc, content) => ({
  ...page(name, title, desc, [
    <PageHead title={title} crumb={<Crumbs items={[[title, '']]} />} />,
    <Section>{content}</Section>,
  ]),
  noindex: true,
});

export const portal = () => hidden('portal.html', 'Dealerportaal', 'Aanmelden voor Alke-dealers.', <Portal />);

export const password = () => hidden('wachtwoord.html', 'Wachtwoord instellen', 'Kies een wachtwoord voor het dealerportaal.', <Password />);

export const register = () => hidden('registreren.html', 'Account aanvragen', 'Alke-dealers zonder account kunnen hier een account aanvragen.', <Register />);
