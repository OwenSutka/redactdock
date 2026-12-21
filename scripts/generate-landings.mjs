import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://redactdock.104-248-122-142.sslip.io';
const logo = `<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#10231d"/><path d="M9 7.5h10.2l4.3 4.4V24.5H9z" fill="#f5f0e5"/><path d="M19.2 7.5v4.4h4.3" fill="#d9e0d8"/><rect x="11.8" y="15" width="9.5" height="3.2" rx=".8" fill="#ff6b3d"/><rect x="11.8" y="20.2" width="6.4" height="1.6" rx=".8" fill="#10231d" opacity=".55"/></svg>`;

const header = `<header class="g-header"><div class="g-header-in">
  <a class="g-logo" href="/">${logo}<span>RedactDock</span></a>
  <nav class="g-nav" aria-label="Primary"><a href="/">Home</a><a href="/app">Redactor</a><a href="/pricing">Pricing</a><a href="/guides/">Guides</a></nav>
  <a class="g-cta" href="/app">Redact a PDF — free</a>
</div></header>`;

const footer = `<footer class="g-footer"><div class="g-footer-in">
  <span>© ${new Date().getFullYear()} RedactDock. No trackers. No document uploads.</span>
  <span><a href="/app">Redactor</a><a href="/pricing">Pricing</a><a href="/guides/">Guides</a><a href="/redaction-checker">Reality checker</a><a href="/pdf-metadata-remover">Metadata remover</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="https://listicle.fulinlabs.com/tools/redactdock">Listed on Listicle</a></span>
</div></footer>`;

function screenshot() {
  return `<figure class="g-landing-shot"><img src="/redactor-screenshot.png" width="1440" height="1000" alt="The RedactDock editor showing a sample bank statement with a black redaction box over the account number."></figure>`;
}

function pills(items) {
  return `<ul class="g-pill-row">${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
}

function faq(items) {
  return `<section class="g-landing-section g-landing-faq" id="faq"><p class="g-kicker">COMMON QUESTIONS</p><h2>Quick answers</h2>${items
    .map((item) => `<details><summary>${item.q}</summary><p>${item.a}</p></details>`)
    .join('')}</section>`;
}

function cta(title, text, label = 'Redact a PDF — free') {
  return `<div class="g-landing-cta"><div><h2>${title}</h2><p>${text}</p></div><a class="g-btn" href="/app">${label} →</a></div>`;
}

function page({ path, title, description, body }) {
  const canonical = `${BASE}${path}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${canonical}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/guides/guide.css">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${BASE}/og-image.png">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
${header}
<main class="g-landing-main">
${body}
</main>
${footer}
</body>
</html>`;
}

const bankStatement = page({
  path: '/redact-bank-statement.html',
  title: 'Redact a Bank Statement Online — Free & No Upload | RedactDock',
  description:
    'Black out account numbers, card digits, and private transactions in a bank statement PDF right in your browser. No upload, no account, free up to 2 pages.',
  body: `
<section class="g-landing-hero">
  <div>
    <p class="g-kicker">PRIVATE BANK STATEMENT REDACTION</p>
    <h1>Redact a bank statement. <em>Keep the file on your device.</em></h1>
    <p class="g-landing-lede">Black out account numbers, routing numbers, card digits, and private transactions in minutes. RedactDock runs entirely in your browser — no upload, no installer, no watermark.</p>
    <div class="g-landing-actions"><a class="g-btn" href="/app">Redact a bank statement — free →</a><a class="g-landing-link" href="/guides/how-to-redact-a-bank-statement.html">See what to redact</a></div>
    ${pills(['0 bytes uploaded', 'No account needed', 'Free up to 2 pages', '$19 once for unlimited'])}
  </div>
  ${screenshot()}
</section>
<section class="g-landing-section">
  <p class="g-kicker">WHAT TO COVER</p>
  <h2>Show the balance. Hide everything else.</h2>
  <p>A landlord, lender, or accountant usually only needs your name, the bank, the statement period, and the balance or deposits they asked to verify. Use RedactDock to black out the rest before you send the PDF.</p>
  <div class="g-landing-cols">
    <div class="g-landing-card"><p class="g-kicker">IDENTIFIERS</p><h3>Account numbers</h3><p>Cover account and routing numbers wherever they appear — header, margins, and continuation pages.</p></div>
    <div class="g-landing-card"><p class="g-kicker">PERSONAL DETAILS</p><h3>SSN, DOB, address</h3><p>Hide your Social Security number, date of birth, home address, phone, and email when the recipient doesn’t need them.</p></div>
    <div class="g-landing-card"><p class="g-kicker">TRANSACTIONS</p><h3>Private purchases</h3><p>Black out medical providers, legal payments, gifts, and transfers that reveal unrelated parts of your life.</p></div>
  </div>
</section>
<section class="g-landing-section">
  <p class="g-kicker">THREE STEPS</p>
  <h2>How to redact a bank statement</h2>
  <div class="g-landing-cols">
    <div class="g-landing-card"><p class="g-kicker">01</p><h3>Open the PDF</h3><p>Download your statement from online banking and open it in <a href="/app">RedactDock</a>. The file stays in your browser tab.</p></div>
    <div class="g-landing-card"><p class="g-kicker">02</p><h3>Draw black boxes</h3><p>Drag over anything sensitive. Pro adds automatic detection for common identifiers and a “redact every match” field for names and terms.</p></div>
    <div class="g-landing-card"><p class="g-kicker">03</p><h3>Export flattened</h3><p>The exported PDF is rebuilt from page images with your boxes burned in. Original text, hidden layers, and metadata are left behind.</p></div>
  </div>
</section>
<section class="g-landing-section">
  <p class="g-kicker">FREE VS PRO</p>
  <h2>Start free. Pay once only if you need more.</h2>
  <div class="g-landing-two">
    <div class="g-landing-card"><p class="g-kicker">FREE · $0</p><h3>Up to 2 pages</h3><p>Unlimited manual redaction boxes, flattened export, no account, no watermark.</p></div>
    <div class="g-landing-card"><p class="g-kicker">PRO · $19 ONCE</p><h3>Unlimited pages</h3><p>Automatic sensitive-data detection, redact-all-matches across the whole document, and a lifetime license key. No subscription.</p></div>
  </div>
  <p class="g-disclaimer">No affiliate relationship with any bank. RedactDock works with PDF statements from any bank; scanned statements can be redacted by hand. Review every exported page before sharing. See the full <a href="/guides/how-to-redact-a-bank-statement.html">bank statement redaction guide</a>.</p>
</section>
${faq([
  { q: 'Is redacting a bank statement free?', a: 'Yes. The free tier lets you manually redact and export PDFs up to two pages with no watermark or account. Pro is a one-time $19 purchase for unlimited pages and automatic detection.' },
  { q: 'Is my bank statement uploaded?', a: 'No. The PDF is opened, rendered, redacted, and exported inside your browser tab. The server never receives the document.' },
  { q: 'Can I redact a scanned bank statement?', a: 'Yes, by drawing boxes manually. Automatic detection and text search need a text layer, which scanned pages do not have.' },
  { q: 'Does the black box really remove the text underneath?', a: 'In the exported file, yes. RedactDock rebuilds each page as an image with the rectangle burned in, so the original characters are not present under the box. The trade-off is that the exported PDF is no longer searchable.' },
])}
${cta('Ready to send a safer statement?', 'Open RedactDock, choose your PDF, and redact it without uploading a byte.')}
<section class="g-more"><h2>Related guides</h2><div class="g-more-grid">
<a class="g-more-card" href="/guides/how-to-redact-a-bank-statement.html"><strong>How to redact a bank statement without uploading it</strong><span>Full checklist and step-by-step guide</span></a>
<a class="g-more-card" href="/guides/redact-bank-statement-for-rental-application.html"><strong>Redact a bank statement for a rental application</strong><span>What landlords need and what you can hide</span></a>
<a class="g-more-card" href="/guides/redact-pdf-without-adobe.html"><strong>How to redact a PDF without Adobe Acrobat</strong><span>Tools compared and the browser-only method</span></a>
<a class="g-more-card" href="/guides/"><strong>All redaction guides</strong><span>Bank statements, privacy, free tools, and more</span></a>
</div></section>`,
});

const withoutUpload = page({
  path: '/redact-pdf-without-uploading.html',
  title: 'Redact a PDF Without Uploading It — Private & Free | RedactDock',
  description:
    'Redact PDFs locally in your browser without uploading them to a converter. Verify it in DevTools. Free up to 2 pages; Pro is $19 once.',
  body: `
<section class="g-landing-hero">
  <div>
    <p class="g-kicker">BROWSER-LOCAL PDF REDACTION</p>
    <h1>Redact a PDF without uploading it. <em>Then verify it.</em></h1>
    <p class="g-landing-lede">Most free PDF tools send your document to a server. RedactDock opens, redacts, and exports it entirely inside your browser. Watch the Network tab — your PDF never appears in a request.</p>
    <div class="g-landing-actions"><a class="g-btn" href="/app">Redact a PDF — free →</a><a class="g-landing-link" href="/guides/redact-pdf-without-uploading.html">How to verify privacy</a></div>
    ${pills(['0 bytes uploaded', 'No account for free', 'No third-party trackers', 'Open-source code'])}
  </div>
  ${screenshot()}
</section>
<section class="g-landing-section">
  <p class="g-kicker">WHY IT MATTERS</p>
  <h2>The safest upload is the one that never happens.</h2>
  <p>When an online redactor asks you to upload a PDF, the file is transmitted to a server and processed there. That may be fine for a public brochure. It is a needless risk for a bank statement, a contract, a tax form, or an ID. RedactDock is built so there is no document to store, leak, or retain on our side.</p>
  <div class="g-landing-cols">
    <div class="g-landing-card"><p class="g-kicker">NO UPLOAD ROUTE</p><h3>No document endpoint</h3><p>Our server handles orders and license keys only. There is no API route that accepts a PDF, page image, or extracted text.</p></div>
    <div class="g-landing-card"><p class="g-kicker">LOCKED DOWN</p><h3>Strict browser policy</h3><p>A Content-Security-Policy limits network connections to this site, so the page cannot quietly send document data elsewhere.</p></div>
    <div class="g-landing-card"><p class="g-kicker">REAL REMOVAL</p><h3>Flattened export</h3><p>Pages are rebuilt from images with the boxes burned in. The original PDF objects, text layer, and metadata are not copied into the export.</p></div>
  </div>
</section>
<section class="g-landing-section">
  <p class="g-kicker">CHECK IT YOURSELF</p>
  <h2>Verify in 30 seconds</h2>
  <ol class="g-steps">
    <li>Open <a href="/app">RedactDock</a>, then open DevTools and select the <strong>Network</strong> tab.</li>
    <li>Choose a PDF and draw a redaction box. No request carries the file.</li>
    <li>Click <strong>Export redacted PDF</strong>. The download completes without a matching upload request.</li>
    <li>Want to be certain? Disconnect from the internet after the page loads and repeat — local processing keeps working.</li>
  </ol>
  <p>What still reaches our server? Standard request logs (IP, user agent, path, time) and, if you buy Pro, order and license metadata. No PDFs, extracted text, or tracking profiles. Read the <a href="/privacy">privacy policy</a> or inspect the <a href="https://github.com/OwenSutka/redactdock">source code</a>.</p>
</section>
${faq([
  { q: 'Is browser-based redaction really private?', a: 'With RedactDock, the PDF is processed in your tab and no upload request is made. You do not have to take our word for it: open DevTools, watch the Network tab, read the source, or disconnect the internet after the page loads.' },
  { q: 'Do I need to create an account?', a: 'No account is needed for the free tier. If you buy Pro, your license key is stored in this browser and can be copied to another browser. We do not collect your email.' },
  { q: 'Can I use it offline?', a: 'Yes. After one online visit, a service worker caches the app shell and PDF engine in your browser. Disconnect and keep opening, redacting, and exporting — no network connection is needed for document processing, and no PDF data is transmitted.' },
  { q: 'What files are supported?', a: 'Standard PDFs up to 150 MB. Password-protected PDFs must be unlocked first. Scanned pages can be redacted with manual boxes; automatic detection needs the PDF text layer.' },
])}
${cta('Redact without uploading.', 'Free up to 2 pages. No account, no watermark. Pro is $19 once for unlimited pages and automatic detection.')}
<section class="g-more"><h2>Related guides</h2><div class="g-more-grid">
<a class="g-more-card" href="/guides/redact-pdf-without-uploading.html"><strong>How to redact a PDF without uploading it</strong><span>The full privacy verification guide</span></a>
<a class="g-more-card" href="/guides/how-to-redact-a-bank-statement.html"><strong>How to redact a bank statement</strong><span>What to hide and what to show</span></a>
<a class="g-more-card" href="/guides/redact-pdf-without-adobe.html"><strong>Redact a PDF without Adobe Acrobat</strong><span>Practical alternatives that actually remove text</span></a>
<a class="g-more-card" href="/guides/"><strong>All redaction guides</strong><span>Privacy, bank statements, and free tools</span></a>
</div></section>`,
});

const freeRedactor = page({
  path: '/free-pdf-redactor.html',
  title: 'Free PDF Redactor — No Upload, No Watermark, No Account | RedactDock',
  description:
    'Redact PDFs free in your browser. No upload, no watermark, no account. Free up to 2 pages; optional $19 one-time Pro for unlimited pages and auto-detection.',
  body: `
<section class="g-landing-hero">
  <div>
    <p class="g-kicker">FREE · NO WATERMARK · NO UPLOAD</p>
    <h1>A free PDF redactor that <em>never uploads your file.</em></h1>
    <p class="g-landing-lede">Draw black boxes over anything sensitive and export a flattened PDF — free for documents up to two pages. No signup, no watermark, no software install. Pro is there if you need unlimited pages.</p>
    <div class="g-landing-actions"><a class="g-btn" href="/app">Redact a PDF — free →</a><a class="g-landing-link" href="/pricing">See Pro pricing</a></div>
    ${pills(['Free up to 2 pages', 'No watermark', 'No account', 'No upload'])}
  </div>
  ${screenshot()}
</section>
<section class="g-landing-section">
  <p class="g-kicker">WHAT “FREE” INCLUDES</p>
  <h2>Everything you need for a quick redaction.</h2>
  <div class="g-landing-cols">
    <div class="g-landing-card"><p class="g-kicker">UNLIMITED BOXES</p><h3>Manual redaction</h3><p>Draw as many black boxes as you need on documents up to two pages. Zoom in for precision and undo or redo as you go.</p></div>
    <div class="g-landing-card"><p class="g-kicker">REAL OUTPUT</p><h3>Flattened export</h3><p>The free export rebuilds each page with your boxes burned in. No watermark, no hidden text under the black rectangles.</p></div>
    <div class="g-landing-card"><p class="g-kicker">PRIVATE BY DEFAULT</p><h3>Local-only processing</h3><p>No account, no upload, no PDF stored anywhere. The file stays in your browser tab from start to finish.</p></div>
  </div>
</section>
<section class="g-landing-section">
  <p class="g-kicker">WHY THERE IS A PRO TIER</p>
  <h2>Free for a quick job. Pro for the long document.</h2>
  <p>Most people redacting a one- or two-page form never need to pay. If you have a four-page bank statement, a long contract, or a stack of documents, Pro removes the page limit and adds automatic detection. It is a one-time <strong>$19</strong> purchase — not a subscription.</p>
  <div class="g-landing-two">
    <div class="g-landing-card"><p class="g-kicker">FREE · $0</p><h3>Manual redaction</h3><p>Documents up to 2 pages, unlimited boxes, flattened export, no watermark, no account.</p></div>
    <div class="g-landing-card"><p class="g-kicker">PRO · $19 ONCE</p><h3>Unlimited pages + auto-detect</h3><p>Unlimited pages, automatic detection of SSNs, account/routing numbers, cards, IBANs, emails, phone numbers, and dates of birth, plus redact-all-matches for any term. Lifetime license key.</p></div>
  </div>
</section>
${faq([
  { q: 'Is the free PDF redactor really free?', a: 'Yes. You can open, manually redact, and export any PDF up to two pages without paying, creating an account, or adding a watermark. You can try the sample bank statement on the redactor page before choosing a PDF.' },
  { q: 'What is the catch?', a: 'There is no catch on the free tier. Pro exists for people who need to redact documents longer than two pages or want automatic detection. It is a one-time $19 purchase, not a subscription.' },
  { q: 'Will redacted areas stay hidden?', a: 'Yes, in the exported PDF. Each page is re-rendered as a new image and the black boxes are drawn into the pixels, so the text underneath is not present in the export. Keep the original PDF if you need a searchable copy.' },
  { q: 'Does it work on Mac, Windows, Chromebook, and Linux?', a: 'Yes. It runs in a current Chrome, Edge, Firefox, or Safari browser. There is nothing to install and no operating-system requirement beyond a modern browser.' },
])}
${cta('Try the free PDF redactor.', 'No upload, no account, no watermark. Upgrade once for unlimited pages if you need it.')}
<section class="g-more"><h2>Related guides</h2><div class="g-more-grid">
<a class="g-more-card" href="/guides/redact-pdf-without-adobe.html"><strong>Redact a PDF without Adobe Acrobat</strong><span>What works and what only looks like redaction</span></a>
<a class="g-more-card" href="/guides/how-to-redact-a-bank-statement.html"><strong>How to redact a bank statement</strong><span>A practical checklist for statements</span></a>
<a class="g-more-card" href="/redact-pdf-without-uploading.html"><strong>Redact a PDF without uploading it</strong><span>Verify that your file stayed local</span></a>
<a class="g-more-card" href="/guides/"><strong>All redaction guides</strong><span>Bank statements, privacy, free tools, and more</span></a>
</div></section>`,
});

const checkerLanding = page({
  path: '/pdf-redaction-checker.html',
  title: 'PDF Redaction Checker — Check If a PDF Is Really Redacted | RedactDock',
  description:
    'Free local checker: see whether a PDF still contains selectable text, page by page. No upload, no account. Learn why a black box can leave the original words in the file.',
  body: `
<section class="g-landing-hero">
  <div>
    <p class="g-kicker">FREE PDF REDACTION CHECKER</p>
    <h1>Check if a PDF is <em>really redacted.</em></h1>
    <p class="g-landing-lede">A black box can hide text on screen while leaving the words in the file. Run this free checker to see whether selectable text remains — page by page — without uploading your PDF.</p>
    <div class="g-landing-actions"><a class="g-btn" href="/redaction-checker">Open the free checker →</a><a class="g-landing-link" href="/guides/redact-pdf-without-uploading.html">Why verification matters</a></div>
    ${pills(['Runs in your browser', 'Shows text count and pages', 'No upload or account', 'Never displays your text'])}
  </div>
  <figure class="g-landing-shot"><img src="/redaction-checker-screenshot.png" width="1280" height="900" alt="The RedactDock redaction reality checker page, where a PDF can be checked locally for selectable text."></figure>
</section>
<section class="g-landing-section">
  <p class="g-kicker">WHAT IT TELLS YOU</p>
  <h2>See what is still inside the PDF.</h2>
  <div class="g-landing-cols">
    <div class="g-landing-card"><p class="g-kicker">TEXT LAYER</p><h3>Counts the characters</h3><p>The checker reads the PDF’s text layer locally and reports how many non-whitespace characters it finds.</p></div>
    <div class="g-landing-card"><p class="g-kicker">PAGE BY PAGE</p><h3>Names the pages</h3><p>It lists exactly which pages still contain selectable text, so you know where to look.</p></div>
    <div class="g-landing-card"><p class="g-kicker">NO UPLOAD</p><h3>Stays in your browser</h3><p>PDF.js parses the file in the tab. The checker shows counts and page numbers only — never the extracted text.</p></div>
  </div>
</section>
<section class="g-landing-section">
  <p class="g-kicker">WHY IT HAPPENS</p>
  <h2>A black rectangle is not always a redaction.</h2>
  <p>Many editors draw a rectangle as an annotation on top of the page. The original characters can stay underneath: select-all can copy them, search can find them, and deleting the shape can bring them back. That is why a PDF can look redacted and still fail this check.</p>
  <div class="g-landing-two">
    <div class="g-landing-card"><p class="g-kicker">LOOKS HIDDEN</p><h3>A shape on top</h3><p>The text layer is still there. The checker reports selectable text and its pages.</p></div>
    <div class="g-landing-card"><p class="g-kicker">ACTUALLY REMOVED</p><h3>Flattened export</h3><p>RedactDock re-renders each page with boxes burned into the image and builds a new PDF. The original text and metadata are not copied over.</p></div>
  </div>
</section>
<section class="g-landing-section">
  <p class="g-kicker">HOW TO USE IT</p>
  <h2>Check a PDF in seconds</h2>
  <ol class="g-steps">
    <li><strong>Open the <a href="/redaction-checker">redaction checker</a>.</strong> No account is needed.</li>
    <li><strong>Choose the PDF</strong> or try the included fake-redaction sample. It looks redacted but still contains the account number.</li>
    <li><strong>Read the result.</strong> &ldquo;Selectable text found&rdquo; means the text layer is present. &ldquo;No extractable text found&rdquo; means the file has no text layer — the usual result after flattening or scanning.</li>
    <li><strong>If text remains,</strong> <a href="/app">redact the PDF in RedactDock</a>, export the flattened copy, and run the checker on that export.</li>
  </ol>
</section>
${faq([
  { q: 'Is the PDF uploaded to check it?', a: 'No. The file is read with PDF.js inside your browser tab. The checker sends no document data to a server and only shows a text count and page numbers.' },
  { q: 'Does “no extractable text” mean the PDF is safe?', a: 'No. It means there is no selectable text layer; the file may be scanned or flattened. You still need to inspect every page to confirm the right details are hidden and the right ones remain visible.' },
  { q: 'Does the checker inspect metadata or images?', a: 'It counts text only. It does not check PDF metadata, hidden attachments, or text inside images (OCR). RedactDock’s flattened export avoids copying original metadata, and every page should still be reviewed before sharing.' },
  { q: 'Can I check a scanned PDF?', a: 'Yes, but a scan normally has no text layer, so the checker cannot tell whether visible details were covered. It will report no extractable text even if the scan shows sensitive information. Review the images yourself.' },
])}
${cta('Find out whether the text is really gone.', 'Free, local, no account. Try the included sample if you do not have a PDF handy.')}
<section class="g-more"><h2>Related</h2><div class="g-more-grid">
<a class="g-more-card" href="/guides/redact-pdf-without-uploading.html"><strong>How to redact a PDF without uploading it</strong><span>Verify that the text is gone</span></a>
<a class="g-more-card" href="/redact-bank-statement.html"><strong>Redact a bank statement privately</strong><span>What to hide and what to keep</span></a>
<a class="g-more-card" href="/free-pdf-redactor.html"><strong>Free PDF redactor</strong><span>No upload, no watermark, no account</span></a>
<a class="g-more-card" href="/guides/"><strong>All redaction guides</strong><span>Bank statements, documents, phones, and more</span></a>
</div></section>`,
});

const metadataLanding = page({
  path: '/remove-pdf-metadata.html',
  title: 'Remove PDF Metadata — Free, Local, No Upload | RedactDock',
  description:
    'Remove author, title, producer, dates, and XMP metadata from a PDF in your browser. Free, no upload, no account. Keeps page content and works offline after one visit.',
  body: `
<section class="g-landing-hero">
  <div>
    <p class="g-kicker">FREE PDF METADATA REMOVER</p>
    <h1>Remove PDF metadata. <em>Keep the file on your device.</em></h1>
    <p class="g-landing-lede">Author names, company titles, software details, and creation dates can hide inside a PDF without showing on the page. Inspect and clear them in your browser — no upload, no account.</p>
    <div class="g-landing-actions"><a class="g-btn" href="/pdf-metadata-remover">Open the metadata remover →</a><a class="g-landing-link" href="#what-it-removes">What it removes</a></div>
    ${pills(['Clears the Info dictionary', 'Removes the XMP stream', 'No upload', 'Free, no account'])}
  </div>
  <figure class="g-landing-shot"><img src="/pdf-metadata-remover-screenshot.png" width="1280" height="900" alt="The RedactDock PDF metadata remover page, where a PDF can be inspected and cleaned locally."></figure>
</section>
<section class="g-landing-section">
  <p class="g-kicker">WHAT METADATA CAN REVEAL</p>
  <h2>What the page does not show.</h2>
  <p>A PDF has document properties beyond the visible page. They travel with the file when you email it, upload it to a portal, or post it online.</p>
  <div class="g-landing-cols">
    <div class="g-landing-card"><p class="g-kicker">PEOPLE &amp; PLACES</p><h3>Author and title</h3><p>Files made in Word or a PDF editor often keep the author name, company, title, and subject in the document properties.</p></div>
    <div class="g-landing-card"><p class="g-kicker">SOFTWARE &amp; HISTORY</p><h3>Creator, producer, dates</h3><p>Creator and producer identify the app that made the file. Created and modified dates can show when it was first written.</p></div>
    <div class="g-landing-card"><p class="g-kicker">XMP</p><h3>An extra metadata stream</h3><p>XMP is an XML format that can carry author, title, edit history, and other details. Cleaning the standard fields alone may not remove it.</p></div>
  </div>
</section>
<section class="g-landing-section">
  <p class="g-kicker">HOW IT WORKS</p>
  <h2>Remove PDF metadata in four steps</h2>
  <ol class="g-steps">
    <li><strong>Open the <a href="/pdf-metadata-remover">PDF metadata remover</a>.</strong> No account or install is needed.</li>
    <li><strong>Choose a PDF</strong> or try the synthetic sample. The file is read inside your browser tab.</li>
    <li><strong>Review the metadata found.</strong> Title, Author, Subject, Keywords, Creator, Producer, dates, and XMP presence are listed.</li>
    <li><strong>Download a copy with metadata removed.</strong> The Info dictionary and XMP stream are cleared. Open the clean copy and check its properties before sharing it.</li>
  </ol>
</section>
<section class="g-landing-section" id="what-it-removes">
  <p class="g-kicker">SCOPE</p>
  <h2>What it removes — and what it does not</h2>
  <div class="g-landing-two">
    <div class="g-landing-card"><p class="g-kicker">REMOVED</p><h3>Document properties</h3><p>Title, Author, Subject, Keywords, Creator, Producer, Created, Modified, other Info dictionary entries, and the XMP metadata stream.</p></div>
    <div class="g-landing-card"><p class="g-kicker">NOT REMOVED</p><h3>Page content</h3><p>Text, images, signatures, comments, attachments, and form fields stay. This is a metadata tool, not a redactor. Use <a href="/app">RedactDock</a> to hide visible details.</p></div>
  </div>
</section>
${faq([
  { q: 'Is the PDF uploaded to remove its metadata?', a: 'No. Inspecting the properties and creating the cleaned copy both happen in your browser. There is no upload request.' },
  { q: 'Does removing metadata make a PDF safe to share?', a: 'No. The page can still show names, account numbers, or signatures. Metadata removal only clears document properties. Use a real redaction and review every page before sharing.' },
  { q: 'What about comments, attachments, or hidden text?', a: 'They are not removed by this tool. RedactDock’s flattened export rebuilds each page as a new image, so the original text layer, comments, and attachments are not carried into the new PDF.' },
  { q: 'What is XMP metadata?', a: 'XMP is an XML metadata format that can hold author, copyright, title, edit history, and other information. This tool deletes the document’s XMP metadata stream as well as its common Info dictionary fields.' },
])}
${cta('Clean the document properties.', 'Free, local, no account. Then use the redaction checker to see if any selectable text remains.', 'Open the metadata remover')}
<section class="g-more"><h2>Related free tools</h2><div class="g-more-grid">
<a class="g-more-card" href="/pdf-redaction-checker.html"><strong>PDF redaction checker</strong><span>See whether a PDF still contains selectable text</span></a>
<a class="g-more-card" href="/redact-pdf-without-uploading.html"><strong>Redact a PDF without uploading it</strong><span>Remove visible details, not just properties</span></a>
<a class="g-more-card" href="/guides/redact-pdf-without-uploading.html"><strong>How to verify a redaction</strong><span>Check the text layer and review the pages</span></a>
<a class="g-more-card" href="/guides/"><strong>All redaction guides</strong><span>Bank statements, documents, phones, and more</span></a>
</div></section>`,
});

await writeFile(join(root, 'public', 'redact-bank-statement.html'), bankStatement);
await writeFile(join(root, 'public', 'redact-pdf-without-uploading.html'), withoutUpload);
await writeFile(join(root, 'public', 'free-pdf-redactor.html'), freeRedactor);
await writeFile(join(root, 'public', 'pdf-redaction-checker.html'), checkerLanding);
await writeFile(join(root, 'public', 'remove-pdf-metadata.html'), metadataLanding);
console.log('Generated 5 use-case landing pages.');
