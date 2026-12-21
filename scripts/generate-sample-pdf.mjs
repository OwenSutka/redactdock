import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const INK = rgb(0.063, 0.137, 0.114);
const MUTED = rgb(0.36, 0.42, 0.39);
const LINE = rgb(0.84, 0.82, 0.76);
const PAPER = rgb(0.98, 0.97, 0.94);
const ACCENT = rgb(1, 0.42, 0.24);

const TRANSACTIONS = [
  ['11/01', 'OPENING BALANCE', '12,840.30'],
  ['11/02', 'PAYROLL - ACME DESIGN CO', '+4,820.00'],
  ['11/03', 'RENT PAYMENT - RIVER OAKS', '-2,350.00'],
  ['11/05', 'WHOLE FOODS MARKET #102', '-142.38'],
  ['11/07', 'TRANSFER FROM JANE DEMO SAVINGS', '+2,500.00'],
  ['11/10', 'CITY ELECTRIC UTILITY', '-118.42'],
  ['11/12', 'BLUE LINE TRANSIT', '-42.00'],
  ['11/14', 'CLOUD HOSTING MONTHLY', '-29.00'],
  ['11/17', 'PAYROLL - ACME DESIGN CO', '+4,820.00'],
  ['11/18', 'AUTO LOAN PAYMENT', '-486.24'],
  ['11/21', 'TRADER JOE S #178', '-86.17'],
  ['11/22', 'TRANSFER TO SAVINGS', '-1,500.00'],
  ['11/25', 'MOBILE PHONE BILL', '-78.19'],
  ['11/27', 'REFUND - NORTHWIND TRAVEL', '+180.15'],
  ['11/28', 'COFFEE ROASTERS', '-12.50'],
  ['11/30', 'CLOSING BALANCE', '14,280.19'],
];

function text(page, value, x, y, options = {}) {
  page.drawText(value, {
    x,
    y,
    size: options.size ?? 10,
    font: options.font,
    color: options.color ?? INK,
  });
}

function line(page, x1, y1, x2, y2, color = LINE, thickness = 0.7) {
  page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness, color });
}

function drawHeader(page, fonts, pageNumber, totalPages) {
  page.drawRectangle({ x: 0, y: 762, width: 612, height: 30, color: ACCENT });
  text(page, 'SAMPLE - SYNTHETIC DATA - NOT A REAL STATEMENT', 48, 772, {
    font: fonts.bold,
    size: 8,
    color: rgb(1, 1, 1),
  });
  text(page, 'Northwind Credit Union', 48, 726, { font: fonts.serif, size: 24 });
  text(page, 'MONTHLY CHECKING STATEMENT', 48, 708, { font: fonts.bold, size: 9, color: MUTED });
  text(page, 'November 1 - 30, 2026', 410, 724, { font: fonts.bold, size: 11 });
  text(page, 'Page ' + pageNumber + ' of ' + totalPages, 502, 708, { font: fonts.regular, size: 8, color: MUTED });
  line(page, 48, 694, 564, 694, INK, 1.2);
}

function drawFooter(page, fonts, pageNumber, totalPages) {
  line(page, 48, 52, 564, 52);
  text(page, 'Northwind Credit Union | Member FDIC | Sample document for RedactDock', 48, 38, {
    font: fonts.regular,
    size: 7.5,
    color: MUTED,
  });
  text(page, pageNumber + ' / ' + totalPages, 520, 38, { font: fonts.regular, size: 7.5, color: MUTED });
}

function drawPageOne(page, fonts, totalPages) {
  drawHeader(page, fonts, 1, totalPages);
  text(page, 'Account holder', 48, 670, { font: fonts.bold, size: 8, color: MUTED });
  text(page, 'Jane Demo', 48, 654, { font: fonts.bold, size: 12 });
  text(page, '123 Example Street, Springfield, IL 62704', 48, 639, { size: 9.5, color: MUTED });

  text(page, 'Account Number: 000123456789', 48, 612, { font: fonts.mono, size: 9.5 });
  text(page, 'Routing No: 021000021', 48, 597, { font: fonts.mono, size: 9.5 });
  text(page, 'SSN: 123-45-6789', 48, 582, { font: fonts.mono, size: 9.5 });
  text(page, 'Date of birth: 04/12/1988', 48, 567, { font: fonts.mono, size: 9.5 });
  text(page, 'Email: jane.demo@example.com', 300, 612, { font: fonts.mono, size: 9.5 });
  text(page, 'Phone: (415) 555-0199', 300, 597, { font: fonts.mono, size: 9.5 });
  text(page, 'Card number: 4242 4242 4242 4242', 300, 582, { font: fonts.mono, size: 9.5 });
  text(page, 'Statement period: 11/01/2026 - 11/30/2026', 300, 567, { font: fonts.regular, size: 9 });

  page.drawRectangle({ x: 48, y: 482, width: 516, height: 64, color: PAPER, borderColor: LINE, borderWidth: 1 });
  text(page, 'BEGINNING BALANCE', 62, 524, { font: fonts.bold, size: 7.5, color: MUTED });
  text(page, '$12,840.30', 62, 501, { font: fonts.bold, size: 17 });
  text(page, 'DEPOSITS', 200, 524, { font: fonts.bold, size: 7.5, color: MUTED });
  text(page, '+$16,920.15', 200, 501, { font: fonts.bold, size: 17 });
  text(page, 'WITHDRAWALS', 350, 524, { font: fonts.bold, size: 7.5, color: MUTED });
  text(page, '-$15,480.26', 350, 501, { font: fonts.bold, size: 17 });

  text(page, 'TRANSACTIONS', 48, 452, { font: fonts.bold, size: 9, color: MUTED });
  line(page, 48, 442, 564, 442);
  text(page, 'DATE', 48, 428, { font: fonts.bold, size: 7.5, color: MUTED });
  text(page, 'DESCRIPTION', 102, 428, { font: fonts.bold, size: 7.5, color: MUTED });
  text(page, 'AMOUNT (USD)', 480, 428, { font: fonts.bold, size: 7.5, color: MUTED });
  line(page, 48, 420, 564, 420);
  let y = 400;
  for (const [date, description, amount] of TRANSACTIONS.slice(0, 11)) {
    text(page, date, 48, y, { font: fonts.mono, size: 9 });
    text(page, description, 102, y, { font: fonts.regular, size: 9 });
    text(page, amount, 564 - fonts.regular.widthOfTextAtSize(amount, 9), y, { font: fonts.mono, size: 9 });
    line(page, 48, y - 7, 564, y - 7, LINE, 0.4);
    y -= 24;
  }
  page.drawRectangle({ x: 48, y: 92, width: 516, height: 31, color: rgb(0.94, 0.96, 0.88) });
  text(page, 'Questions about your statement? Call (415) 555-0199 or email jane.demo@example.com.', 58, 103, {
    font: fonts.regular,
    size: 8.5,
  });
  drawFooter(page, fonts, 1, totalPages);
}

function drawContinuation(page, fonts, pageNumber, totalPages) {
  drawHeader(page, fonts, pageNumber, totalPages);
  text(page, 'Account: 000123456789', 48, 670, { font: fonts.mono, size: 9.5 });
  text(page, 'Jane Demo | jane.demo@example.com', 300, 670, { font: fonts.mono, size: 9.5 });
  text(page, 'TRANSACTIONS (CONTINUED)', 48, 638, { font: fonts.bold, size: 9, color: MUTED });
  line(page, 48, 628, 564, 628);
  text(page, 'DATE', 48, 614, { font: fonts.bold, size: 7.5, color: MUTED });
  text(page, 'DESCRIPTION', 102, 614, { font: fonts.bold, size: 7.5, color: MUTED });
  text(page, 'AMOUNT (USD)', 480, 614, { font: fonts.bold, size: 7.5, color: MUTED });
  line(page, 48, 606, 564, 606);
  let y = 586;
  for (const [date, description, amount] of TRANSACTIONS.slice(0, 16)) {
    text(page, date, 48, y, { font: fonts.mono, size: 9 });
    text(page, description, 102, y, { font: fonts.regular, size: 9 });
    text(page, amount, 564 - fonts.regular.widthOfTextAtSize(amount, 9), y, { font: fonts.mono, size: 9 });
    line(page, 48, y - 7, 564, y - 7, LINE, 0.4);
    y -= 23;
  }
  if (pageNumber === totalPages) {
    text(page, 'IMPORTANT INFORMATION', 48, 170, { font: fonts.bold, size: 8.5, color: MUTED });
    line(page, 48, 160, 564, 160);
    text(page, 'This is a sample document generated for testing RedactDock.', 48, 143, { font: fonts.regular, size: 9 });
    text(page, 'Every name, number, transaction, and address in this PDF is synthetic.', 48, 128, {
      font: fonts.regular,
      size: 9,
    });
    text(page, 'Please review all pages of your exported PDF before sharing it.', 48, 113, {
      font: fonts.regular,
      size: 9,
    });
  }
  drawFooter(page, fonts, pageNumber, totalPages);
}

async function buildStatement(totalPages, label) {
  const doc = await PDFDocument.create();
  doc.setTitle(`${label} - Northwind Credit Union statement`);
  doc.setAuthor('RedactDock sample generator');
  doc.setSubject('Synthetic sample bank statement');
  doc.setCreator('RedactDock sample generator');
  doc.setProducer('pdf-lib');
  const fonts = {
    regular: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
    mono: await doc.embedFont(StandardFonts.Courier),
    serif: await doc.embedFont(StandardFonts.TimesRoman),
  };
  for (let index = 0; index < totalPages; index += 1) {
    const page = doc.addPage([612, 792]);
    if (index === 0) drawPageOne(page, fonts, totalPages);
    else drawContinuation(page, fonts, index + 1, totalPages);
  }
  return doc.save();
}

await mkdir(join(root, 'public'), { recursive: true });
await mkdir(join(root, 'tests', 'fixtures'), { recursive: true });
await writeFile(join(root, 'public', 'sample-bank-statement.pdf'), await buildStatement(4, 'SAMPLE'));
await writeFile(join(root, 'tests', 'fixtures', 'two-page-statement.pdf'), await buildStatement(2, 'TEST FIXTURE'));
console.log('Generated public/sample-bank-statement.pdf (4 pages) and tests/fixtures/two-page-statement.pdf.');
