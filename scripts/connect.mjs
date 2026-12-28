// Connects the website to your Google Sheet and checks that it works.
//   node scripts/connect.mjs https://script.google.com/macros/s/XXXX/exec
// Optional: set ADMIN_PASSWORD in your own terminal to also test the admin login (never paste it anywhere else):
//   ADMIN_PASSWORD='your password' node scripts/connect.mjs <url>
// What it does: checks the URL, reads the public list, tests the admin password if given, then saves the URL
// in .env.local as VITE_SCRIPT_URL so `npm run build` uses it.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const url = (process.argv[2] || '').trim();
const say = (ok, text) => console.log(`${ok ? 'OK  ' : 'FAIL'} ${text}`);
class Stop extends Error {}
const stop = (text, hint) => { say(false, text); if (hint) console.log(`     ${hint}`); throw new Stop(text); };

async function main() {
if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) {
  stop('That is not a web app URL.', 'It looks like https://script.google.com/macros/s/XXXX/exec  (Deploy > Manage deployments > Web app URL).');
}

async function json(res) {
  const text = await res.text();
  try { return JSON.parse(text); } catch { return null; }
}

let data;
try {
  data = await json(await fetch(`${url}?action=list`, { redirect: 'follow' }));
} catch (err) {
  stop(`Could not reach Google: ${err.message}`, 'Check your internet connection.');
}
if (!data) stop('Google answered with a page, not data.', 'In the deployment set "Who has access" to "Anyone", and redeploy as a New version.');
if (!data.ok || !Array.isArray(data.rows)) {
  stop('The script answered, but not with the photo list.', 'Make sure the latest Code.gs is pasted in and deployed as a New version.');
}
say(true, `Public list works: ${data.rows.length} item(s), ${(data.categories || []).length} custom categor${(data.categories || []).length === 1 ? 'y' : 'ies'}.`);

const password = process.env.ADMIN_PASSWORD;
if (password) {
  try {
    const res = await json(await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'check', password }) }));
    if (!res) stop('Admin check got no data back.');
    if (res.ok) say(true, 'Admin password is accepted.');
    else stop(res.error === 'wrong_password' ? 'The admin password was refused.' : `Admin check failed: ${res.message || res.error}`,
      'Set the ADMIN_PASSWORD script property (Project Settings > Script properties), then deploy a New version.');
  } catch (err) {
    stop(`Admin check could not run: ${err.message}`);
  }
} else {
  console.log('SKIP admin password test (set ADMIN_PASSWORD in your terminal to include it).');
}

writeFileSync(fileURLToPath(new URL('../.env.local', import.meta.url)), `VITE_SCRIPT_URL=${url}\n`);
say(true, 'Saved to .env.local. Next: npm run build, then upload the dist folder.');
}

// Stop = a problem already explained above; anything else is a real bug and is shown in full.
main().catch((err) => { process.exitCode = 1; if (!(err instanceof Stop)) console.error(err); });
