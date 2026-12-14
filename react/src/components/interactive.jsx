import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { content } from '../lib/content.js';

// Onscroll-effecten, scroll-knop en accordeon-anker. Draait opnieuw bij elke paginawissel.
export function usePageEffects(name) {
  useLayoutEffect(() => {
    const openFromHash = () => {
      const id = location.hash.slice(1);
      const el = id && document.getElementById(id);
      if (el && el.tagName === 'DETAILS') {
        el.open = true;
        el.scrollIntoView();
      }
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, [name]);

  useEffect(() => {
    const onReveal = (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    };
    const reveal = new IntersectionObserver(onReveal, { rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.reveal').forEach((el) => reveal.observe(el));
    const deco = new IntersectionObserver(onReveal);
    document.querySelectorAll('.deco-bar, .deco-line, .vline').forEach((el) => deco.observe(el));

    let frame = 0;
    let onScroll = null;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const clamp = (v, max) => Math.max(-max, Math.min(max, v));
      const offset = (box) => box.top + box.height / 2 - window.innerHeight / 2;
      const off = (box) => box.bottom < -300 || box.top > window.innerHeight + 300;
      const paint = () => {
        frame = 0;
        document.querySelectorAll('[data-parallax]').forEach((el) => {
          const box = el.parentElement.getBoundingClientRect();
          if (off(box)) return;
          const y = clamp(offset(box) * parseFloat(el.dataset.parallax), 140);
          el.style.translate = `0 ${y.toFixed(1)}px`;
        });
        document.querySelectorAll('.hero > img').forEach((el) => {
          const y = Math.min(window.scrollY, window.innerHeight) * 0.2;
          el.style.translate = `0 ${y.toFixed(1)}px`;
        });
        document.querySelectorAll('.cta > img, .band > img').forEach((el) => {
          const box = el.parentElement.getBoundingClientRect();
          if (off(box)) return;
          const y = clamp(offset(box) * -0.14, box.height * 0.11);
          el.style.translate = `0 ${y.toFixed(1)}px`;
        });
      };
      onScroll = () => {
        if (!frame) frame = requestAnimationFrame(paint);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      paint();
    }

    const onClick = (event) => {
      const hint = event.target.closest('.scroll-hint');
      if (!hint) return;
      const top = Math.max(0, hint.parentNode.offsetHeight - 70);
      window.scrollTo({ top, behavior: 'smooth' });
    };
    document.addEventListener('click', onClick);

    return () => {
      reveal.disconnect();
      deco.disconnect();
      cancelAnimationFrame(frame);
      if (onScroll) {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      }
      document.removeEventListener('click', onClick);
    };
  }, [name]);
}

// Vergrote weergave voor alle [data-gallery]-blokken van de pagina.
export function Lightbox() {
  const [active, setActive] = useState(false);
  const [view, setView] = useState({ src: null, alt: '', index: 0, total: 0 });
  const dialog = useRef(null);
  const links = useRef([]);
  const current = useRef(0);
  const touchX = useRef(null);

  useEffect(() => {
    setActive(Boolean(document.querySelector('[data-gallery]')));
  }, []);

  const show = (i) => {
    const set = links.current;
    if (!set.length) return;
    const index = (i + set.length) % set.length;
    current.current = index;
    const thumb = set[index].querySelector('img');
    setView({ src: set[index].href, alt: thumb ? thumb.alt : '', index, total: set.length });
  };

  useEffect(() => {
    if (!active) return undefined;
    const onClick = (event) => {
      const link = event.target.closest('[data-gallery] a');
      if (!link || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      links.current = [...link.closest('[data-gallery]').querySelectorAll('a')];
      show(links.current.indexOf(link));
      if (!dialog.current.open) dialog.current.showModal();
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [active]);

  if (!active) return null;
  const single = view.total < 2;

  const onDialogClick = (event) => {
    if (event.target.closest('.lb-prev')) show(current.current - 1);
    else if (event.target.closest('.lb-next')) show(current.current + 1);
    else if (event.target.tagName !== 'IMG') dialog.current.close();
  };
  const onKeyDown = (event) => {
    if (event.key === 'ArrowLeft') show(current.current - 1);
    if (event.key === 'ArrowRight') show(current.current + 1);
  };
  const onTouchStart = (event) => {
    touchX.current = event.touches[0].clientX;
  };
  const onTouchEnd = (event) => {
    if (touchX.current === null) return;
    const dx = event.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 50) show(current.current + (dx < 0 ? 1 : -1));
  };

  return createPortal(
    <dialog
      className="lightbox"
      aria-label="Foto vergroot"
      ref={dialog}
      onClick={onDialogClick}
      onKeyDown={onKeyDown}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <img alt={view.alt} src={view.src || undefined} />
      <button type="button" className="lb-close" aria-label="Sluiten">×</button>
      <button type="button" className="lb-prev" aria-label="Vorige foto" hidden={single}>←</button>
      <button type="button" className="lb-next" aria-label="Volgende foto" hidden={single}>→</button>
      <div className="lb-count" hidden={single}>{view.index + 1} / {view.total}</div>
    </dialog>,
    document.body,
  );
}

// items: [{id, label, content}]
export function Tabs({ items }) {
  // null = nog niet gestart: alle panelen blijven zichtbaar (ook zonder JavaScript).
  const [selected, setSelected] = useState(null);
  const list = useRef(null);
  const ids = items.map((item) => item.id).join(' ');

  useLayoutEffect(() => {
    const fromHash = () => {
      const match = items.find((item) => '#' + item.id === location.hash);
      setSelected(match ? match.id : items[0]?.id ?? null);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [ids]);

  const select = (id) => {
    setSelected(id);
    history.replaceState(history.state, '', '#' + id);
  };
  const onKeyDown = (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const buttons = [...list.current.querySelectorAll('[role="tab"]')];
    const i = buttons.indexOf(event.target);
    if (i < 0) return;
    const next = buttons[(i + step + buttons.length) % buttons.length];
    next.focus();
    next.click();
  };

  return (
    <div className="left">
      <div role="tablist" className="tabs" aria-label="Soort vraag" ref={list} onKeyDown={onKeyDown}>
        {items.map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            id={'tab-' + item.id}
            aria-controls={item.id}
            aria-selected={selected === null ? item.id === items[0].id : selected === item.id}
            tabIndex={selected === null ? undefined : selected === item.id ? 0 : -1}
            onClick={() => select(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          className="tab-panel"
          id={item.id}
          role="tabpanel"
          aria-labelledby={'tab-' + item.id}
          hidden={selected !== null && selected !== item.id}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}

// Formulier: verstuurt naar form_endpoint als die is ingevuld, anders via het e-mailprogramma.
export function ContactForm({ mail, subject, children }) {
  const [note, setNote] = useState('');
  const endpoint = content.site.form_endpoint || undefined;

  const onSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (form.querySelector('.hp input')?.value) return;
    if (endpoint) {
      const data = new FormData(form);
      data.delete('website');
      setNote('Bezig met versturen…');
      try {
        const reply = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
        if (!reply.ok) throw new Error(reply.status);
        form.reset();
        setNote('Bedankt voor uw bericht. Wij nemen zo snel mogelijk contact met u op.');
      } catch {
        setNote(`Versturen is niet gelukt. Mail ons gerust rechtstreeks op ${mail}.`);
      }
      return;
    }
    const lines = [...form.querySelectorAll('input[name], textarea[name], select[name]')]
      .filter((el) => el.type !== 'checkbox' && el.name !== 'website' && el.value)
      .map((el) => `${el.dataset.label}: ${el.value}`);
    location.href = `mailto:${mail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\r\n\r\n'))}`;
    setNote('Uw e-mailprogramma wordt geopend. Verstuur het bericht daar om uw aanvraag te voltooien.');
  };

  return (
    <form className="form" data-form="" data-mail={mail} data-subject={subject} data-endpoint={endpoint} onSubmit={onSubmit}>
      {children}
      <label className="check">
        <input type="checkbox" name="akkoord" required />{' '}
        <span>Ik ga akkoord met het <a href="privacy.html">privacybeleid</a></span>
      </label>
      <div className="hp" aria-hidden="true">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="form-actions"><button className="btn" type="submit">Versturen</button></div>
      <p className="form-note" role="status">{note}</p>
    </form>
  );
}
