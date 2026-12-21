declare module 'html2pdf.js' {
  interface Html2PdfWorker {
    set(options: Record<string, unknown>): Html2PdfWorker;
    from(source: string, type?: 'string' | 'element' | 'canvas' | 'img'): Html2PdfWorker;
    outputPdf(type: 'arraybuffer'): Promise<ArrayBuffer>;
  }
  const html2pdf: () => Html2PdfWorker;
  export default html2pdf;
}
