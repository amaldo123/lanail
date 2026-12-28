# Manage website photos from a Google Sheet (no server, no database)

The sheet is the database. A small Google Apps Script attached to it is the "backend".
Your website reads photos from it, and the admin page (`/admin.html`) writes to it.
Everything is free and runs on your own Google account.

```
Visitors ──► website ──GET──► Apps Script ──► Google Sheet "Works"
Admin    ──► /admin.html ─POST (password)──►  Apps Script ──► Google Sheet (+ Drive for uploads)
```

## Quick checklist (about 5 minutes, all inside your own Google account)

Nobody else needs your Google login or the admin password. Do these clicks yourself:

1. New Google Sheet > **Extensions > Apps Script** > paste `scripts/google-apps-script/Code.gs` > Save.
2. **Project Settings > Script properties**: add `ADMIN_PASSWORD` = a long password.
3. Pick the function **setupSheet** (and **authorizeDrive** for uploads) > **Run** > allow access.
4. **Deploy > New deployment > Web app**: Execute as *Me*, access *Anyone* > copy the `/exec` URL.
5. In a terminal here: `node scripts/connect.mjs <the /exec URL>`. It checks everything and saves the URL to `.env.local`.
   To test the admin password as well: `ADMIN_PASSWORD='your password' node scripts/connect.mjs <url>` (typed only in your own terminal).
6. `npm run build`, then upload the `dist` folder. Open `/admin.html` and sign in.

Details for each step are below.

## 1. Create the sheet and script (5 minutes)

1. Create a new Google Sheet, for example "La Nail Studio website".
2. Open **Extensions > Apps Script**.
3. Delete the sample code and paste all of `scripts/google-apps-script/Code.gs`. Save.
4. Open **Project Settings (gear) > Script properties > Add script property**:
   - Property: `ADMIN_PASSWORD`
   - Value: a long password only you know (12+ characters).
5. In the editor pick the function `authorizeDrive`, press **Run**, and accept the permission prompts.
   (This allows photo uploads to your Drive. Skip it if you will only paste links.)
6. **Deploy > New deployment > type: Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Press Deploy and copy the **Web app URL** (ends with `/exec`).

The first request creates two tabs: **Works** and **Categories**. (If you already used the first version, the script adds the new columns to your existing Works tab and keeps your rows. Redeploy it as a **new version**.)

## 2. Connect the website

`node scripts/connect.mjs <url>` already saved it to `.env.local`, which `npm run build` reads. Or put it in `src/config.js`:

```js
scriptUrl: import.meta.env.VITE_SCRIPT_URL || 'https://script.google.com/macros/s/XXXXXXXX/exec',
```

Then `npm run build` and upload the `dist` folder as before.
(Alternative: build with the environment variable `VITE_SCRIPT_URL=...`.)

## 3. Use it

Open `https://your-site/admin.html` and sign in.

**Step 1: choose where it appears.** The form then shows exactly the fields that section needs. Every field marked * is required, and the page and the script both refuse an incomplete entry.

| Section | Where it shows on the site | Fields you fill in |
| --- | --- | --- |
| Our previous work | 3D carousel (also the grid and photo strip) | image, English name, Amharic name, category, closest design |
| Design gallery | filterable photo grid (also the photo strip) | image, English name, Amharic name, category, closest design |
| TikTok reels | sideways "Fresh from TikTok" strip (also the grid) | the above + TikTok video link + views |
| Try-it-on designs | "Ready-made designs" cards next to the hand | English name, Amharic name, shape, length, colour, finish, nail art (no photo) |

- **Image**: paste a link (Google Drive share links are converted for you) or upload a file. Uploads are shrunk and saved to a Drive folder called "La Nail Studio uploads".
- **Closest design**: the look that "Try this look" puts on the hand. It can be a built-in design or one you made in *Try-it-on designs*.
- **Views** sorts the reels, most watched first.

**Categories.** Add one in the *Categories* box with an English name, an Amharic name and the sections it is used in. It then appears in the Category list of those sections only, and becomes a filter button on the website's design gallery. A category cannot be deleted while items still use it, and a design cannot be deleted while photos point at it.

**Hide / Show / Delete** rows from the list, filtered by section. You can also edit the sheet by hand: set `status` to `hidden` to remove a row from the site.

New items show on the site within a minute. Returning visitors see the last saved list instantly and get the fresh one on their next visit. The website layout and design never change: items just fill the sections that already exist.

### Adding a new field or section later

Everything is described in `src/schema.js` (sections and their fields). Add a field there and the admin form shows it. Then add the same name to `SECTION_FIELDS` in `Code.gs` and redeploy. `tests/server.mjs` fails if the two lists disagree.

## Things to know

- **Redeploying**: if you change `Code.gs`, use **Deploy > Manage deployments > edit > New version**. The URL stays the same.
- **Security**: the password is checked inside Apps Script, never stored in the website files. The public part of the website can only *read* the photo list. Anyone can see the list of image links, which is public anyway. Wrong guesses are slowed down by an 800 ms delay. Use a strong password and do not share the `/admin.html` page link in public places.
- **Image links** must be public (`https://...`). Drive images need "Anyone with the link can view" (uploads do this for you).
- **Limits**: Apps Script allows about 20,000 requests a day on a free account, far more than a salon site needs.
- **If the sheet is down**, the website simply shows the built-in photos.

## Other ways to do it

| Option | Good | Not so good |
| --- | --- | --- |
| **Google Sheet + Apps Script (this)** | Free, you already know Sheets, edit by hand or by admin page, no hosting | Small delay (~1 s) on first load, simple password only |
| Publish the sheet as CSV ("Publish to web") + read-only | Simplest, no script at all | No admin page: you edit the sheet directly |
| Cloudinary free plan | Real image hosting and resizing, upload widget | Another account to manage, admin needs a signed upload |
| Supabase / Firebase free tier | Real login, storage, database | More setup, a new service to learn |
| Decap CMS / Git-based CMS | Edits are saved in your repo | Needs Git hosting (Netlify / GitHub Pages) and a rebuild per change |
