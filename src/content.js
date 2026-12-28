// EDIT ME: business details, ready-made designs, design options and the service menu.
export const business = {
  phones: ['0988848218', '0909411811'],
  tiktok: 'https://www.tiktok.com/@la_nailstudio',
  map: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Bole Medhanialem School, Addis Ababa'),
  // Numbers shown in the stats strip (from the TikTok profile, December 2026).
  stats: { followers: 11200, likes: 204600, videos: 422 },
};

const t = (en, am) => ({ en, am });

// Ready-made designs. They appear as cards in the studio and load onto the hand with one tap.
const made = (id, en, am, shape, length, color, art, finish = 'gloss') => ({ id, en, am, design: { shape, length, color, art, finish } });
export const designs = [
  made('french', 'Classic French', 'ክላሲክ ፍሬንች', 'almond', 1, '#f3c1b8', 'french'),
  made('sunset', 'Sunset Ombré', 'የጀምበር ኦምብሬ', 'almond', 2, '#f08a3c', 'ombre'),
  made('blossom', 'White Blossom', 'ነጭ አበባ', 'stiletto', 2, '#fff4ee', 'flower'),
  made('orchid', 'Wild Orchid', 'የዱር ኦርኪድ', 'square', 2, '#f08a3c', 'animal'),
  made('coil', 'Golden Coil', 'የወርቅ ጥምዝ', 'stiletto', 2, '#a3123f', 'gold'),
  made('lemon', 'Lemon Dots', 'ቢጫ ነጠብጣብ', 'stiletto', 2, '#f6e25a', 'dots'),
  made('lagoon', 'Blue Lagoon', 'ሰማያዊ ሐይቅ', 'stiletto', 2, '#3fa9e8', 'flower', 'cateye'),
  made('hearts', 'Pink Hearts', 'ሮዝ ልቦች', 'almond', 2, '#ff78bf', 'hearts'),
  made('cow', 'Milk Cow', 'የላም ቆዳ', 'coffin', 2, '#fff4ee', 'cow'),
  made('checker', 'Checkerboard', 'ቼከርቦርድ', 'almond', 1, '#f3c1b8', 'checker'),
  made('starry', 'Starry Night', 'ከዋክብት ሌሊት', 'square', 2, '#2b3442', 'stars', 'cateye'),
  made('snow', 'Snowflake Red', 'ቀይ የበረዶ ቅንጣት', 'coffin', 2, '#d9281e', 'snow'),
  made('tibeb', 'Tibeb', 'ጥበብ', 'almond', 1, '#fff4ee', 'tibeb'),
  made('glam', 'Glitter Glam', 'ብልጭልጭ', 'stiletto', 2, '#c9ced6', 'glitter', 'chrome'),
  made('mint', 'Mint Chrome', 'ሚንት ክሮም', 'almond', 1, '#9ad9c1', 'none', 'chrome'),
  made('berry', 'Berry Matte', 'ቤሪ ማት', 'oval', 0, '#a3123f', 'none', 'matte'),
  made('rainbow', 'Pastel Rainbow', 'ባለ ብዙ ቀለም', 'stiletto', 2, '#f3c1b8', 'rainbow'),
];
export const byId = Object.fromEntries(designs.map((d) => [d.id, d.design]));

export const shapes = { oval: t('Oval', 'ሞላላ'), square: t('Square', 'ካሬ'), almond: t('Almond', 'አልመንድ'), coffin: t('Coffin', 'ኮፊን'), stiletto: t('Stiletto', 'ስቲሌቶ') };
export const lengths = [t('Short', 'አጭር'), t('Medium', 'መካከለኛ'), t('Long', 'ረጅም')];
export const colors = {
  '#f3c1b8': t('Bare blush', 'ፈዛዛ ሮዝ'), '#ff78bf': t('Hot pink', 'ደማቅ ሮዝ'), '#a3123f': t('Berry', 'ቤሪ ቀይ'),
  '#d9281e': t('Red', 'ቀይ'), '#f08a3c': t('Apricot', 'ብርቱካናማ'), '#f6e25a': t('Lemon', 'ቢጫ'),
  '#2f8f83': t('Teal', 'አረንጓዴ-ሰማያዊ'), '#3fa9e8': t('Lagoon', 'ሰማያዊ'), '#6b4a3a': t('Buna brown', 'ቡናማ'),
  '#1d1719': t('Black', 'ጥቁር'), '#fff4ee': t('Milk', 'ወተት ነጭ'), '#b79bf0': t('Lilac', 'ሊላ'),
  '#9ad9c1': t('Mint', 'ሚንት'), '#d4a74a': t('Gold', 'ወርቃማ'), '#c9ced6': t('Silver', 'ብር'), '#2b3442': t('Midnight', 'ጥቁር ሰማያዊ'),
};
export const finishes = { gloss: t('Gloss', 'አንጸባራቂ'), matte: t('Matte', 'ማት'), chrome: t('Chrome', 'ክሮም'), cateye: t('Cat-eye', 'ካት-አይ') };
export const arts = {
  none: t('Plain', 'ያለ ንድፍ'), french: t('French tip', 'ፍሬንች'), ombre: t('Ombré', 'ኦምብሬ'), flower: t('Flower', 'አበባ'), dots: t('Dots', 'ነጠብጣብ'),
  animal: t('Animal', 'የእንስሳ ቆዳ'), cow: t('Cow print', 'የላም ቆዳ'), hearts: t('Hearts', 'ልቦች'), stars: t('Stars', 'ከዋክብት'),
  glitter: t('Glitter', 'ብልጭልጭ'), checker: t('Checker', 'ቼከር'), snow: t('Snowflake', 'የበረዶ ቅንጣት'),
  gold: t('Gold line', 'የወርቅ መስመር'), tibeb: t('Tibeb', 'ጥበብ'), rainbow: t('Rainbow tips', 'ባለ ቀለም ጫፍ'),
};
export const tones = { light: t('Light', 'ፈካ ያለ'), medium: t('Medium', 'መካከለኛ'), dark: t('Dark', 'ጠየም ያለ') };

// Service menu: edit to match what the salon offers.
const svc = (en, enText, am, amText) => ({ en: [en, enText], am: [am, amText] });
export const services = [
  svc('Classic manicure', 'Shape, cuticle care and polish.', 'ክላሲክ ማኒኪውር', 'ቅርጽ ማስተካከል፣ የጥፍር ዙሪያ እንክብካቤ እና ቀለም።'),
  svc('Gel polish', 'High-shine colour, cured under the lamp.', 'ጄል ቀለም', 'በመብራት የሚደርቅ አንጸባራቂ ቀለም።'),
  svc('Poly gel', 'Light, strong and sculpted extensions.', 'ፖሊ ጄል', 'ቀላል፣ ጠንካራ እና የተቀረጸ ማስረዘም።'),
  svc('Extensions', 'Any shape, any length, with gel colour.', 'ጥፍር ማስረዘም', 'በፈለጉት ቅርጽና ርዝመት፣ ከጄል ቀለም ጋር።'),
  svc('Acrylic full set', 'Sculpted, strong and ready for art.', 'ሙሉ አክሪሊክ', 'ጠንካራ፣ የተቀረጸ እና ለንድፍ ዝግጁ።'),
  svc('Nail art', '3D flowers, bows, chrome, hand-painted detail.', 'የጥፍር ንድፍ', '3D አበባ፣ ሪባን፣ ክሮም እና በእጅ የተሳለ ንድፍ።'),
  svc('Pedicure', 'Soak, scrub, shape and colour.', 'ፔዲኪውር', 'መዘፍዘፍ፣ ማጽዳት፣ ቅርጽ እና ቀለም።'),
  svc('Lashes', 'Lash services to go with your nails. Ask us about styles.', 'ሽፋሽፍት', 'ከጥፍርዎ ጋር የሚሄድ የሽፋሽፍት አገልግሎት። ስለ ዓይነቶቹ ይጠይቁን።'),
  svc('Nail training', 'Learn nail technique and nail art at the L.A. Nail Training Academy.', 'የጥፍር ሥልጠና', 'በL.A. Nail Training Academy የጥፍር ቴክኒክና ንድፍ ይማሩ።'),
];
