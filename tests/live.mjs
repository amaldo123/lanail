// Read-only checks against the LIVE Google script. Needs the URL in .env.local. Adds and changes nothing.
import { readFileSync } from 'node:fs';
const url = readFileSync(new URL('../.env.local', import.meta.url), 'utf8').match(/VITE_SCRIPT_URL=(\S+)/)[1];
const post = async (b) => (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) })).json();
const pub = await (await fetch(`${url}?action=list`)).json();
console.log('public list      ->', JSON.stringify(pub));
console.log('wrong password   ->', JSON.stringify(await post({ action: 'check', password: 'definitely-wrong' })));
console.log('add, no password ->', JSON.stringify(await post({ action: 'add', section: 'ring' })));
console.log('list, no password->', JSON.stringify(await post({ action: 'list' })));
