import { Lightbox, usePageEffects } from './components/interactive.jsx';
import { Layout } from './components/layout.jsx';
import { useRouter } from './router.js';

export default function App({ pages, initial }) {
  const name = useRouter(pages, initial);
  usePageEffects(name);
  const page = pages.get(name);
  return (
    <>
      <Layout name={name} active={page.active}>{page.main}</Layout>
      <Lightbox key={name} />
    </>
  );
}
