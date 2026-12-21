const pdfPageSize: [number, number] = [215, 330];

function collectPrintStyles() {
  return Array.from(document.styleSheets)
    .flatMap((sheet) => {
      try {
        return Array.from(sheet.cssRules);
      } catch {
        return [];
      }
    })
    .flatMap((rule) => (rule instanceof CSSMediaRule && rule.media.mediaText.includes('print') ? Array.from(rule.cssRules).map((inner) => inner.cssText) : []))
    .join('\n');
}

export async function createRaporPdfBytes(html: string): Promise<Uint8Array> {
  const { default: html2pdf } = await import('html2pdf.js');
  const pdfBuffer = await html2pdf()
    .set({
      margin: [12, 12, 12, 12],
      image: { type: 'jpeg', quality: 0.85 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        onclone: (clonedDocument: Document) => {
          const style = clonedDocument.createElement('style');
          style.textContent = collectPrintStyles();
          clonedDocument.head.appendChild(style);
        },
      },
      jsPDF: { unit: 'mm', format: pdfPageSize, orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'], before: '.rapor-doc + .rapor-doc' },
    })
    .from(html, 'string')
    .outputPdf('arraybuffer');
  return new Uint8Array(pdfBuffer);
}
