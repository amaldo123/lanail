/**
 * La Nail Studio: tiny "backend" that lives inside your Google Sheet.
 * Paste this into Extensions > Apps Script of the sheet, set the ADMIN_PASSWORD script property,
 * then Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 * Full steps: SETUP-GOOGLE-SHEET.md
 *
 * Tabs it manages: "Works" (photos, reels, ready-made designs) and "Categories".
 * The lists in the "Website options" block below mirror src/content.js and src/schema.js.
 * tests/server.mjs fails if they drift apart.
 */
var WORKS = 'Works';
var CATS = 'Categories';
var HEADERS = ['id', 'created', 'section', 'kind', 'image', 'name_en', 'name_am', 'tag', 'design', 'link', 'plays', 'shape', 'length', 'color', 'finish', 'art', 'status'];
var CAT_HEADERS = ['id', 'name_en', 'name_am', 'sections', 'created'];
var PUBLIC_FIELDS = ['id', 'section', 'kind', 'image', 'name_en', 'name_am', 'tag', 'design', 'link', 'plays', 'shape', 'length', 'color', 'finish', 'art'];

// ---- Website options ----
var IMAGE_FIELDS = ['image', 'name_en', 'name_am', 'tag', 'design'];
var SECTION_FIELDS = {
  ring: IMAGE_FIELDS,
  designs: IMAGE_FIELDS,
  reels: IMAGE_FIELDS.concat(['link', 'plays']),
  studio: ['name_en', 'name_am', 'shape', 'length', 'color', 'finish', 'art'],
};
var SHAPES = ['oval', 'square', 'almond', 'coffin', 'stiletto'];
var LENGTHS = ['0', '1', '2'];
var COLORS = ['#f3c1b8', '#ff78bf', '#a3123f', '#d9281e', '#f08a3c', '#f6e25a', '#2f8f83', '#3fa9e8', '#6b4a3a', '#1d1719', '#fff4ee', '#b79bf0', '#9ad9c1', '#d4a74a', '#c9ced6', '#2b3442'];
var FINISHES = ['gloss', 'matte', 'chrome', 'cateye'];
var ARTS = ['none', 'french', 'ombre', 'flower', 'dots', 'animal', 'cow', 'hearts', 'stars', 'glitter', 'checker', 'snow', 'gold', 'tibeb', 'rainbow'];
var BUILTIN_DESIGNS = ['french', 'sunset', 'blossom', 'orchid', 'coil', 'lemon', 'lagoon', 'hearts', 'cow', 'checker', 'starry', 'snow', 'tibeb', 'glam', 'mint', 'berry', 'rainbow'];
var BUILTIN_TAGS = ['classic', 'floral', 'glam', 'bold', 'festive'];
var LABELS = { image: 'Image', name_en: 'English name', name_am: 'Amharic name', tag: 'Category', design: 'Closest design', link: 'TikTok video link', plays: 'Views', shape: 'Nail shape', length: 'Nail length', color: 'Base colour', finish: 'Finish', art: 'Nail art' };
// ---- end ----

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }

// Creates the tab if needed and adds any column an older sheet does not have yet.
function tab_(name, headers) {
  var sh = ss_().getSheetByName(name);
  if (!sh) {
    sh = ss_().insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    return sh;
  }
  var have = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0];
  headers.forEach(function (h) {
    if (have.indexOf(h) < 0) { sh.getRange(1, have.length + 1).setValue(h).setFontWeight('bold'); have.push(h); }
  });
  return sh;
}

function read_(name, headers) {
  var sh = tab_(name, headers);
  var values = sh.getDataRange().getValues();
  var head = values.shift();
  var out = [];
  values.forEach(function (v) {
    var r = {};
    head.forEach(function (h, k) { r[h] = v[k] instanceof Date ? v[k].toISOString() : v[k]; });
    if (r.id || r.image) out.push(r);
  });
  return out;
}

function append_(name, headers, obj) {
  var sh = tab_(name, headers);
  var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  sh.appendRow(head.map(function (h) { return safe_(obj[h]); }));
}

// A cell that starts with = + - @ would run as a formula, so store it as plain text.
function safe_(v) {
  if (v === undefined || v === null) return '';
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function fail_(code, message, field) { return json_({ ok: false, error: code, message: message || code, field: field || '' }); }

function isAdmin_(password) {
  var real = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  if (!real || !password) return false;
  var a = String(password), b = String(real), diff = a.length ^ b.length;
  for (var i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

function categories_() { return read_(CATS, CAT_HEADERS); }
function categoryIds_() { return BUILTIN_TAGS.concat(categories_().map(function (c) { return String(c.id); })); }
function studioDesignIds_() {
  return read_(WORKS, HEADERS).filter(function (r) { return r.section === 'studio'; }).map(function (r) { return 'u_' + r.id; });
}

// ---- Validation: every field a section lists is required ----
function validate_(req) {
  var section = String(req.section || '');
  var fields = SECTION_FIELDS[section];
  if (!fields) return { error: fail_('bad_section', 'Choose where this appears on the website.', 'section') };
  var v = { section: section };
  for (var i = 0; i < fields.length; i++) {
    var f = fields[i];
    var raw = req[f] === undefined || req[f] === null ? '' : String(req[f]).trim();
    if (raw === '') return { error: fail_('missing_field', LABELS[f] + ' is required for this section.', f) };
    var msg = check_(f, raw, section);
    if (msg) return { error: fail_('bad_field', msg, f) };
    v[f] = f === 'plays' ? Number(raw) : (f === 'color' ? raw.toLowerCase() : raw);
  }
  v.kind = section === 'reels' ? 'reel' : 'photo';
  return { values: v };
}

function check_(f, raw, section) {
  if (f === 'image' || f === 'link') {
    if (!/^https?:\/\/\S+$/i.test(raw)) return LABELS[f] + ' must be a link starting with https://';
    if (f === 'link' && !/tiktok\.com\//i.test(raw)) return 'The video link must be a tiktok.com link.';
  } else if (f === 'name_en' || f === 'name_am') {
    if (raw.length > 80) return LABELS[f] + ' is too long (80 letters at most).';
  } else if (f === 'plays') {
    if (!/^\d{1,12}$/.test(raw)) return 'Views must be a whole number, 0 or more.';
  } else if (f === 'tag') {
    if (categoryIds_().indexOf(raw) < 0) return 'That category does not exist. Add it in the Categories box first.';
    var c = categories_().filter(function (x) { return String(x.id) === raw; })[0];
    if (c && c.sections && String(c.sections).split(',').indexOf(section) < 0) return 'That category is not set up for this section.';
  } else if (f === 'design') {
    if (BUILTIN_DESIGNS.concat(studioDesignIds_()).indexOf(raw) < 0) return 'Pick one of the listed designs.';
  } else if (f === 'shape') {
    if (SHAPES.indexOf(raw) < 0) return 'Pick a nail shape from the list.';
  } else if (f === 'length') {
    if (LENGTHS.indexOf(raw) < 0) return 'Pick a nail length from the list.';
  } else if (f === 'color') {
    if (COLORS.indexOf(raw.toLowerCase()) < 0) return 'Pick a colour from the list.';
  } else if (f === 'finish') {
    if (FINISHES.indexOf(raw) < 0) return 'Pick a finish from the list.';
  } else if (f === 'art') {
    if (ARTS.indexOf(raw) < 0) return 'Pick a nail art style from the list.';
  }
  return '';
}

function slug_(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
}

// Public: the website reads this. Only the fields the site needs are exposed.
function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'list') {
    var rows = read_(WORKS, HEADERS).filter(function (r) { return String(r.status).toLowerCase() !== 'hidden'; }).map(function (r) {
      var o = {};
      PUBLIC_FIELDS.forEach(function (f) { o[f] = r[f]; });
      return o;
    });
    var cats = categories_().map(function (c) { return { id: c.id, name_en: c.name_en, name_am: c.name_am }; });
    return json_({ ok: true, rows: rows, categories: cats });
  }
  return json_({ ok: true, name: 'La Nail Studio works API' });
}

function findRow_(name, headers, id) {
  if (!id) return 0;
  var sh = tab_(name, headers);
  var col = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].indexOf('id') + 1;
  if (sh.getLastRow() < 2) return 0;
  var ids = sh.getRange(2, col, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}

function driveFolder_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('UPLOAD_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) { /* recreate */ } }
  var folder = DriveApp.createFolder('La Nail Studio uploads');
  props.setProperty('UPLOAD_FOLDER_ID', folder.getId());
  return folder;
}

// Run this once from the editor to grant the Drive permission needed for uploads.
function authorizeDrive() {
  driveFolder_();
}

// Admin: everything below needs the password.
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var req = JSON.parse(e.postData.contents);
    if (!isAdmin_(req.password)) {
      Utilities.sleep(800); // slows down password guessing
      return fail_('wrong_password', 'Wrong password.');
    }
    lock.waitLock(15000);
    switch (req.action) {
      case 'check': return json_({ ok: true });
      case 'list': return json_({ ok: true, rows: read_(WORKS, HEADERS), categories: categories_() });
      case 'add': return addWork_(req);
      case 'status': return setStatus_(req);
      case 'delete': return deleteWork_(req);
      case 'addCategory': return addCategory_(req);
      case 'deleteCategory': return deleteCategory_(req);
      case 'upload': return upload_(req);
      default: return fail_('unknown_action', 'Unknown action.');
    }
  } catch (err) {
    return fail_('server_error', String(err && err.message || err));
  } finally {
    try { lock.releaseLock(); } catch (x) { /* not held */ }
  }
}

function addWork_(req) {
  var res = validate_(req);
  if (res.error) return res.error;
  var v = res.values;
  v.id = Utilities.getUuid().slice(0, 8);
  v.created = new Date();
  v.status = 'live';
  append_(WORKS, HEADERS, v);
  return json_({ ok: true, id: v.id });
}

function setStatus_(req) {
  var row = findRow_(WORKS, HEADERS, req.id);
  if (!row) return fail_('not_found', 'That row no longer exists. Refresh the list.');
  var sh = tab_(WORKS, HEADERS);
  // Look the column up in the sheet itself: sheets made before sections existed have a different column order.
  var col = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].indexOf('status') + 1;
  sh.getRange(row, col).setValue(req.status === 'hidden' ? 'hidden' : 'live');
  return json_({ ok: true });
}

function deleteWork_(req) {
  var row = findRow_(WORKS, HEADERS, req.id);
  if (!row) return fail_('not_found', 'That row no longer exists. Refresh the list.');
  var all = read_(WORKS, HEADERS);
  var target = all.filter(function (r) { return String(r.id) === String(req.id); })[0];
  if (target && target.section === 'studio') {
    var users = all.filter(function (r) { return r.design === 'u_' + target.id; });
    if (users.length) return fail_('in_use', users.length + ' photo(s) use this design. Change or delete them first.');
  }
  tab_(WORKS, HEADERS).deleteRow(row);
  return json_({ ok: true });
}

function addCategory_(req) {
  var name = String(req.name_en || '').trim();
  var am = String(req.name_am || '').trim();
  var secs = (Array.isArray(req.sections) ? req.sections : []).filter(function (s) { return SECTION_FIELDS[s] && SECTION_FIELDS[s].indexOf('tag') >= 0; });
  if (!name) return fail_('missing_field', 'English name is required.', 'name_en');
  if (!am) return fail_('missing_field', 'Amharic name is required.', 'name_am');
  if (name.length > 40 || am.length > 40) return fail_('bad_field', 'Category names are 40 letters at most.', 'name_en');
  if (!secs.length) return fail_('missing_field', 'Choose at least one section for this category.', 'sections');
  var id = slug_(name);
  if (!id || id === 'all') return fail_('bad_field', 'Use letters or numbers in the category name.', 'name_en');
  if (categoryIds_().indexOf(id) >= 0) return fail_('duplicate', 'A category called "' + name + '" already exists.', 'name_en');
  append_(CATS, CAT_HEADERS, { id: id, name_en: name, name_am: am, sections: secs.join(','), created: new Date() });
  return json_({ ok: true, id: id });
}

function deleteCategory_(req) {
  var id = String(req.id || '');
  var row = findRow_(CATS, CAT_HEADERS, id);
  if (!row) return fail_('not_found', 'That category no longer exists. Refresh the list.');
  var inUse = read_(WORKS, HEADERS).filter(function (r) { return String(r.tag) === id; }).length;
  if (inUse) return fail_('in_use', inUse + ' item(s) still use this category. Move or delete them first.');
  tab_(CATS, CAT_HEADERS).deleteRow(row);
  return json_({ ok: true });
}

function upload_(req) {
  var png = req.mime === 'image/png';
  var blob = Utilities.newBlob(Utilities.base64Decode(String(req.data || '')), png ? 'image/png' : 'image/jpeg', 'la-' + Date.now() + (png ? '.png' : '.jpg'));
  var file = driveFolder_().createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return json_({ ok: true, url: 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1200' });
}

// Run this once from the editor (pick "setupSheet" > Run). It creates the tabs and tells you what is still missing.
function setupSheet() {
  tab_(WORKS, HEADERS);
  tab_(CATS, CAT_HEADERS);
  var hasPassword = !!PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  Logger.log('Tabs ready: ' + WORKS + ', ' + CATS + '.');
  Logger.log(hasPassword
    ? 'ADMIN_PASSWORD is set. Next: Deploy > New deployment > Web app, then copy the /exec URL.'
    : 'ADMIN_PASSWORD is NOT set yet. Project Settings > Script properties > Add script property.');
}
