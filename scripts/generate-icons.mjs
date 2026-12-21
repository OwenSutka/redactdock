import { chromium } from '@playwright/test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="100%" height="100%"><rect width="32" height="32" fill="#10231d"/><path d="M9 7.5h10.2l4.3 4.4V24.5H9z" fill="#f5f0e5"/><path d="M19.2 7.5v4.4h4.3" fill="#d9e0d8"/><rect x="11.8" y="15" width="9.5" height="3.2" rx=".8" fill="#ff6b3d"/><rect x="11.8" y="20.2" width="6.4" height="1.6" rx=".8" fill="#10231d" opacity=".55"/></svg>`;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const [fileName, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(`<style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#10231d}svg{display:block}</style>${mark}`);
  await page.screenshot({ path: join(root, 'public', fileName), type: 'png' });
  await page.close();
}
await browser.close();
console.log('Generated app icons.');
