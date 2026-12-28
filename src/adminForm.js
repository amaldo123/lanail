// Builds the form for the chosen section from schema.js, so every field the section needs is on screen and required.
import { FIELDS, SECTIONS } from './schema.js';
import { designs } from './content.js';
import { tags } from './works.js';
import { $ } from './adminApi.js';
import { imageField, imageValue, resetUpload } from './adminImage.js';

let data = { rows: [], categories: [] };
export const setData = (next) => { data = next; };

// Built-in categories plus the ones added in the sheet for this section.
export const categoriesFor = (section) => [
  ...Object.entries(tags).filter(([k]) => k !== 'all' && !data.categories.some((c) => c.id === k)).map(([id, n]) => ({ id, en: n.en })),
  ...data.categories.filter((c) => String(c.sections || '').split(',').includes(section)).map((c) => ({ id: c.id, en: c.name_en })),
];
// Designs a photo can point at: the built-in ones plus the "Try-it-on" designs added in the sheet.
const designChoices = () => [
  ...designs.filter((d) => !d.id.startsWith('u_')).map((d) => ({ id: d.id, en: d.en })),
  ...data.rows.filter((r) => r.section === 'studio').map((r) => ({ id: `u_${r.id}`, en: `${r.name_en} (yours)` })),
];

function wrapField(field, spec, input) {
  const wrap = document.createElement('label');
  wrap.className = `field f-${field}`;
  const text = document.createElement('span');
  text.className = 'lab';
  text.textContent = spec.label;
  const star = document.createElement('b');
  star.textContent = ' *';
  star.setAttribute('aria-hidden', 'true');
  text.append(star);
  wrap.append(text, input);
  if (spec.help) {
    const help = document.createElement('small');
    help.textContent = spec.help;
    wrap.append(help);
  }
  const err = document.createElement('em');
  err.className = 'err';
  err.id = `err-${field}`;
  wrap.append(err);
  return wrap;
}

function select(name, options, placeholder) {
  const el = document.createElement('select');
  el.name = name;
  el.append(new Option(placeholder, ''));
  options.forEach(([value, text]) => el.append(new Option(text, value)));
  return el;
}

function colorPicker(spec) {
  const box = document.createElement('div');
  box.className = 'swatches';
  box.setAttribute('role', 'radiogroup');
  const hidden = document.createElement('input');
  hidden.type = 'hidden';
  hidden.name = 'color';
  box.append(hidden);
  Object.entries(spec.options).forEach(([hex, n]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sw';
    b.style.setProperty('--c', hex);
    b.title = n.en;
    b.setAttribute('aria-label', n.en);
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', 'false');
    b.addEventListener('click', () => {
      hidden.value = hex;
      box.querySelectorAll('.sw').forEach((s) => s.setAttribute('aria-checked', String(s === b)));
    });
    box.append(b);
  });
  return box;
}

function control(field, spec, section) {
  const input = (type, extra = {}) => {
    const el = document.createElement('input');
    Object.assign(el, { type, name: field }, extra);
    if (spec.lang) el.lang = spec.lang;
    return el;
  };
  switch (spec.type) {
    case 'image': return imageField();
    case 'text': return input('text', { maxLength: spec.max });
    case 'url': return input('url', { inputMode: 'url', placeholder: spec.placeholder || '' });
    case 'number': return input('number', { min: 0, step: 1, inputMode: 'numeric' });
    case 'category': return select(field, categoriesFor(section).map((c) => [c.id, c.en]), 'Choose a category...');
    case 'design': return select(field, designChoices().map((d) => [d.id, d.en]), 'Choose a design...');
    case 'choice':
      if (field === 'color') return colorPicker(spec);
      return select(field, Object.entries(spec.options).map(([v, n]) => [v, n.en]), `Choose ${spec.label.toLowerCase()}...`);
    default: return input('text');
  }
}

export function buildForm(section) {
  const def = SECTIONS[section];
  $('where').textContent = def.where;
  resetUpload();
  $('fields').replaceChildren(...def.fields.map((f) => wrapField(f, FIELDS[f], control(f, FIELDS[f], section))));
  $('addStatus').textContent = '';
}

// After categories or studio designs change, refresh just those two lists and keep everything the admin has typed.
export function refreshChoices(section) {
  const fill = (name, options) => {
    const el = $('add').elements.namedItem(name);
    if (!el) return;
    const keep = el.value;
    el.replaceChildren(el.options[0], ...options.map(([v, t]) => new Option(t, v)));
    el.value = [...el.options].some((o) => o.value === keep) ? keep : '';
  };
  fill('tag', categoriesFor(section).map((c) => [c.id, c.en]));
  fill('design', designChoices().map((d) => [d.id, d.en]));
}

export function readForm(section) {
  const form = $('add');
  const out = { action: 'add', section };
  SECTIONS[section].fields.forEach((f) => {
    const el = form.elements.namedItem(f);
    out[f] = el ? el.value : '';
  });
  if ('image' in out) out.image = imageValue(out.image);
  return out;
}

export function showErrors(errors) {
  document.querySelectorAll('.err').forEach((e) => { e.textContent = ''; });
  document.querySelectorAll('.field').forEach((f) => f.classList.remove('bad'));
  Object.entries(errors).forEach(([field, message]) => {
    const err = $(`err-${field}`);
    if (!err) return;
    err.textContent = message;
    err.closest('.field').classList.add('bad');
  });
  document.querySelector('.field.bad')?.querySelector('input:not([type=hidden]), select, button')?.focus();
}

// The same required-field rules the Apps Script enforces, so mistakes show up beside the field before anything is sent.
export function checkForm(section, values) {
  const errors = {};
  SECTIONS[section].fields.forEach((f) => {
    const v = String(values[f] ?? '').trim();
    if (!v) errors[f] = f === 'image' ? 'Add an image link or upload a photo.' : f === 'color' ? 'Pick a colour.' : 'This is required.';
    else if ((f === 'image' || f === 'link') && !/^https?:\/\/\S+$/i.test(v)) errors[f] = 'Must be a link starting with https://';
    else if (f === 'link' && !/tiktok\.com\//i.test(v)) errors[f] = 'Must be a tiktok.com link.';
    else if (f === 'plays' && !/^\d+$/.test(v)) errors[f] = 'Use a whole number, 0 or more.';
  });
  return errors;
}

export { resetUpload };
