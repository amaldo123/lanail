# La Nail Studio website

Website for La Nail Studio (Bole, Addis Ababa): photo gallery, TikTok reels, a try-it-on nail designer with real hand photos, and booking by SMS.
Photos and categories are managed from a Google Sheet through an admin page.

Live site: https://amaldo123.github.io/lanail/  
Admin page: https://amaldo123.github.io/lanail/admin.html

## QR code

`qr/la-nail-studio-qr.png` (print) and `qr/la-nail-studio-qr.svg` (any size) open the live site.
If the address ever changes, run `python scripts/make_qr.py <new address>`.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # output in dist/
```

## Hosting

Pushing to `main` builds and publishes the site with GitHub Pages (see `.github/workflows/deploy.yml`).
The repo's Pages source must be set to **GitHub Actions** (Settings > Pages).

## Managing photos

See [SETUP-GOOGLE-SHEET.md](SETUP-GOOGLE-SHEET.md). The Google Apps Script web app URL is in `src/config.js`.
The admin password lives only in the Apps Script project properties, never in this repo.

## Tests

`tests/server.mjs` and `tests/server2.mjs` check the Google script. `tests/admin.mjs` and `tests/check.mjs` drive the site in a browser
(see the comment at the top of each file for how to run it).

Hand photo: "Hand female 1" by Sciencia58, Wikimedia Commons, CC BY-SA 4.0.

TikTok cover frames and the studio's artwork come from the studio's own TikTok account.
