// Imprime planos-fase1.html a PDF (A4 apaisado).
// Uso: node imprimir_pdf.js              -> solo PDF
//      node imprimir_pdf.js --png <dir>  -> además, un PNG por lámina para revisión
const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1123, height: 794 } });
  await page.goto('file://' + path.join(__dirname, 'planos-fase1.html'));
  await page.pdf({
    path: path.join(__dirname, 'planos-fase1.pdf'),
    width: '297mm', height: '210mm', printBackground: true,
    margin: { top: 0, bottom: 0, left: 0, right: 0 },
  });
  const i = process.argv.indexOf('--png');
  if (i >= 0) {
    const out = process.argv[i + 1] || __dirname;
    const hojas = await page.$$('.hoja');
    for (let k = 0; k < hojas.length; k++) {
      await hojas[k].screenshot({ path: path.join(out, `lamina-${k + 1}.png`) });
    }
  }
  await browser.close();
  console.log('OK planos-fase1.pdf');
})();
