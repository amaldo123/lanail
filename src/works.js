// EDIT ME: photos of our work and videos copied from the studio's TikTok (@la_nailstudio).
// `design` is what "Try this look" loads onto the hand. `tag` drives the filter chips.
import { byId, designs } from './content.js';
import { asset } from './asset.js';
import { designFromRow, IMAGE_SECTIONS } from './schema.js';

const t = (en, am) => ({ en, am });
export const tags = {
  all: t('All', 'ሁሉም'), classic: t('Classic', 'ክላሲክ'), floral: t('Floral', 'አበባ'),
  glam: t('Glam', 'ብልጭልጭ'), bold: t('Bold', 'ደማቅ'), festive: t('Festive', 'የበዓል'),
};

const shot = (n, en, am, id, tag) => ({ img: asset(`img/nail-${n}.webp`), en, am, design: byId[id], tag, w: 648, h: 756 });
export const photos = [
  shot('01', 'Classic French', 'ክላሲክ ፍሬንች', 'french', 'classic'),
  shot('02', 'White Blossom', 'ነጭ አበባ', 'blossom', 'floral'),
  shot('03', 'Pink Petal French', 'ሮዝ አበባ ፍሬንች', 'french', 'floral'),
  shot('04', 'Wild Orchid', 'የዱር ኦርኪድ', 'orchid', 'bold'),
  shot('05', 'Golden Coil', 'የወርቅ ጥምዝ', 'coil', 'glam'),
  shot('06', 'Bow & Pearl', 'ሪባን እና ዕንቁ', 'blossom', 'glam'),
  shot('07', 'Lemon Dots', 'ቢጫ ነጠብጣብ', 'lemon', 'bold'),
  shot('08', 'Snow Flower', 'የበረዶ አበባ', 'blossom', 'floral'),
  shot('09', 'Blue Lagoon', 'ሰማያዊ ሐይቅ', 'lagoon', 'bold'),
  shot('10', 'Pink Ribbon', 'ሮዝ ሪባን', 'hearts', 'classic'),
  shot('11', 'Gilded Nude', 'ወርቃማ ኑድ', 'coil', 'glam'),
  shot('12', 'Monochrome Bow', 'ጥቁርና ነጭ ሪባን', 'cow', 'bold'),
  { img: asset('img/la-avatar.webp'), en: 'Pastel Rainbow French', am: 'ባለ ብዙ ቀለም ፍሬንች', design: byId.rainbow, tag: 'classic', w: 640, h: 640 },
];

// plays = view count when we copied it. pos = how the 9:16 frame is cropped in square cards.
const clip = (n, id, plays, en, am, design, tag, pos = '50% 50%') => ({ img: asset(`img/work-${n}.webp`), id, plays, en, am, design: byId[design], tag, pos, w: 576, h: 1024 });
export const clips = [
  clip('02', '7483513077762215223', 92700, 'Pink Glow Set', 'ሮዝ ጄል ስብስብ', 'hearts', 'classic', '50% 62%'),
  clip('03', '7598210099517115655', 902300, 'Nude Almond Set', 'ኑድ አልመንድ', 'french', 'classic', '50% 70%'),
  clip('04', '7724010920866762004', 153, 'Green Garden French', 'አረንጓዴ ፍሬንች', 'mint', 'floral', '50% 45%'),
  clip('06', '7722152243134303509', 306, 'Gold Frame & Stars', 'የወርቅ ክፈፍ', 'starry', 'glam', '50% 55%'),
  clip('07', '7721780156225899796', 6636, 'Holiday Snowflakes', 'የበዓል የበረዶ ቅንጣት', 'snow', 'festive', '60% 45%'),
  clip('08', '7720672748158127381', 318, 'Spring Blooms', 'የጸደይ አበቦች', 'blossom', 'floral', '50% 60%'),
  clip('09', '7719924115376835861', 1066, 'Amber Stilettos', 'አምበር ስቲሌቶ', 'sunset', 'bold', '50% 55%'),
  clip('10', '7719182595178679573', 690, 'Orange Blossom', 'ብርቱካናማ አበባ', 'sunset', 'floral', '50% 60%'),
  clip('11', '7718063565021695252', 208, 'Cow Print French', 'የላም ቆዳ ፍሬንች', 'cow', 'bold', '50% 55%'),
  clip('12', '7717706067039358214', 381, 'Plaid & Spots', 'ፕሌድ እና ነጠብጣብ', 'cow', 'festive', '50% 55%'),
  clip('13', '7716915298959445269', 242, 'Teal Chrome', 'ቲል ክሮም', 'mint', 'glam', '50% 40%'),
].map((c) => ({ ...c, href: `https://www.tiktok.com/@la_nailstudio/video/${c.id}` }));

// These arrays are filled in place, so every module that imported them sees the rows added from the Google Sheet.
// ring = 3D carousel, reels = TikTok strip, extras = design gallery only. All of them also feed the grid and the photo strip.
export const extras = [];
export const reels = [...clips].sort((a, b) => b.plays - a.plays);
export const everything = [...photos, ...clips, ...extras];

const text = (v) => String(v ?? '').trim();
const isUrl = (v) => /^https?:\/\//i.test(text(v));
const has = (o, k) => Object.hasOwn(o, k);

// Sheet rows -> site items. Sections: ring | designs | reels | studio (see schema.js). Rows from before sections existed
// have no section, so kind "reel" means reels and anything else means ring. Bad rows are skipped, never fatal.
export function applyRemote(rows = [], categories = []) {
  categories.forEach((c) => {
    const id = text(c.id);
    const en = text(c.name_en);
    if (!id || !en || id === 'all' || has(tags, id)) return;
    tags[id] = t(en, text(c.name_am) || en);
  });
  const live = rows.filter((r) => text(r.status).toLowerCase() !== 'hidden');
  const sectionOf = (r) => text(r.section) || (text(r.kind) === 'reel' ? 'reels' : 'ring');
  const names = (r) => { const en = text(r.name_en) || 'New set'; return { en, am: text(r.name_am) || en }; };

  // Ready-made designs first, so photo rows can point at them.
  live.filter((r) => sectionOf(r) === 'studio').forEach((r) => {
    const id = `u_${text(r.id)}`;
    const design = designFromRow(r);
    if (!text(r.id) || !design || has(byId, id)) return;
    designs.push({ id, ...names(r), design });
    byId[id] = design;
  });

  const seen = new Set(everything.map((w) => w.img));
  live.forEach((r) => {
    const section = sectionOf(r);
    const img = text(r.image);
    if (!IMAGE_SECTIONS.includes(section) || !isUrl(img) || seen.has(img)) return;
    if (section === 'reels' && !isUrl(r.link)) return;
    seen.add(img);
    const tag = text(r.tag);
    const item = { img, ...names(r), design: byId[text(r.design)] || byId.french, tag: tag !== 'all' && has(tags, tag) ? tag : 'classic', remote: true, w: 648, h: 756 };
    if (section === 'reels') {
      Object.assign(item, { href: text(r.link), plays: Number(r.plays) || 0, pos: '50% 50%', w: 576, h: 1024 });
      clips.push(item);
    } else if (section === 'designs') {
      extras.push(item);
    } else {
      photos.push(item);
    }
  });
  reels.splice(0, reels.length, ...[...clips].sort((a, b) => b.plays - a.plays));
  everything.splice(0, everything.length, ...photos, ...clips, ...extras);
}
