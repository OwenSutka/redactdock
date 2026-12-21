import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const host = process.env.PUBLIC_HOST || 'redactdock.104-248-122-142.sslip.io';
const key = readFileSync(join(root, '.secrets', 'indexnow-key.txt'), 'utf8').trim();
const sitemap = readFileSync(join(root, 'public', 'sitemap.xml'), 'utf8');
const urlList = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
const keyLocation = `https://${host}/${key}.txt`;
console.log(`Checking key file ${keyLocation}...`);
const keyCheck = await fetch(keyLocation);
if (!keyCheck.ok) {
  console.error(`IndexNow key file is not live (${keyCheck.status}). Deploy the site first.`);
  process.exit(1);
}

const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key, keyLocation, urlList }),
});
console.log(`IndexNow submitted ${urlList.length} URLs: HTTP ${response.status}`);
if (!response.ok) {
  console.error((await response.text()).slice(0, 500));
  process.exit(1);
}
