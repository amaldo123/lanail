// EDIT ME: paste the "Web app" URL you get after deploying scripts/google-apps-script/Code.gs
// (see SETUP-GOOGLE-SHEET.md). Leave it empty to show only the built-in photos.
export const remote = {
  scriptUrl: import.meta.env.VITE_SCRIPT_URL || 'https://script.google.com/macros/s/AKfycbzrSjpIgIJZrnVlf0pQ79F6Ibr_bp99Ff2Qvpso6IiRB1ImjdZaU0J2frtkBZcczYAY/exec',
  // How long a first-time visitor waits for the sheet before the built-in photos are shown.
  waitMs: 2500,
};
