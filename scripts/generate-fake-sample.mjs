import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pdf = await PDFDocument.create();
const page = pdf.addPage([612, 792]);
const regular = await pdf.embedFont(StandardFonts.Helvetica);
const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
const mono = await pdf.embedFont(StandardFonts.Courier);
const ink = rgb(0.07, 0.14, 0.11);

page.drawText('SYNTHETIC STATEMENT — INTERFACE DEMO', { x: 60, y: 730, size: 11, font: bold, color: ink });
page.drawText('A black box that does not remove the text', { x: 60, y: 690, size: 22, font: bold, color: ink });
page.drawText('This sample looks redacted in a PDF viewer. The account number underneath is still selectable.', { x: 60, y: 660, size: 10.5, font: regular, color: ink });

const rows = [
  ['Account holder', 'Jane Demo'],
  ['Statement period', 'December 1 – December 20, 2026'],
  ['Account number', '000123456789'],
  ['Routing number', '011000015'],
  ['Email', 'jane.demo@example.com'],
  ['Checking balance', '$4,820.13'],
];
let y = 590;
for (const [label, value] of rows) {
  page.drawText(label, { x: 60, y, size: 11, font: bold, color: ink });
  page.drawText(value, { x: 210, y, size: 11, font: mono, color: ink });
  y -= 28;
}
page.drawRectangle({ x: 200, y: 496, width: 150, height: 22, color: rgb(0.04, 0.06, 0.05) });
page.drawText('The account number above is covered by a black rectangle.', { x: 60, y: 410, size: 11, font: regular, color: ink });
page.drawText('Yet it is still in this file. Copy the text, search for 000123456789, or run this PDF through the checker.', { x: 60, y: 390, size: 11, font: regular, color: ink });
page.drawText('RedactDock rebuilds pages with redactions burned in. Try both files in the checker to see the difference.', { x: 60, y: 360, size: 10, font: regular, color: rgb(0.3, 0.38, 0.34) });
pdf.setTitle('Fake redaction sample');
pdf.setAuthor('RedactDock');
pdf.setSubject('Synthetic document demonstrating that a black rectangle does not remove text');

await writeFile(join(root, 'public', 'sample-fake-redaction.pdf'), await pdf.save());
console.log('Generated public/sample-fake-redaction.pdf');
