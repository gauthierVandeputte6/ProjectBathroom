// Inhoud en hulpfuncties, dezelfde regels als src/common.py.
import data from 'virtual:site-data';

export const { content, images } = data;

export class BuildError extends Error {}

const PHOTOS = new Map();
for (const group of Object.values(images)) for (const entry of group) PHOTOS.set(entry.f, entry);

export function photo(ref) {
  const entry = PHOTOS.get(ref);
  if (!entry) throw new BuildError(`Onbekende foto: '${ref}'. Kies een foto uit de fotobibliotheek.`);
  return entry;
}

export const isWide = ref => {
  const e = photo(ref);
  return e.w > e.h * 1.15;
};

export const firstWide = refs => (refs || []).find(isWide) || '';

export const groupRefs = name => (images[name] || []).map(e => e.f);

/** Zet "doc:catalog" om naar het bestand en weigert uitvoerbare links. */
export function resolve(link) {
  const value = (link || '').trim();
  if (value.startsWith('doc:')) return content.documents[value.slice(4)] || '';
  if (/^(javascript|data|vbscript):/i.test(value)) throw new BuildError(`Deze link is niet toegestaan: ${value}`);
  return value;
}

/** Externe links en PDF's openen in een nieuw tabblad. */
export const ext = url =>
  url.startsWith('http') || url.toLowerCase().endsWith('.pdf') ? { target: '_blank', rel: 'noopener' } : {};

export const telLink = phone => 'tel:' + phone.replace(/[^\d+]/g, '');

export function collection(slug) {
  const found = content.collections.items.find(c => c.slug === slug);
  if (!found) throw new BuildError(`Onbekende collectie: '${slug}'.`);
  return found;
}

export const modelImage = m => m.hero || firstWide(m.photos) || m.photos?.[0] || collection(m.collection).photo;

/** Twee foto's voor naast een tekst, staande foto's eerst. */
export function sidePhotos(own, fallback, ...skip) {
  const found = [];
  for (const pool of [own, fallback, groupRefs('nw')]) {
    const sorted = [...(pool || [])].sort((a, b) => Number(photo(a).w > photo(a).h) - Number(photo(b).w > photo(b).h));
    for (const ref of sorted) {
      if (!skip.includes(ref) && !found.includes(ref)) found.push(ref);
    }
  }
  return [found[0] || '', found[1] || ''];
}
