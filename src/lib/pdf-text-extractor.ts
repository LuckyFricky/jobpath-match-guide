const PDFJS_MODULE_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs";
const PDFJS_WORKER_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";

interface PdfJsTextItem {
  str?: string;
}

interface PdfJsPage {
  getTextContent(): Promise<{ items: PdfJsTextItem[] }>;
}

interface PdfJsDocument {
  numPages: number;
  getPage(pageNumber: number): Promise<PdfJsPage>;
}

interface PdfJsLoadingTask {
  promise: Promise<PdfJsDocument>;
}

interface PdfJsModule {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument(options: { data: Uint8Array }): PdfJsLoadingTask;
}

let pdfJsPromise: Promise<PdfJsModule> | null = null;

async function loadPdfJs(): Promise<PdfJsModule> {
  if (!pdfJsPromise) {
    pdfJsPromise = import(/* @vite-ignore */ PDFJS_MODULE_URL)
      .then((module) => {
        const pdfJs = module as PdfJsModule;
        pdfJs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
        return pdfJs;
      })
      .catch((error) => {
        pdfJsPromise = null;
        throw error;
      });
  }
  return pdfJsPromise;
}

/**
 * Extracts selectable text from a regular PDF in the browser.
 * Scanned/image-only PDFs are intentionally unsupported (no OCR).
 */
export async function extractTextFromPdf(file: File): Promise<string> {
  const pdfJs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const document = await pdfJs.getDocument({ data }).promise;

  if (document.numPages > 50) {
    throw new Error("В PDF больше 50 страниц. Загрузите сокращённую версию резюме.");
  }

  const pages: string[] = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => typeof item.str === "string" ? item.str : "")
      .filter(Boolean)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    if (pageText) pages.push(pageText);
  }

  const text = pages.join("\n\n").trim();
  if (!text) {
    throw new Error("В PDF не найден текст. Возможно, это скан или изображение: такие файлы без OCR пока не поддерживаются.");
  }

  return text;
}
