// What each website section needs. The admin form is built from this, so every field listed here is required there,
// and adding a field to a section adds it to the form. scripts/google-apps-script/Code.gs checks the same rules.
import { shapes, lengths, colors, finishes, arts } from './content.js';

export const IMAGE_SECTIONS = ['ring', 'designs', 'reels'];

export const FIELDS = {
  image: { label: 'Image', type: 'image' },
  name_en: { label: 'Name (English)', type: 'text', max: 80 },
  name_am: { label: 'Name (አማርኛ)', type: 'text', max: 80, lang: 'am' },
  tag: { label: 'Category', type: 'category', help: 'Not in the list? Add a category in the Categories box below.' },
  design: { label: 'Closest design', type: 'design', help: 'This look is loaded on the hand when a visitor taps "Try this look".' },
  link: { label: 'TikTok video link', type: 'url', placeholder: 'https://www.tiktok.com/@la_nailstudio/video/...' },
  plays: { label: 'Views', type: 'number', help: 'The view count shown on the card. It also sorts the reels, most watched first.' },
  shape: { label: 'Nail shape', type: 'choice', options: shapes },
  length: { label: 'Nail length', type: 'choice', options: Object.fromEntries(lengths.map((l, i) => [String(i), l])) },
  color: { label: 'Base colour', type: 'choice', options: colors },
  finish: { label: 'Finish', type: 'choice', options: finishes },
  art: { label: 'Nail art', type: 'choice', options: arts },
};

const imageFields = ['image', 'name_en', 'name_am', 'tag', 'design'];
export const SECTIONS = {
  ring: {
    label: 'Our previous work',
    where: 'Home page: the 3D carousel. It also appears in the design gallery grid and the photo strip.',
    fields: imageFields,
  },
  designs: {
    label: 'Design gallery',
    where: 'Home page: the filterable photo grid and the photo strip.',
    fields: imageFields,
  },
  reels: {
    label: 'TikTok reels',
    where: 'Home page: the sideways "Fresh from TikTok" videos. It also appears in the design gallery grid.',
    fields: [...imageFields, 'link', 'plays'],
  },
  studio: {
    label: 'Try-it-on designs',
    where: 'The "Ready-made designs" cards next to the hand. No photo needed: the nails are drawn from the options below.',
    fields: ['name_en', 'name_am', 'shape', 'length', 'color', 'finish', 'art'],
  },
};

// A studio row from the sheet -> a design the hand can wear, or null if any option is not one we can draw.
export function designFromRow(r) {
  const s = (v) => String(v ?? '').trim();
  const len = s(r.length);
  const d = { shape: s(r.shape), length: len === '' ? NaN : Number(len), color: s(r.color).toLowerCase(), art: s(r.art), finish: s(r.finish) };
  const ok = Object.hasOwn(shapes, d.shape) && Number.isInteger(d.length) && d.length >= 0 && d.length < lengths.length
    && Object.hasOwn(colors, d.color) && Object.hasOwn(arts, d.art) && Object.hasOwn(finishes, d.finish);
  return ok ? d : null;
}
