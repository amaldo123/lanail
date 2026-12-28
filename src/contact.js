// Service menu, phone links and the booking request (sent by SMS, no server needed).
import { business, services } from './content.js';
import { lang, tr, onLang } from './i18n.js';
import { designText, hasDesign, onDesign } from './studio.js';

const $ = (id) => document.getElementById(id);
const intl = (n) => `+251${n.slice(1)}`;

export function initContact() {
  $('phones').replaceChildren(...business.phones.map((n) => {
    const a = document.createElement('a');
    a.href = `tel:${intl(n)}`;
    a.textContent = `${n.slice(0, 4)} ${n.slice(4, 6)} ${n.slice(6, 8)} ${n.slice(8)}`;
    return a;
  }));
  $('mapLink').href = business.map;
  $('enrol').href = `tel:${intl(business.phones[0])}`;
  document.querySelectorAll('.tiktok').forEach((a) => { a.href = business.tiktok; });

  const form = $('request');
  const { name, service, date, note } = Object.fromEntries(['name', 'service', 'date', 'note'].map((k) => [k, form.elements.namedItem(k)]));
  const status = (text) => { $('status').textContent = text; };

  const message = () => {
    const line = (key, value) => value && `${tr(key)}: ${value}`;
    return [
      tr('hello'),
      line('name', name.value.trim()),
      line('service', service.value),
      line('date', date.value),
      hasDesign() && line('yourDesign', designText()),
      line('note', note.value.trim()),
    ].filter(Boolean).join('\n');
  };
  const valid = () => {
    const ok = name.value.trim() !== '';
    status(ok ? '' : tr('required'));
    name.setAttribute('aria-invalid', String(!ok));
    if (!ok) name.focus();
    return ok;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!valid()) return;
    status(tr('sent'));
    location.href = `sms:${intl(business.phones[0])}?&body=${encodeURIComponent(message())}`;
  });
  $('copy').addEventListener('click', async () => {
    if (!valid()) return;
    try {
      await navigator.clipboard.writeText(message());
      status(tr('copied'));
    } catch {
      status(tr('copyFail'));
    }
  });
  const now = new Date();
  date.min = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  const showDesign = () => { $('chosen').textContent = hasDesign() ? designText() : tr('noDesign'); };
  onDesign(showDesign);
  onLang(() => {
    $('menu').replaceChildren(...services.map((s) => {
      const li = document.createElement('li');
      const h = document.createElement('h3');
      const p = document.createElement('p');
      [h.textContent, p.textContent] = s[lang];
      li.append(h, p);
      return li;
    }));
    const index = Math.max(service.selectedIndex, 0);
    service.replaceChildren(...services.map((s) => new Option(s[lang][0])));
    service.selectedIndex = index;
    status('');
    showDesign();
  });
}
