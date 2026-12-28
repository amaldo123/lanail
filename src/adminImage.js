// The image input of the admin form: paste a link, or upload a photo that is shrunk and stored in Google Drive.
import { normalizeImageUrl } from './remote.js';
import { api, $ } from './adminApi.js';

const FILE_HINT = 'Choose a photo. It is shrunk and saved to your Google Drive.';
let uploaded = '';

export const resetUpload = () => { uploaded = ''; };
// The link to save: an uploaded photo wins over a typed link, and share links are made direct.
export const imageValue = (typed) => uploaded || normalizeImageUrl(typed);

// Shrinks a photo in the browser (max 1200px, JPEG) so uploads are small and quick.
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
}

export function imageField() {
  const box = document.createElement('div');
  box.className = 'image-in';
  const url = document.createElement('input');
  url.type = 'url';
  url.name = 'image';
  url.inputMode = 'url';
  url.placeholder = 'https://... or a Google Drive share link';
  const or = document.createElement('span');
  or.className = 'or';
  or.textContent = 'or upload from this device';
  const file = document.createElement('input');
  file.type = 'file';
  file.accept = 'image/jpeg,image/png,image/webp';
  const note = document.createElement('small');
  note.id = 'fileNote';
  note.textContent = FILE_HINT;
  const img = document.createElement('img');
  img.id = 'preview';
  img.alt = '';
  img.hidden = true;
  img.referrerPolicy = 'no-referrer';
  const show = (u) => { img.hidden = !u; if (u) img.src = u; };

  url.addEventListener('input', () => { uploaded = ''; show(normalizeImageUrl(url.value)); });
  file.addEventListener('change', async () => {
    if (!file.files[0]) return;
    note.textContent = 'Uploading to Google Drive...';
    try {
      const res = await api({ action: 'upload', data: await shrink(file.files[0]), mime: 'image/jpeg' });
      uploaded = res.url;
      url.value = '';
      show(uploaded);
      note.textContent = `Uploaded: ${file.files[0].name}`;
    } catch (err) {
      uploaded = '';
      note.textContent = FILE_HINT;
      $('addStatus').textContent = err.message;
    }
  });
  box.append(url, or, file, note, img);
  return box;
}
