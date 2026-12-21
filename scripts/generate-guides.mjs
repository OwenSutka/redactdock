import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://redactdock.104-248-122-142.sslip.io';
const UPDATED = 'December 21, 2026';

const logo = `<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#10231d"/><path d="M9 7.5h10.2l4.3 4.4V24.5H9z" fill="#f5f0e5"/><path d="M19.2 7.5v4.4h4.3" fill="#d9e0d8"/><rect x="11.8" y="15" width="9.5" height="3.2" rx=".8" fill="#ff6b3d"/><rect x="11.8" y="20.2" width="6.4" height="1.6" rx=".8" fill="#10231d" opacity=".55"/></svg>`;

const coreGuides = [
  {
    slug: 'how-to-redact-a-bank-statement',
    category: 'Bank statements',
    title: 'How to redact a bank statement without uploading it',
    description:
      'A practical checklist for hiding account numbers, card numbers, and personal details from a bank statement PDF, entirely in your browser.',
    h1: 'How to redact a bank statement without uploading it',
    lede:
      'A bank statement can expose more than your balance. Before you send one to a landlord, lender, or accountant, here is how to remove what they do not need without handing the original file to an online converter.',
    readTime: '6 min read',
    sections: [
      {
        h2: 'What to redact on a bank statement',
        paragraphs: ['Go through the statement before you draw a single box. The most common things people regret leaving visible are:'],
        bullets: [
          '**Account and routing numbers.** These are the first things to cover. They can be used to set up transfers or contact your bank.',
          '**Debit and credit card numbers.** Even a masked card reveals the last four digits. If a full number, expiry date, or security code appears, black it out.',
          '**Social Security number and date of birth.** They show up on some statements and identity-verification notices.',
          '**Home address, phone number, and email.** Hide anything the recipient does not already need to verify you.',
          '**Signatures, barcodes, and QR codes.** Codes can contain account data in a scannable format.',
          '**Transactions you would rather not disclose.** Medical providers, legal payments, gifts, and transfers to other accounts are nobody else’s business.',
        ],
        callout:
          '**Aim for “enough,” not “everything.”** A landlord or lender typically needs to see your name, the bank, the statement period, and the balances or deposits that prove what they asked for. Keep those visible.',
      },
      {
        h2: 'Why a black rectangle is not always a redaction',
        paragraphs: [
          'Adding a black shape or using a highlighter in many PDF editors only places an annotation on top of the page. The original characters often remain underneath: select-all can copy them, search can find them, and deleting the shape brings them back. A screenshot pasted into a document avoids that, but it is easy to miss what is in the margins.',
          'Real redaction removes the underlying information. When RedactDock exports a PDF, it re-renders every page as a new image, burns your black boxes into those pixels, and builds a fresh PDF from the images. The original text layer, comments, attachments, and metadata are not copied across.',
        ],
      },
      {
        h2: 'Redact a bank statement in your browser',
        steps: [
          '**Download the statement as a PDF** from your bank’s website or app. A PDF gives you a full page; a screenshot often cuts off context and is harder to review.',
          '**Open [RedactDock](/app)** in a modern browser. The PDF is read inside the tab. There is no upload step and no account is needed for the free tier.',
          '**Draw boxes over anything sensitive.** Drag across an account number, a transaction description, or a signature. You can zoom in for precision. Pro adds automatic detection for common identifiers and “Redact all” for any name, address, or term across every page.',
          '**Review every page.** The page dots underneath the document show which pages have marks. Check the top and bottom of each page for name, address, and barcodes — not just the middle.',
          '**Export the redacted PDF.** Free exports cover documents up to two pages. Pro exports every page. Open the downloaded file once before you send it and confirm the boxes are where you expect them.',
        ],
      },
      {
        h2: 'What about scanned or screenshot statements?',
        paragraphs: [
          'If a PDF is just an image of a page, manual boxes still work because RedactDock redacts what you see. Automatic detection and text search need a text layer, so they may find nothing on a scan. A scan can also be blurrier; zoom in and read the area around each box to make sure no digits peek out.',
        ],
      },
      {
        h2: 'Before you hit send',
        bullets: [
          'Ask whether the recipient will accept a redacted statement, a bank letter, or a verification portal instead of a full statement.',
          'Do not edit any amounts or dates. Hide information; never change the numbers.',
          'Keep the original PDF in a safe place. The exported copy is a flattened image and is no longer searchable.',
          'If you are sharing a joint account, remember that transactions may reveal another person’s details too.',
        ],
      },
    ],
  },
  {
    slug: 'redact-bank-statement-for-rental-application',
    category: 'Rentals',
    title: 'What to redact before sending a bank statement for a rental application',
    description:
      'Landlords want proof of funds, not your whole financial life. Here is what to show, what to hide, and how to send a safer PDF.',
    h1: 'What to redact before sending a bank statement for a rental application',
    lede:
      'A rental application can ask for a lot: ID, pay stubs, and a recent bank statement. You can usually prove you have the funds without revealing every account number and transaction.',
    readTime: '5 min read',
    sections: [
      {
        h2: 'What a landlord is usually looking for',
        paragraphs: ['Most landlords or property managers are checking a short list. Knowing it helps you decide what can stay visible.'],
        bullets: [
          '**That the statement is yours.** Your name and the bank’s name matter.',
          '**That it is recent.** The statement period or closing date should be clear.',
          '**That you have enough funds.** The ending balance and, sometimes, recurring payroll deposits do the work.',
          '**That the document is authentic.** Consistent formatting and an unaltered total matter more than seeing your grocery receipts.',
        ],
      },
      {
        h2: 'What you can usually hide',
        bullets: [
          '**Account and routing numbers.** A landlord does not need these to verify a balance at a showing or lease signing.',
          '**Full address, phone, and email** if those already appear on your application or ID.',
          '**Card numbers and expiry dates** on credit-card statements.',
          '**Individual purchases and transfers** that reveal unrelated medical, legal, or family matters.',
          '**Signatures, barcodes, and QR codes** that could carry account details.',
        ],
      },
      {
        h2: 'What to keep visible',
        bullets: [
          'Your name and the bank name.',
          'The statement period and closing date.',
          'The ending balance and any recurring deposits you are relying on to show income.',
          'The account type (checking or savings), if it is printed separately.',
        ],
      },
      {
        h2: 'Send a clean, verifiable copy',
        steps: [
          'Download the PDF statement from your bank, then open [RedactDock](/app) in your browser.',
          'Black out the identifiers and transactions listed above. Leave the balances and dates untouched.',
          'Review every page, including any joint-account or “important information” pages you might otherwise skip.',
          'Export the flattened PDF, download it, and attach that copy to your application.',
          'If the landlord needs stronger verification, ask whether your bank can provide a proof-of-funds letter or use a tenant-screening portal instead.',
        ],
        callout:
          '**Never change the numbers.** Redact by covering information, not by editing balances or dates. If a landlord insists on seeing every transaction, ask why, and consider offering a bank verification letter instead.',
      },
    ],
  },
  {
    slug: 'redact-pdf-without-adobe',
    category: 'Free tools',
    title: 'How to redact a PDF without Adobe Acrobat',
    description:
      'No Acrobat subscription? Compare the practical ways to make a permanent PDF redaction without uploading sensitive files.',
    h1: 'How to redact a PDF without Adobe Acrobat',
    lede:
      'Acrobat is one way to redact a PDF, but it is not the only one. Here is what actually removes the information underneath, and how to do it for free without sending your file to a server.',
    readTime: '5 min read',
    sections: [
      {
        h2: 'Your practical options',
        bullets: [
          '**Preview on a Mac.** You can draw a black box as an annotation, but the text underneath usually stays selectable. Treat that as a visual cover-up, not a redaction.',
          '**Most free online redactors.** They are convenient, but the file is uploaded to a server you do not control. Some add a watermark; many make the download fiddly to push you toward a plan.',
          '**Adobe Acrobat.** Acrobat’s Redact tool is capable, especially for complex or scanned documents. It is also an installed app or subscription that costs far more than a single PDF usually justifies.',
          '**A browser-local redactor.** RedactDock opens the PDF in your browser, lets you draw black boxes, and exports a new PDF with the pages flattened. You do not need to install anything, and the PDF never goes to us.',
        ],
      },
      {
        h2: 'The browser-only way',
        steps: [
          'Open [RedactDock](/app) and choose your PDF. Free covers documents up to two pages.',
          'Drag over any name, account number, signature, or paragraph you want gone.',
          'Run “Find sensitive data” if you have Pro, or type a name, address, or account number into the redact-all field to cover every exact match across all pages.',
          'Review each page. The page dots show where marks are placed.',
          'Click **Export redacted PDF**. The page is rendered again with your boxes burned in, and a fresh PDF downloads.',
        ],
      },
      {
        h2: 'Why the export is different from a black shape',
        paragraphs: [
          'An annotation is a layer of the PDF; the original words remain in the file. A flattened export throws away the original text objects and lays a fresh image of each page into a new document. Select-all in the exported file finds nothing, and metadata such as the original author or editing history is left behind.',
        ],
      },
      {
        h2: 'What this approach does not do',
        bullets: [
          'It does not run OCR on scanned pages. Manual boxes still work, but automatic detection and text search only see text that already exists in the PDF.',
          'It does not keep the output searchable. That is the trade-off for dependable visual removal.',
          'It does not decide what is legally required. You still need to review the exported pages and follow any rules that apply to your document.',
          'It is not intended for oversized files over 150 MB, and password-protected PDFs must be unlocked first.',
        ],
      },
    ],
  },
  {
    slug: 'redact-pdf-without-uploading',
    category: 'Privacy',
    title: 'How to redact a PDF without uploading it (and verify it stayed private)',
    description:
      'Why most online redaction tools see your files, how in-browser redaction avoids that, and a 30-second test you can run yourself.',
    h1: 'How to redact a PDF without uploading it — and verify it stayed private',
    lede:
      'If a PDF contains a bank statement, an ID, or a client contract, the safest upload is the one that never happens. Modern browsers can do the whole job locally. Here is how to check that yours does.',
    readTime: '7 min read',
    sections: [
      {
        h2: 'What “upload” really means',
        paragraphs: [
          'When you pick a file in a typical online tool, the page sends it over HTTPS to a server, waits for that server to process it, then offers a download. The transfer is encrypted in transit, but the file still sits on someone else’s machine at the end of it. Retention policies vary, and so do the security practices of the people running the service.',
          'For a public brochure that may be fine. For a document you would not email to a stranger, local processing removes that step entirely.',
        ],
      },
      {
        h2: 'How browser-local redaction works',
        paragraphs: [
          'A browser can render PDFs to a canvas and read their text layer without sending anything anywhere. RedactDock uses that capability to show each page, record your black rectangles, and build a new PDF in memory. Your document data stays in the tab.',
          'The only fixed server route is for orders and license keys. There is no upload endpoint in the app, and the Content-Security-Policy restricts connections to the same origin.',
        ],
      },
      {
        h2: 'Verify it yourself in 30 seconds',
        steps: [
          'Open [RedactDock](/app), then open your browser’s developer tools and select the **Network** tab.',
          'Choose a PDF and draw a redaction box. You will see no request carrying the file.',
          'Click **Export redacted PDF**. The download appears without a matching upload request.',
          'If you want to be certain, turn off Wi-Fi after the page has loaded and repeat. Rendering and export keep working.',
          'The source code is public on [GitHub](https://github.com/OwenSutka/redactdock) if you want to inspect what the page actually does.',
        ],
      },
      {
        h2: 'What still leaves your browser',
        bullets: [
          'Standard request logs: IP address, browser user agent, requested path, time, and response status for any web page you visit.',
          'If you buy Pro: an order ID, payment amount, status, timestamps, your license key, and the payment provider’s transaction identifier. No email collection, no document data.',
          'Nothing else. No advertising pixels, no third-party analytics, no external fonts.',
        ],
      },
      {
        h2: 'When uploading is unavoidable',
        paragraphs: [
          'Some tasks genuinely need a server, such as OCR on a poor scan, collaboration, or a legally mandated submission portal. In those cases, redact first when you can, upload only the copy that is needed, and check the recipient’s privacy terms. For a simple “black out a few values before I send this,” your browser is enough.',
        ],
      },
    ],
  },
];

function bankGuide(config) {
  const {
    slug,
    bank,
    legalName,
    kind,
    lede,
    intro,
    hide,
    keep,
    stepOne,
    note,
  } = config;
  return {
    slug,
    category: 'Bank statements',
    title: `How to redact a ${bank} statement`,
    description: `What to hide before sharing a ${bank} statement PDF, and how to redact it in your browser without uploading the document.`,
    h1: `How to redact a ${bank} statement`,
    lede,
    readTime: '4 min read',
    sections: [
      {
        h2: `What a ${bank} ${kind} can reveal`,
        paragraphs: [intro],
      },
      {
        h2: `What to redact on a ${bank} statement`,
        bullets: hide,
        callout: `**You usually do not need to hide everything.** A landlord, lender, or accountant generally wants to see the account holder name, bank name, statement period, and the balance or deposits that match what you told them.`,
      },
      {
        h2: `Redact a ${bank} statement in your browser`,
        steps: [
          stepOne,
          'Open [RedactDock](/app) and choose the PDF. Rendering and redaction happen inside the browser tab; the document is not uploaded.',
          `Drag boxes over the account numbers, personal details, and transactions you want removed. With Pro, use “Find sensitive data” or type a name or term into the redact-all field to cover every match on every page.`,
          'Check each page. Look at headers, footers, and any “important information” page as well as the transaction table.',
          'Click **Export redacted PDF**. The output is flattened — each page becomes an image with your black boxes burned in — so the original text and metadata are not carried across.',
        ],
      },
      {
        h2: 'What to leave visible',
        bullets: keep,
        note,
      },
      {
        h2: `A note on ${bank} statements and scanned copies`,
        paragraphs: [
          'A statement downloaded as a PDF from online banking usually has a text layer, which lets automatic detection and search work. A scan, printout, or screenshot is just an image: draw boxes by hand and zoom in to check the edges. In both cases, review the exported copy before you send it.',
        ],
      },
      {
        disclaimer: `RedactDock is an independent product and is not affiliated with or endorsed by ${legalName}. ${bank} is a trademark of its owner. The steps above are general guidance for any PDF statement and are not legal advice.`,
      },
    ],
  };
}

const bankGuides = [
  bankGuide({
    slug: 'redact-chase-bank-statement',
    bank: 'Chase',
    legalName: 'JPMorgan Chase Bank, N.A.',
    kind: 'checking or savings statement',
    lede:
      'A Chase statement PDF is easy to download and easy to over-share. Here is what to black out and how to create a flattened copy without uploading it to a converter.',
    intro:
      'A Chase checking or savings statement typically shows your name and address, the account and routing numbers, debit card digits, and a list of deposits, withdrawals, and transfers. Those details are useful to you and unnecessary for most people who ask for a statement.',
    hide: [
      '**Account and routing numbers**, including any repeated in the header or on later pages.',
      '**Debit card numbers** and any masked digits you do not need to show.',
      '**Home address, phone, and email** if they appear in the statement header.',
      '**Transfers and purchases** that reveal medical, legal, or other private matters.',
      '**Signatures, barcodes, and QR codes** if present on a notice page.',
    ],
    keep: [
      'Your name and the Chase branding.',
      'The statement period and closing date.',
      'The ending balance and any recurring deposits you are using to show income.',
      'The account type (checking or savings).',
    ],
    stepOne:
      'Download your statement PDF from Chase online banking or the app. Save it locally rather than taking a screenshot.',
    note:
      'If a landlord or lender asks for a “full statement,” ask whether redacted copies are accepted. Never edit the balances or dates — cover information rather than changing it.',
  }),
  bankGuide({
    slug: 'redact-bank-of-america-statement',
    bank: 'Bank of America',
    legalName: 'Bank of America, N.A.',
    kind: 'checking or savings statement',
    lede:
      'Bank of America statements include enough identifying detail to open doors in the wrong hands. Use this checklist to keep the proof you need and hide the rest.',
    intro:
      'Your Bank of America statement PDF can contain the account number, routing number, your address, debit card details, and a detailed transaction history including Zelle and ACH transfers. Redacting those fields does not change the balance information a recipient actually needs.',
    hide: [
      '**The full account and routing numbers**, not just the last four digits.',
      '**Debit card numbers and expiry details** if they are printed on the statement.',
      '**Your street address and contact details** when the recipient already has them.',
      '**Person-to-person transfers and merchant descriptions** that expose unrelated personal matters.',
      '**Barcodes, QR codes, or signatures** on any accompanying notice.',
    ],
    keep: [
      'Account holder name and the Bank of America name.',
      'The statement period and closing date.',
      'Ending balance and recurring deposits that show income.',
      'Account type, if shown separately.',
    ],
    stepOne:
      'Download the PDF statement from Bank of America online banking. Keep the original in a safe place and work on a copy in RedactDock.',
    note:
      'Joint accounts can include another person’s transactions. Make sure both account holders are comfortable with what remains visible before sending.',
  }),
  bankGuide({
    slug: 'redact-wells-fargo-statement',
    bank: 'Wells Fargo',
    legalName: 'Wells Fargo Bank, N.A.',
    kind: 'checking or savings statement',
    lede:
      'Sharing a Wells Fargo statement does not have to mean sharing your account number. Here is how to redact it locally and check the result before it leaves your hands.',
    intro:
      'A Wells Fargo checking or savings statement PDF lists your account and routing numbers, contact details, and transactions such as direct deposits, debit-card purchases, and transfers. The statement period and ending balance usually carry the proof a landlord or lender wants; the rest can often be covered.',
    hide: [
      '**Account and routing numbers**, including the small print on continuation pages.',
      '**Debit card numbers** and any printed expiration or security details.',
      '**Your full address and phone number** if the recipient does not need them.',
      '**Sensitive transactions** such as medical bills, legal payments, or transfers to other accounts.',
      '**Signatures, barcodes, and QR codes** if shown.',
    ],
    keep: [
      'Your name and Wells Fargo branding.',
      'Statement dates and the closing balance.',
      'Recurring payroll or other deposits you are relying on.',
      'Account type and last four digits if the recipient uses them to match the document to you.',
    ],
    stepOne:
      'Sign in to Wells Fargo online banking and download the statement as a PDF, not as a screenshot or a CSV.',
    note:
      'Some statements include a supplemental page with account disclosures. Redact those pages too if you share the full document.',
  }),
  bankGuide({
    slug: 'redact-capital-one-statement',
    bank: 'Capital One',
    legalName: 'Capital One Financial Corporation',
    kind: 'credit card statement',
    lede:
      'A Capital One card statement can show your full card number, credit limit, spending habits, and rewards balance. Here is what to cover before using it as proof of address or identity.',
    intro:
      'Capital One credit card statements often contain the full account number, credit limit and available credit, purchase descriptions, payment history, and rewards information. A landlord or lender who accepts a credit-card statement usually only needs your name, the statement dates, and the current balance or payment history.',
    hide: [
      '**The full card or account number.** If the recipient needs the last four digits to match the document, leave only those visible.',
      '**Credit limit and available credit** if you do not want to disclose them.',
      '**Individual purchases** that reveal where you shop, travel, or receive care.',
      '**Rewards balance, offers, and promotional codes.**',
      '**Home address, email, and phone number** unless needed for identity matching.',
    ],
    keep: [
      'Cardholder name and the Capital One name.',
      'Statement period and statement closing date.',
      'Current balance and minimum payment due.',
      'On-time payment history if the recipient is checking that.',
    ],
    stepOne:
      'Download the PDF from Capital One online banking or the mobile app. Choose the statement period you need, not the full document archive.',
    note:
      'If you are using a card statement to prove your address, leave your name and address visible and black out the account and card numbers, purchase details, and credit limit instead.',
  }),
  bankGuide({
    slug: 'redact-american-express-statement',
    bank: 'American Express',
    legalName: 'American Express Company',
    kind: 'credit card statement',
    lede:
      'American Express statements bundle your card number, spending detail, and rewards in one place. Here is a quick way to strip out what a recipient does not need before sharing.',
    intro:
      'An American Express statement PDF commonly shows your name and address, the account or card number, purchases, payments, fees, and Membership Rewards information. Most verification requests need far less than that full picture.',
    hide: [
      '**Your full card or account number**, including any supplementary-card numbers.',
      '**Purchase descriptions, travel dates, and merchant details.**',
      '**Membership Rewards balance, point activity, and offers.**',
      '**Credit limit, available credit, and cash-advance details** if not needed.',
      '**Your home address, email, and telephone number** if the recipient already has them.',
    ],
    keep: [
      'Your name and the American Express name.',
      'Statement period and closing date.',
      'Account balance and minimum payment due.',
      'Payment history if you are using the statement to show on-time payments.',
    ],
    stepOne:
      'Download the statement PDF from the American Express website or app. Keep the original and redact a copy.',
    note:
      'Supplementary cardholders’ names and purchases may appear on the same statement. Cover their details too unless they have agreed to share them.',
  }),
  bankGuide({
    slug: 'redact-citi-statement',
    bank: 'Citi',
    legalName: 'Citibank, N.A.',
    kind: 'checking, savings, or card statement',
    lede:
      'Whether your Citi statement is for a bank account or a credit card, the same rule applies: show the proof, hide the account. Here is how to do that in your browser.',
    intro:
      'Citi statements for checking, savings, and credit-card accounts can contain your account number, routing number, card details, transaction history, and contact information. The exact mix depends on the account; scan every page rather than assuming the first page has everything.',
    hide: [
      '**Account and routing numbers**, including those repeated in page headers.',
      '**Full card number, expiry date, and security details.**',
      '**Home address, phone, and email** if the recipient does not need them for matching.',
      '**Purchases or transfers** that reveal unrelated private information.',
      '**Barcodes, QR codes, or signatures** on the statement or inserts.',
    ],
    keep: [
      'Your name and the Citi branding.',
      'Statement period and closing date.',
      'Ending balance and any qualifying deposits or payments.',
      'Account type (checking, savings, or card).',
    ],
    stepOne:
      'Download the statement PDF from Citi online banking. Check that you are using the right account and statement period.',
    note:
      'If the statement includes a promotional or disclosure page, decide whether you need to send that page at all. Sending fewer unnecessary pages is usually safer.',
  }),
  bankGuide({
    slug: 'redact-us-bank-statement',
    bank: 'U.S. Bank',
    legalName: 'U.S. Bank National Association',
    kind: 'checking, savings, or credit card statement',
    lede:
      'A U.S. Bank statement is useful proof of income or address, but it also carries account details that most recipients do not need. Here is what to cover before sharing it.',
    intro:
      'A U.S. Bank statement PDF can include your name and address, account and routing numbers, debit or credit card digits, and a transaction history listing branches, merchants, and transfers. The statement period and ending balance usually do the proving; the rest can often be covered.',
    hide: [
      '**Account and routing numbers**, including any repeated in the header or on continuation pages.',
      '**Debit or credit card numbers**, expiration dates, and security details if printed.',
      '**Home address, phone, and email** when the recipient already has them.',
      '**Transactions that reveal private matters**, such as medical, legal, or personal transfers.',
      '**Signatures, barcodes, and QR codes** if they appear.',
    ],
    keep: [
      'Your name and U.S. Bank branding.',
      'The statement period and closing date.',
      'Ending balance and qualifying deposits or payments.',
      'The account type and last four digits if the recipient uses them to match the document.',
    ],
    stepOne:
      'Sign in to U.S. Bank online banking or the mobile app and download the statement as a PDF. Save it locally rather than taking a screenshot.',
    note:
      'If you are showing income for a rental or loan, keep the recurring deposits that match your application. Never edit any amounts or dates.',
  }),
  bankGuide({
    slug: 'redact-pnc-bank-statement',
    bank: 'PNC Bank',
    legalName: 'PNC Bank, National Association',
    kind: 'checking, savings, or credit card statement',
    lede:
      'PNC statements mix the proof a recipient wants with identifiers you should not share. Use this checklist to redact the latter without changing the numbers.',
    intro:
      'A PNC Bank statement PDF generally shows your name and address, account and routing numbers, card digits if you have a card, and a detailed list of deposits, withdrawals, and transfers. Those details are useful to you and unnecessary for most landlords, lenders, or accountants.',
    hide: [
      '**The full account and routing numbers**, not just the last four digits.',
      '**Card numbers, expiry dates, and security codes** if shown on the statement.',
      '**Your street address and contact details** when the recipient does not need them.',
      '**Person-to-person transfers and merchant descriptions** that expose unrelated private matters.',
      '**Barcodes, QR codes, or signatures** on any accompanying notice.',
    ],
    keep: [
      'Your name and PNC Bank branding.',
      'The statement period and closing date.',
      'The ending balance and recurring deposits you are relying on.',
      'The account type if shown separately.',
    ],
    stepOne:
      'Download the PDF statement from PNC online banking or the PNC mobile app. Keep the original safe and work on a copy in RedactDock.',
    note:
      'Joint accounts may include another person’s transactions. Make sure every account holder is comfortable with what remains visible before you send it.',
  }),
  bankGuide({
    slug: 'redact-td-bank-statement',
    bank: 'TD Bank',
    legalName: 'TD Bank, N.A.',
    kind: 'checking, savings, or credit card statement',
    lede:
      'Sharing a TD Bank statement does not require sharing your account number. Here is how to redact it in your browser and check the result before sending it.',
    intro:
      'A TD Bank checking or savings statement PDF lists your account and routing numbers, contact details, and transactions such as direct deposits, debit card purchases, and transfers. The statement period and ending balance usually carry the proof a recipient wants; the rest can often be covered.',
    hide: [
      '**Account and routing numbers**, including the small print on later pages.',
      '**Debit and credit card numbers** and any printed expiration or security details.',
      '**Your full address and phone number** if the recipient does not need them.',
      '**Sensitive transactions** such as medical bills, legal payments, or transfers to other accounts.',
      '**Signatures, barcodes, and QR codes** if shown.',
    ],
    keep: [
      'Your name and TD Bank branding.',
      'Statement dates and the closing balance.',
      'Recurring payroll or other deposits you are relying on.',
      'Account type and last four digits if the recipient uses them to match the document.',
    ],
    stepOne:
      'Sign in to TD online banking or the TD app and download the statement as a PDF, not as a screenshot.',
    note:
      'Some statements include a supplemental page with disclosures. Redact those pages too if you share the full document.',
  }),
  bankGuide({
    slug: 'redact-discover-statement',
    bank: 'Discover',
    legalName: 'Discover Bank',
    kind: 'credit card or banking statement',
    lede:
      'A Discover statement can reveal your card number, address, and spending habits alongside the balance you need to show. Here is what to hide and what to keep.',
    intro:
      'A Discover statement PDF can show your name and address, full or masked card digits, account details, and a list of purchases and payments. If a landlord or accountant needs proof of a balance or a payment, keep that line and cover the identifiers around it.',
    hide: [
      '**The account number and any card digits** you do not need to show.',
      '**Your home address, phone number, and email** when they are not required.',
      '**Purchases that reveal medical, legal, or other private matters.**',
      '**Credit limit, offers, or promotional codes** if they are not relevant to what you are proving.',
      '**Barcodes, signatures, and QR codes** if present.',
    ],
    keep: [
      'Your name and Discover branding.',
      'The statement period and payment due date, if relevant.',
      'The balance or payment amounts the recipient asked to see.',
      'Account type and last four digits if the recipient uses them to match the document.',
    ],
    stepOne:
      'Sign in to Discover online or the app and download the statement PDF. Keep the original and redact a copy.',
    note:
      'If you need to prove income or payment history, ask which specific lines the recipient needs. Do not alter balances, dates, or any other figures.',
  }),
  bankGuide({
    slug: 'redact-ally-bank-statement',
    bank: 'Ally Bank',
    legalName: 'Ally Bank',
    kind: 'checking or savings statement',
    lede:
      'An Ally Bank statement is often used to show savings or income. You can keep the balance and hide the account numbers and transactions that are nobody else’s business.',
    intro:
      'An Ally Bank statement PDF can include your name and address, account and routing numbers, interest and deposit details, and transfers between accounts. The ending balance and any qualifying deposits usually do the work; identifiers can generally be covered.',
    hide: [
      '**Account and routing numbers** in the header and on later pages.',
      '**Your home address, phone, and email** if the recipient already has them.',
      '**Transfers to other accounts and sensitive purchases** that are not part of what you are proving.',
      '**Tax identifiers or barcodes** if they appear on the statement.',
      '**Signatures or QR codes** on any accompanying notice.',
    ],
    keep: [
      'Your name and Ally Bank branding.',
      'The statement period and closing date.',
      'Ending balance, qualifying deposits, and interest details the recipient asked for.',
      'The account type and last four digits if needed for matching.',
    ],
    stepOne:
      'Download the statement PDF from Ally online banking or the Ally app. Save it locally and work on a copy.',
    note:
      'If a recipient asks for a “full statement,” check whether a redacted copy is acceptable. Hide information; never change the numbers.',
  }),
  bankGuide({
    slug: 'redact-charles-schwab-statement',
    bank: 'Charles Schwab',
    legalName: 'Charles Schwab Bank, SSB',
    kind: 'checking or savings statement',
    lede:
      'A Charles Schwab Bank statement is strong proof of funds, and it also contains account and personal details. Redact it locally before sharing a copy.',
    intro:
      'A Charles Schwab Bank checking or savings statement can include your name and address, account and routing numbers, interest details, and a list of deposits, withdrawals, and transfers. For most verification purposes, the account type, statement period, and ending balance are the parts that matter.',
    hide: [
      '**Account and routing numbers**, including repeated numbers in headers and footers.',
      '**Your home address, telephone number, and email** if the recipient does not require them.',
      '**Transactions that are unrelated to the purpose**, such as transfers, medical payments, or gifts.',
      '**Signatures, barcodes, and QR codes** if present.',
      '**Other account numbers** that appear on the statement.',
    ],
    keep: [
      'Your name and Charles Schwab branding.',
      'Statement dates and the closing balance.',
      'Deposits or transfers that support what you are proving.',
      'Account type and last four digits if the recipient requested them.',
    ],
    stepOne:
      'Sign in to Schwab and download the bank statement as a PDF. Check that you have the right account and statement period.',
    note:
      'Schwab also issues brokerage and other statements. The same rule applies: keep the balances or activity the recipient needs and cover unrelated accounts, holdings, and identifiers.',
  }),
  bankGuide({
    slug: 'redact-navy-federal-statement',
    bank: 'Navy Federal',
    legalName: 'Navy Federal Credit Union',
    kind: 'checking or savings statement',
    lede:
      'A Navy Federal statement can prove income or savings while exposing more than a landlord needs. Here is how to get a clean copy without uploading it.',
    intro:
      'A Navy Federal Credit Union statement PDF typically shows your name and address, member and account numbers, deposit and withdrawal details, and transfers. Those identifiers are sensitive; the statement period and balances are usually the parts a recipient needs to see.',
    hide: [
      '**Member, account, and routing numbers** throughout the statement.',
      '**Debit or credit card numbers** and any expiry details if printed.',
      '**Your full address and contact details** when the recipient already has them.',
      '**Sensitive transactions** such as medical providers, legal payments, or transfers to other accounts.',
      '**Signatures, barcodes, and QR codes** if present.',
    ],
    keep: [
      'Your name and Navy Federal branding.',
      'The statement period and closing date.',
      'Ending balance and recurring deposits that support your application.',
      'Account type and last four digits if needed for matching.',
    ],
    stepOne:
      'Sign in to Navy Federal online banking or the app and download your statement as a PDF. Save it locally before opening it in RedactDock.',
    note:
      'If you are sharing a joint statement, the other account holder’s transactions may be visible. Check that they are comfortable with the redacted copy too.',
  }),
  bankGuide({
    slug: 'redact-usaa-statement',
    bank: 'USAA',
    legalName: 'USAA Federal Savings Bank',
    kind: 'checking, savings, or credit card statement',
    lede:
      'USAA statements contain the proof a lender may need and identifiers you should keep private. Here is a practical checklist for a flattened, browser-made copy.',
    intro:
      'A USAA statement PDF can include your name and address, account and routing numbers, card details, and a list of purchases, deposits, and transfers. Before sending it, identify the exact balance or income lines the recipient needs and cover the rest.',
    hide: [
      '**Account and routing numbers**, including numbers repeated on later pages.',
      '**Card numbers and expiry or security details** if shown.',
      '**Your street address, phone number, and email** if they are not required.',
      '**Unrelated or sensitive transactions.**',
      '**Signatures, barcodes, and QR codes** if present.',
    ],
    keep: [
      'Your name and USAA branding.',
      'The statement period and closing date.',
      'The ending balance and qualifying deposits or payments.',
      'The account type if shown separately.',
    ],
    stepOne:
      'Sign in to USAA online or the USAA app and download the statement as a PDF. Check you have the right account and statement period.',
    note:
      'If a recipient asks for a “full statement,” ask whether redacted copies are accepted. Cover information rather than changing any amounts or dates.',
  }),
];

const documentGuides = [
  {
    slug: 'how-to-redact-a-pay-stub',
    category: 'Pay stubs',
    title: 'How to redact a pay stub without hiding your income',
    description:
      'What to black out on a pay stub before sending it for a rental application or loan, and how to do it in your browser.',
    h1: 'How to redact a pay stub without hiding your income',
    lede:
      'A pay stub proves your income, but it also carries your Social Security number, bank details, and other identifiers. Here is how to cover the sensitive parts while keeping the numbers a landlord or lender actually needs.',
    readTime: '5 min read',
    sections: [
      {
        h2: 'What to hide on a pay stub',
        paragraphs: ['Read the whole page, including footers and any continuation page. Common items to cover include:'],
        bullets: [
          '**Social Security number and employee ID.** These are prime identity-theft targets and are rarely needed to verify income.',
          '**Bank account and routing numbers.** Direct-deposit details may appear in a payment section. Hide the full account and routing numbers.',
          '**Home address.** A landlord may already have it, but it does not need to appear again on every stub.',
          '**Benefit and deduction details.** Health plan names, garnishments, or retirement loan payments can reveal private circumstances.',
          '**Barcodes and QR codes.** They can encode names, account identifiers, or other data that is not obvious from looking at the page.',
          '**Your signature and the payroll preparer’s contact details** if they are not needed to verify the document.',
        ],
        callout:
          '**Do not hide the number the recipient is checking.** Gross pay, net pay, pay period, and year-to-date totals are the proof. Cover them and the stub no longer does its job.',
      },
      {
        h2: 'What a landlord or lender usually needs',
        paragraphs: ['For income verification, the useful parts of a pay stub are typically:'],
        bullets: [
          'Your name and the employer’s name',
          'The pay period and pay date',
          'Gross pay, net pay, and year-to-date totals',
          'Hours or pay rate if the recipient asked for them',
          'The last four digits of the SSN only when the recipient explicitly requires that matching detail',
        ],
      },
      {
        h2: 'Redact a pay stub step by step',
        steps: [
          '**Download the original PDF** from your payroll portal. If you only have a paper stub, scan it at a straight angle rather than taking a blurry photo.',
          '**Open it in [RedactDock](/app).** Rendering happens in your browser. No account is needed for manual redaction, and files up to two pages can be exported for free.',
          '**Draw black boxes over each sensitive item.** Zoom in on small account numbers and check the page edges. A scanned stub needs manual boxes; automatic detection requires a text layer.',
          '**Review every page.** Make sure amounts, dates, and your name are still readable. Check for a second page or a stub attachment.',
          '**Export the flattened PDF.** Open the downloaded copy once, select all the text to confirm it is no longer machine-readable, and send only that copy.',
        ],
      },
      {
        h2: 'Mistakes that leak the information anyway',
        bullets: [
          '**Using a black rectangle in a print-only editor.** If the original characters remain under the shape, they can still be copied or searched. Flattening is what removes them.',
          '**Hiding your income.** A fully blacked-out stub will be rejected. Keep the pay figures the recipient asked for and hide identifiers instead.',
          '**Attaching the wrong file.** Do not send the original along with the redacted copy, and rename the export so you do not mix them up.',
          '**Cropping off context.** A tight crop that hides dates or employer details may look edited. Redact in place and keep the page layout.',
          '**Skipping the back page.** Payroll systems sometimes add a second page with deposit advice or deduction details.',
        ],
      },
    ],
  },
  {
    slug: 'how-to-redact-a-tax-return',
    category: 'Tax documents',
    title: 'How to redact a tax return before sending it',
    description:
      'A checklist for sharing a tax return PDF safely: hide SSNs, dependents, and bank details while keeping the figures your recipient needs.',
    h1: 'How to redact a tax return before sending it',
    lede:
      'Tax returns are among the most sensitive PDFs people share: they contain Social Security numbers, dependents’ details, income, and banking information. Here is what to hide and how to produce a clean copy.',
    readTime: '5 min read',
    sections: [
      {
        h2: 'What to hide on a tax return',
        bullets: [
          '**Social Security numbers and ITINs.** Cover every occurrence — taxpayer, spouse, and dependents — on each page.',
          '**Dependents’ names and birth dates.** Their information is not usually needed to verify your income.',
          '**Bank account and routing numbers.** Direct-deposit fields and refund or balance-due payment details should be covered.',
          '**Your signature, date of birth, phone number, and email address** if the recipient does not need them.',
          '**Preparer or payroll identifiers** you do not need to prove income.',
          '**Pages you do not need to share.** Schedules, worksheets, or statements about unrelated income can sometimes be left out entirely.',
        ],
        callout:
          '**Keep the numbers that establish your income.** Filing status, tax year, adjusted gross income, wages, and total tax are usually what a lender or landlord needs. Ask the recipient which line items they require before redacting.',
      },
      {
        h2: 'Ask before you send',
        paragraphs: [
          'Organizations often accept a smaller alternative to a full return, such as a tax transcript from the IRS. Ask whether a transcript, a specific form, or just the first two pages will do. Send the minimum the recipient requires, and never change any amounts or filing details.',
        ],
      },
      {
        h2: 'Redact a tax return step by step',
        steps: [
          '**Save the return as a PDF** from your tax software. If you only have a printed copy, scan each page rather than photographing it at an angle.',
          '**Open the PDF in [RedactDock](/app).** The file stays in your browser; nothing is uploaded. Free manual redaction and export works for documents up to two pages.',
          '**Cover identifiers, not the numbers being verified.** Use boxes on every SSN, bank number, and dependent detail. Zoom in and check for digits that peek out at the edge.',
          '**Check all pages and the back of each page.** Spillover tables, preparer notes, and signature pages are easy to forget.',
          '**Export a flattened copy and inspect it.** Select all the text or search for a hidden digit to confirm it cannot be extracted. Keep the original in a secure place.',
        ],
      },
      {
        h2: 'Scanned returns and other gotchas',
        paragraphs: [
          'Automatic detection and search need a text layer. A scanned return is an image, so use manual boxes and zoom in for accuracy. If the recipient explicitly requires unobscured SSNs for identity matching, do not redact those fields; ask about a secure portal instead of email.',
        ],
      },
    ],
  },
  {
    slug: 'how-to-redact-an-id-document',
    category: 'IDs',
    title: 'How to redact a driver’s license or ID before sending a copy',
    description:
      'What to cover on a driver’s license, passport, or state ID copy, including the barcode that many people miss.',
    h1: 'How to redact a driver’s license or ID before sending a copy',
    lede:
      'A copy of your ID may be needed to prove your name, address, or age. It also contains numbers and barcodes that can unlock accounts. Use this checklist before sending a photo or scan.',
    readTime: '5 min read',
    sections: [
      {
        h2: 'What to cover on an ID',
        bullets: [
          '**The ID or license number.** It is an identifier that can be used for verification impersonation.',
          '**Date of birth** if the recipient only needs to confirm your name and photo.',
          '**Home address** if it is not needed for the purpose — for example, an age check at a short-term rental.',
          '**Signature.** Your signature can be copied from an image.',
          '**The barcode or 2D strip.** Driver’s licenses and some IDs carry a PDF417 barcode containing all the printed data, including the ID number. Cover the entire code, not just the printed text.',
          '**Back-of-card numbers and magnetic-strip text.** The back has its own numbers, restrictions, and barcodes. If the recipient needs both sides, check both.',
        ],
      },
      {
        h2: 'What the recipient may actually need',
        paragraphs: [
          'Ask why the copy is requested. For an age check, a photo plus name and expiry may be enough. For a rental application, the landlord may need your name and current address. For a notary, they may need the full document in person. Never hide a field the recipient explicitly says it must verify.',
        ],
      },
      {
        h2: 'Redact an ID step by step',
        steps: [
          '**Make a clean scan as a PDF.** If the only option is a phone photo, put the front and back on a plain background and crop the photo into a PDF before opening it in RedactDock.',
          '**Open it in [RedactDock](/app).** Scanned IDs have no text layer, so draw boxes manually. Zoom in so small digits are fully covered without hiding your face or name.',
          '**Cover the barcode and the signature too.** Check the corners and the back of the card.',
          '**Export the flattened PDF.** Free exports cover up to two pages, which is enough for most front-and-back copies.',
          '**Open the exported file and compare it to the original.** Make sure the name, photo, and any fields the recipient required are still visible, and nothing else leaked through.',
        ],
      },
      {
        h2: 'Before you send it',
        bullets: [
          'Send only the side the recipient asked for, and use a secure upload portal when one is offered.',
          'A screenshot is easier to fake than a full-page scan, and some offices reject it. Keep the whole card visible.',
          'Do not upload a dark or glare-filled photo that makes the covered areas ambiguous. Retake it if the redaction box touches required text.',
          'Ask how long the recipient keeps the copy. You cannot control that once it is sent.',
        ],
      },
    ],
  },
  {
    slug: 'how-to-redact-a-contract',
    category: 'Contracts',
    title: 'How to redact a contract before sharing it for review',
    description:
      'How to remove names, addresses, bank details, and signatures from a contract PDF while keeping the terms readable.',
    h1: 'How to redact a contract before sharing it for review',
    lede:
      'Contracts mix legal terms you need to discuss with personal and banking details that do not need to travel with them. A careful redaction protects those details without making the agreement harder to read.',
    readTime: '5 min read',
    sections: [
      {
        h2: 'What to hide in a contract',
        bullets: [
          '**Full names and signatures.** If you are asking an attorney or colleague for a second opinion, they rarely need your signature image.',
          '**Home addresses, phone numbers, and email addresses.** Replace the need for them by sharing through a private channel instead.',
          '**Bank account and routing numbers.** Payment clauses often include full account details that are not relevant to a contract review.',
          '**Tax identifiers, company registration numbers, and ID numbers** where they are not part of the term being discussed.',
          '**Negotiation notes, tracked changes, and metadata.** Flattened export avoids carrying over PDF comments and document properties.',
          '**Unredacted drafts or schedules** that may be attached to the end of the document.',
        ],
        callout:
          '**Keep the clauses readable.** Redact names and identifiers, not obligations, dates, amounts, or definitions. If you hide terms, the person reviewing the contract is not seeing the real agreement.',
      },
      {
        h2: 'Choose what to share',
        paragraphs: [
          'If a reviewer only needs a section, send only those pages as a separate PDF — but check the document for cross-references to exhibits or other sections. If you send the whole contract, review every page, including schedules, annexes, and signature pages.',
        ],
      },
      {
        h2: 'Redact a contract step by step',
        steps: [
          '**Keep the signed original in a safe place.** Work on a copy saved with a clear name such as “contract-review-copy”.',
          '**Open the PDF in [RedactDock](/app).** The document stays in your browser; you do not upload it to a server.',
          '**Draw boxes over names, addresses, signatures, bank details, and anything else you would not post publicly.** Pro adds automatic detection for common identifiers and redact-all-matches across pages.',
          '**Review the pages in order.** Cover every mention of a name or account number. Check headers, footers, footnotes, and the signature page.',
          '**Export the flattened PDF and inspect it.** The exported copy is rebuilt from page images with the boxes burned in, so the original text and comments are not carried over.',
        ],
      },
      {
        h2: 'What redaction cannot do',
        paragraphs: [
          'Redaction hides information; it does not change the contract. Do not use it to alter a clause, a date, or an amount. If you need help interpreting an agreement, send the redacted copy to your attorney through their preferred secure channel and keep the original available for their review.',
          'Scanned contracts have no text layer, so automatic detection and search will not find anything. Use manual boxes and zoom in when checking small print.',
        ],
      },
    ],
  },
];

const mobileGuides = [
  {
    slug: 'redact-pdf-on-iphone',
    category: 'Mobile',
    title: 'How to redact a PDF on your iPhone without an app',
    description:
      'Redact a bank statement, ID, or contract on an iPhone in Safari — no app, no account, and no upload. Includes saving and finding the export.',
    h1: 'How to redact a PDF on your iPhone without an app',
    lede:
      'You do not need to install a PDF app to black out account numbers or personal details on an iPhone. RedactDock runs in Safari (or Chrome) and keeps the file on your phone. Here is the full process, from Mail attachment to exported copy.',
    readTime: '5 min read',
    sections: [
      {
        h2: 'Before you start',
        bullets: [
          'Use a current version of Safari or Chrome on iPhone. The page works in mobile browsers; there is no App Store download.',
          'Save the PDF to the Files app first if it arrived in Mail, Messages, or another app. Tap the attachment, choose Share, then Save to Files.',
          'The free tier covers documents up to 2 pages with manual redaction. Pro adds automatic detection and unlimited pages.',
          'Keep the original PDF. RedactDock creates a new exported file rather than editing the original in place.',
        ],
      },
      {
        h2: 'Redact a PDF on iPhone step by step',
        steps: [
          '**Open Safari** and go to [RedactDock](/app). Tap **Choose a PDF**, then pick the statement or other document from Files or iCloud Drive.',
          '**Wait for the first page to appear.** If the page is below the buttons, scroll down until you see the document.',
          '**Draw a box with one finger.** Touch just outside the top-left of the sensitive text and drag to the bottom-right. The page will not scroll while you are drawing on the redaction layer.',
          '**Zoom in with the minus and plus controls** above the page if you need precision. Check headers, footers, and page two as well.',
          '**Tap Export redacted PDF**, then open the downloaded file from Safari’s Downloads or the Files app. Confirm that the boxes cover what they should.',
        ],
      },
      {
        h2: 'If the file picker looks empty',
        paragraphs: [
          'Choose Browse in the Files picker and look under On My iPhone, iCloud Drive, or Downloads. If the PDF is in another app, go back to that app and use its Share menu to save a copy to Files first. Very large or password-protected PDFs may need to be unlocked or split before they will open.',
        ],
      },
      {
        h2: 'Add it to your Home Screen (optional)',
        paragraphs: [
          'In Safari, tap the Share button, then Add to Home Screen. RedactDock opens like an app from the icon and, after one online visit, can run its redaction flow offline. It does not require an account, and the PDF is never uploaded.',
        ],
      },
      {
        h2: 'Privacy and limits on a phone',
        bullets: [
          'PDF rendering, redaction, and export happen inside the browser tab. Nothing is sent to a server.',
          'Automatic detection and search need a text layer, so scanned documents must be boxed manually.',
          'The free tier is limited to 2 pages. Exports are flattened images, so the text in the output is not selectable or searchable.',
          'Always review every page in the exported file before sharing it.',
        ],
      },
    ],
  },
  {
    slug: 'redact-pdf-on-android',
    category: 'Mobile',
    title: 'How to redact a PDF on Android in Chrome — free, no upload',
    description:
      'Redact a bank statement or other PDF on an Android phone with Chrome: tap to choose a file, draw boxes with one finger, and export locally.',
    h1: 'How to redact a PDF on Android in Chrome — free, no upload',
    lede:
      'RedactDock works in Chrome on Android without installing anything from the Play Store. You can choose a PDF from Downloads, draw black boxes with your finger, and export a flattened copy that stays on the phone.',
    readTime: '5 min read',
    sections: [
      {
        h2: 'Before you start',
        bullets: [
          'Use a current version of Chrome on Android. Other Chromium browsers should work too.',
          'Download the PDF first: from your bank app, email, or Google Drive, use Share or Download and save it to Downloads.',
          'Manual redaction on documents up to 2 pages is free. Pro, a one-time purchase, adds automatic detection and unlimited pages.',
        ],
      },
      {
        h2: 'Redact a PDF on Android step by step',
        steps: [
          '**Open Chrome** and go to [RedactDock](/app). Tap **Choose a PDF** and pick your file from Downloads.',
          '**Scroll down to the document** once the first page appears.',
          '**Drag with one finger** from the top-left to the bottom-right of the information you want to hide. Use the zoom controls above the page to draw tight boxes around small numbers.',
          '**Check every page.** Look at the statement header, footer, and additional pages. Swipe or use the page controls to move through the file.',
          '**Tap Export redacted PDF.** Open the downloaded copy from Chrome’s Downloads and make sure the boxes are in the right place before sharing it.',
        ],
      },
      {
        h2: 'Install it from Chrome (optional)',
        paragraphs: [
          'Open Chrome’s menu and choose Add to Home screen or Install app (the wording varies by version). RedactDock behaves like a web app and can open offline after one visit, because its app shell and PDF engine are cached on your device.',
        ],
      },
      {
        h2: 'Privacy on Android',
        paragraphs: [
          'The PDF is read and redacted inside Chrome. No document, filename, or extracted text is uploaded. The server only handles checkout and license keys. RedactDock does not use advertising trackers, and you do not need an account to use the free tier.',
        ],
      },
      {
        h2: 'Limits to remember',
        bullets: [
          'Scanned PDFs have no text layer: draw boxes by hand and zoom in to check the edges.',
          'Exports are flattened images, so text in the exported PDF cannot be searched or copied — that is intentional.',
          'The free export covers up to 2 pages. Pro is $19 once if you need more.',
          'On a small screen it is easier to miss a second page or a footer. Review the whole file before sending it.',
        ],
      },
    ],
  },
];

const allGuides = [...coreGuides, ...bankGuides, ...documentGuides, ...mobileGuides];

function inline(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

function sectionHtml(section) {
  const parts = [];
  if (section.h2) parts.push(`<h2>${section.h2}</h2>`);
  if (section.paragraphs) for (const paragraph of section.paragraphs) parts.push(`<p>${inline(paragraph)}</p>`);
  if (section.steps) {
    parts.push('<ol class="g-steps">');
    for (const step of section.steps) parts.push(`<li>${inline(step)}</li>`);
    parts.push('</ol>');
  }
  if (section.bullets) {
    parts.push('<ul>');
    for (const bullet of section.bullets) parts.push(`<li>${inline(bullet)}</li>`);
    parts.push('</ul>');
  }
  if (section.callout) parts.push(`<div class="g-callout">${inline(section.callout)}</div>`);
  if (section.note) parts.push(`<div class="g-note">${inline(section.note)}</div>`);
  if (section.disclaimer) parts.push(`<p class="g-disclaimer">${section.disclaimer}</p>`);
  return parts.join('\n');
}

function header(active = '') {
  return `<header class="g-header"><div class="g-header-in">
  <a class="g-logo" href="/">${logo}<span>RedactDock</span></a>
  <nav class="g-nav" aria-label="Primary">
    <a href="/">Home</a><a href="/app">Redactor</a><a href="/pricing">Pricing</a><a href="/guides/"${active === 'guides' ? ' aria-current="page"' : ''}>Guides</a>
  </nav>
  <a class="g-cta" href="/app">Redact a PDF — free</a>
</div></header>`;
}

function footer() {
  return `<footer class="g-footer"><div class="g-footer-in">
  <span>© ${new Date().getFullYear()} RedactDock. No trackers. No document uploads.</span>
  <span><a href="/app">Redactor</a><a href="/pricing">Pricing</a><a href="/guides/">Guides</a><a href="/redaction-checker">Reality checker</a><a href="/pdf-metadata-remover">Metadata remover</a><a href="/about">About</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="https://listicle.fulinlabs.com/tools/redactdock">Listed on Listicle</a></span>
</div></footer>`;
}

function moreGuidesHtml(currentSlug) {
  const related = allGuides.filter((guide) => guide.slug !== currentSlug).slice(0, 4);
  return `<aside class="g-more"><h2>More guides</h2><div class="g-more-grid">${related
    .map(
      (guide) =>
        `<a class="g-more-card" href="/guides/${guide.slug}.html"><strong>${guide.title}</strong><span>${guide.readTime} · ${guide.category}</span></a>`,
    )
    .join('')}</div></aside>`;
}

function guidePage(guide) {
  const canonical = `${BASE}/guides/${guide.slug}.html`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${guide.title} — RedactDock</title>
<meta name="description" content="${guide.description}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${canonical}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/guides/guide.css">
<meta property="og:type" content="article">
<meta property="og:title" content="${guide.title} — RedactDock">
<meta property="og:description" content="${guide.description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${BASE}/og-image.png">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
${header('guides')}
<main class="g-main">
  <a class="g-breadcrumb" href="/guides/">← All guides</a>
  <header class="g-hero">
    <p class="g-kicker">${guide.category} · ${guide.readTime}</p>
    <h1>${guide.h1}</h1>
    <p class="g-lede">${guide.lede}</p>
    <p class="g-meta">Updated ${UPDATED} · RedactDock</p>
  </header>
  <div class="g-body">
${guide.sections.map(sectionHtml).join('\n')}
  </div>
  <div class="g-cta-box">
    <p class="g-kicker">TRY IT FREE</p>
    <h2>Redact this PDF in your browser.</h2>
    <p>Open a PDF, draw black boxes, and export a flattened copy. Files never leave your device. Free up to 2 pages; Pro is $19 once.</p>
    <a class="g-btn" href="/app">Open the redactor →</a>
    <p class="g-small">No upload · No account for free · No watermark</p>
    <p class="g-small">Already redacted? <a href="/redaction-checker">Check whether the text is really gone</a>.</p>
  </div>
  ${moreGuidesHtml(guide.slug)}
</main>
${footer()}
</body>
</html>`;
}

function guideIndex() {
  const card = (guide) =>
    `<a class="g-index-card" href="/guides/${guide.slug}.html"><p class="g-kicker">${guide.category} · ${guide.readTime}</p><h3>${guide.title}</h3><p>${guide.description}</p></a>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PDF Redaction Guides — RedactDock</title>
<meta name="description" content="Practical guides to redacting bank statements, applications, and other sensitive PDFs privately in your browser.">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${BASE}/guides/">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/guides/guide.css">
<meta property="og:type" content="website">
<meta property="og:title" content="PDF Redaction Guides — RedactDock">
<meta property="og:description" content="Practical guides to redacting bank statements, applications, and other sensitive PDFs privately in your browser.">
<meta property="og:image" content="${BASE}/og-image.png">
</head>
<body>
${header('guides')}
<main class="g-index-main">
  <header class="g-index-hero">
    <p class="g-kicker">REDACTDOCK GUIDES</p>
    <h1>Share the proof.<br><em>Not your private data.</em></h1>
    <p>Straightforward guides for redacting bank statements, applications, and other sensitive PDFs — without uploading them to a converter.</p>
  </header>
  <section class="g-index-section"><h2>Start here</h2><div class="g-index-grid">${coreGuides.map(card).join('')}</div></section>
  <section class="g-index-section"><h2>Bank statement guides</h2><div class="g-index-grid">${bankGuides.map(card).join('')}</div></section>
  <section class="g-index-section"><h2>More document guides</h2><div class="g-index-grid">${documentGuides.map(card).join('')}</div></section>
  <section class="g-index-section"><h2>Phone guides</h2><div class="g-index-grid">${mobileGuides.map(card).join('')}</div></section>
</main>
${footer()}
</body>
</html>`;
}

function sitemap() {
  const staticPaths = [
    '/',
    '/app',
    '/pricing',
    '/about',
    '/redaction-checker',
    '/pdf-metadata-remover',
    '/privacy',
    '/terms',
    '/refunds',
    '/guides/',
    '/redact-bank-statement.html',
    '/redact-pdf-without-uploading.html',
    '/free-pdf-redactor.html',
    '/pdf-redaction-checker.html',
    '/remove-pdf-metadata.html',
  ];
  const urls = [
    ...staticPaths.map((path) => `${BASE}${path}`),
    ...allGuides.map((guide) => `${BASE}/guides/${guide.slug}.html`),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url><loc>${url}</loc><lastmod>2026-12-21</lastmod><changefreq>monthly</changefreq><priority>${url === `${BASE}/` ? '1.0' : url.startsWith(`${BASE}/guides`) ? '0.7' : '0.6'}</priority></url>`).join('\n')}
</urlset>
`;
}

const outDir = join(root, 'public', 'guides');
await mkdir(outDir, { recursive: true });
for (const guide of allGuides) {
  await writeFile(join(outDir, `${guide.slug}.html`), guidePage(guide));
}
await writeFile(join(outDir, 'index.html'), guideIndex());
await writeFile(join(root, 'public', 'sitemap.xml'), sitemap());
console.log(`Generated ${allGuides.length} guides, the guide index, and sitemap.xml.`);
