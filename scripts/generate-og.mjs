import { chromium } from '@playwright/test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box}
  body{margin:0;width:1200px;height:630px;background:#f4efe4;font-family:Inter,'Segoe UI',system-ui,sans-serif;color:#10231d;overflow:hidden;position:relative}
  .glow{position:absolute;right:-80px;top:-20px;width:620px;height:620px;border-radius:50%;background:radial-gradient(circle,rgba(255,107,61,.28),transparent 66%)}
  .wrap{position:relative;display:grid;grid-template-columns:1.1fr .9fr;align-items:center;height:100%;padding:62px 68px;gap:30px}
  .brand{display:flex;align-items:center;gap:13px;font-size:29px;font-weight:800;letter-spacing:-.03em;margin-bottom:44px}
  .mark{width:46px;height:46px;border-radius:13px;background:#10231d;display:grid;place-items:center}
  .eyebrow{font-size:14px;letter-spacing:.19em;font-weight:750;color:#637169;margin:0 0 18px}
  h1{font-family:'Iowan Old Style',Georgia,serif;font-weight:500;font-size:78px;line-height:.96;letter-spacing:-.045em;margin:0 0 24px}
  h1 em{color:#e65a2d;font-weight:500}
  p{font-size:24px;line-height:1.45;color:#345248;max-width:560px;margin:0}
  .sheet{position:relative;justify-self:end;width:355px;height:455px;background:#fffdf8;border:1px solid rgba(16,35,29,.12);border-radius:9px;box-shadow:0 35px 70px -30px rgba(16,35,29,.45);padding:26px;transform:rotate(4deg);z-index:2}
  .back{position:absolute;right:72px;top:104px;width:355px;height:455px;background:#ddd4c2;border-radius:9px;transform:rotate(10deg)}
  .top{display:flex;justify-content:space-between;font-size:8px;font-weight:700;letter-spacing:.15em;color:#637169;border-bottom:1px solid rgba(16,35,29,.12);padding-bottom:13px}
  .balance{margin-top:20px;font-family:'Iowan Old Style',Georgia,serif;font-size:36px;font-weight:600}
  .small{font-size:8px;letter-spacing:.1em;color:#637169;text-transform:uppercase;margin-bottom:4px}
  .row{display:flex;align-items:center;gap:10px;margin-top:15px;height:26px}
  .label{width:98px;height:6px;border-radius:3px;background:#ddd4c2;flex-shrink:0}
  .value{height:6px;border-radius:3px;background:#ddd4c2}
  .redact{margin-left:auto;background:#0b0b0b;color:#fff;font-size:7px;font-weight:750;letter-spacing:.15em;border-radius:3px;height:25px;display:grid;place-items:center;padding:0 10px}
  .line{margin-top:26px;border-top:1px solid rgba(16,35,29,.12);padding-top:16px}
  .trow{display:flex;justify-content:space-between;align-items:center;margin-bottom:13px}
  .trow span{display:block;height:6px;width:120px;border-radius:3px;background:#ddd4c2}
  .trow span:last-child{width:48px}
  .badge{position:absolute;right:26px;bottom:42px;background:#10231d;color:#d4ef6b;font-size:17px;font-weight:650;border-radius:14px;padding:16px 20px;z-index:4;box-shadow:0 20px 40px -20px rgba(0,0,0,.5);transform:rotate(-2deg)}
  .badge small{display:block;color:rgba(244,239,228,.62);font-size:12px;font-weight:500;margin-top:3px}
</style></head><body>
  <div class="glow"></div>
  <div class="wrap">
    <div>
      <div class="brand"><div class="mark"><svg width="31" height="31" viewBox="0 0 32 32"><path d="M9 7.5h10.2l4.3 4.4V24.5H9z" fill="#f5f0e5"/><path d="M19.2 7.5v4.4h4.3" fill="#d9e0d8"/><rect x="11.8" y="15" width="9.5" height="3.2" rx=".8" fill="#ff6b3d"/><rect x="11.8" y="20.2" width="6.4" height="1.6" rx=".8" fill="#10231d" opacity=".55"/></svg></div>RedactDock</div>
      <p class="eyebrow">PRIVATE BY ARCHITECTURE</p>
      <h1>Redact the PDF.<br><em>Not your privacy.</em></h1>
      <p>Black out bank statements, IDs, and contracts in your browser. Your file never leaves this device.</p>
    </div>
    <div style="position:relative;height:480px">
      <div class="back"></div>
      <div class="sheet">
        <div class="top"><span>MONTHLY STATEMENT</span><span>NOV 2026</span></div>
        <div class="balance"><div class="small">Ending balance</div>$14,280.19</div>
        <div class="row"><span class="label"></span><span class="value" style="width:100px"></span><span class="redact">REDACTED</span></div>
        <div class="row"><span class="label" style="width:80px"></span><span class="value" style="width:130px"></span><span class="redact">REDACTED</span></div>
        <div class="row"><span class="label" style="width:90px"></span><span class="value" style="width:90px"></span><span class="redact">REDACTED</span></div>
        <div class="line">
          ${Array.from({ length: 9 }).map(() => '<div class="trow"><span></span><span></span></div>').join('')}
        </div>
      </div>
    </div>
  </div>
  <div class="badge">0 bytes uploaded<small>Your file stays in this tab.</small></div>
</body></html>`;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'load' });
await page.screenshot({ path: join(root, 'public', 'og-image.png'), type: 'png' });
await browser.close();
console.log('Generated public/og-image.png');
