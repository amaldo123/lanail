// Category manager: the list with delete buttons, and the form that adds a category for chosen sections.
import { SECTIONS } from './schema.js';
import { tags } from './works.js';
import { api, $, notice } from './adminApi.js';

let onChange = async () => {};

export function renderCategories(data) {
  const custom = new Set(data.categories.map((c) => c.id));
  const builtIn = Object.entries(tags).filter(([k]) => k !== 'all' && !custom.has(k));
  const chip = (id, name, sections, removable) => {
    const li = document.createElement('li');
    li.className = removable ? 'chip-item' : 'chip-item built-in';
    const label = document.createElement('span');
    label.textContent = name;
    if (sections) label.title = `Used in: ${sections}`;
    li.append(label);
    if (removable) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Delete category ${name}`);
      b.textContent = '×';
      b.addEventListener('click', async () => {
        if (!confirm(`Delete the category "${name}"?`)) return;
        notice('');
        try { await api({ action: 'deleteCategory', id }); await onChange(); } catch (err) { notice(err.message); }
      });
      li.append(b);
    }
    return li;
  };
  $('catList').replaceChildren(
    ...builtIn.map(([id, n]) => chip(id, n.en, 'all image sections', false)),
    ...data.categories.map((c) => chip(c.id, c.name_en, String(c.sections).split(',').map((s) => SECTIONS[s]?.label || s).join(', '), true)),
  );
}

export function initCategories(refresh) {
  onChange = refresh;
  const withTags = Object.entries(SECTIONS).filter(([, d]) => d.fields.includes('tag'));
  $('catSections').replaceChildren(
    $('catSections').querySelector('legend'),
    ...withTags.map(([key, def]) => {
      const l = document.createElement('label');
      l.className = 'check';
      const box = document.createElement('input');
      Object.assign(box, { type: 'checkbox', name: 'sections', value: key });
      l.append(box, ` ${def.label}`);
      return l;
    }),
  );
  $('catForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = $('catForm').elements;
    const sections = [...document.querySelectorAll('#catSections input:checked')].map((i) => i.value);
    const name_en = f.name_en.value.trim();
    const name_am = f.name_am.value.trim();
    const problem = !name_en ? 'English name is required.' : !name_am ? 'Amharic name is required.' : !sections.length ? 'Tick at least one section.' : '';
    if (problem) { $('catStatus').textContent = problem; return; }
    $('catStatus').textContent = 'Saving...';
    try {
      await api({ action: 'addCategory', name_en, name_am, sections });
      $('catForm').reset();
      $('catStatus').textContent = 'Category added. You can pick it in the form above.';
      await onChange();
    } catch (err) {
      $('catStatus').textContent = err.message;
    }
  });
}
