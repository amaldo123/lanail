// Public files (images) live next to the page, so the site also works from a subfolder such as GitHub Pages.
export const asset = (path) => `${import.meta.env.BASE_URL}${path}`;
