import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import geistVariableUrl from "../../../src/assets/fonts/Geist-Variable.ttf?url";
import geistMonoVariableUrl from "../../../src/assets/fonts/GeistMono-Variable.ttf?url";

export type ExportFilter = {
  label: string;
  value: string;
};

export type CsvExportMetadata = {
  filters: ExportFilter[];
  sortLabel: string;
  customSort: boolean;
};

export type PdfReportOptions = {
  fileName: string;
  title: string;
  subtitle: string;
  columns: string[];
  rows: Array<Array<string | number>>;
  filters: ExportFilter[];
  sortLabel: string;
  customSort: boolean;
  resultLabel: string;
  /** Zero-based table column indexes that should use Geist Mono. */
  monoColumnIndices?: number[];
};

const REPORT_FONTS = {
  regular: "Geist-Variable.ttf",
  mono: "GeistMono-Variable.ttf",
} as const;

const REPORT_FONT_URLS: Record<string, string> = {
  [REPORT_FONTS.regular]: geistVariableUrl,
  [REPORT_FONTS.mono]: geistMonoVariableUrl,
};

const fontBase64Cache = new Map<string, Promise<string>>();

function quoteCsv(value: unknown): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export function downloadCsvFile(
  fileName: string,
  columns: string[],
  rows: unknown[][],
  metadata?: CsvExportMetadata,
): void {
  const metadataLines = metadata
    ? [
        ["Filtres appliqués", metadata.filters.length > 0
          ? metadata.filters.map((filter) => `${filter.label} : ${filter.value}`).join(" | ")
          : "Aucun filtre actif"],
        [metadata.customSort ? "Tri appliqué" : "Tri par défaut", metadata.sortLabel],
        [],
      ]
    : [];
  const paddedMetadataLines = metadataLines.map((row) => [
    ...row,
    ...Array.from({ length: Math.max(0, columns.length - row.length) }, () => ""),
  ]);
  const lines = [
    ...paddedMetadataLines.map((row) => row.map(quoteCsv).join(";")),
    columns.map(quoteCsv).join(";"),
    ...rows.map((row) => row.map(quoteCsv).join(";")),
  ];
  const csv = `\uFEFF${lines.join("\r\n")}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatGeneratedAt(date: Date): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(date);
}

function arrayBufferToBinaryString(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  const chunks: string[] = [];

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    chunks.push(
      String.fromCharCode(...bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length))),
    );
  }

  return chunks.join("");
}

/**
 * jsPDF's addFileToVFS expects base64-encoded font data, not a raw binary
 * string. Convert the fetched TTF bytes to a binary string first, then base64.
 */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  return window.btoa(arrayBufferToBinaryString(buffer));
}

function loadFontBase64(fileName: string): Promise<string> {
  const url = REPORT_FONT_URLS[fileName];
  if (!url) {
    return Promise.reject(new Error(`Police PDF inconnue : ${fileName}.`));
  }

  const cached = fontBase64Cache.get(url);
  if (cached) return cached;

  const fontPromise = fetch(url).then(async (response) => {
    if (!response.ok) {
      throw new Error(
        `Police ${fileName} introuvable. Vérifiez le fichier dans src/assets/fonts/.`,
      );
    }

    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0) {
      throw new Error(`Le fichier de police ${fileName} est vide.`);
    }

    return arrayBufferToBase64(buffer);
  }).catch((error: unknown) => {
    // Do not keep a rejected promise in the cache: a later retry can succeed.
    fontBase64Cache.delete(url);
    throw error;
  });

  fontBase64Cache.set(url, fontPromise);
  return fontPromise;
}

async function registerReportFonts(doc: jsPDF): Promise<void> {
  const [geist, geistMono] = await Promise.all([
    loadFontBase64(REPORT_FONTS.regular),
    loadFontBase64(REPORT_FONTS.mono),
  ]);

  // addFileToVFS requires base64, which loadFontBase64 now returns.
  doc.addFileToVFS(REPORT_FONTS.regular, geist);
  doc.addFont(REPORT_FONTS.regular, "Geist", "normal");
  // Register the variable face for the bold style too, so jsPDF never falls
  // back to a built-in font for headings. The variable TTF is embedded once.
  doc.addFont(REPORT_FONTS.regular, "Geist", "bold");

  doc.addFileToVFS(REPORT_FONTS.mono, geistMono);
  doc.addFont(REPORT_FONTS.mono, "GeistMono", "normal");
}

function drawFirstPageHeader(
  doc: jsPDF,
  options: PdfReportOptions,
  generatedAt: string,
  margin: number,
  contentWidth: number,
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const centerX = pageWidth / 2;

  doc.setFont("Geist", "bold");
  doc.setFontSize(19);
  doc.setTextColor(15, 15, 15);
  const titleTextOptions = {
    align: "center" as const,
    maxWidth: contentWidth,
  };
  // The variable TTF is registered as Geist bold above. A tiny, symmetric
  // overprint reinforces the weight in jsPDF, which does not expose a variable
  // font-axis setting for the embedded face.
  doc.text(options.title, centerX - 0.06, 15, titleTextOptions);
  doc.text(options.title, centerX + 0.06, 15, titleTextOptions);

  doc.setFont("Geist", "normal");
  doc.setFontSize(10);
  doc.setTextColor(75, 75, 75);
  doc.text(options.subtitle, centerX, 22, {
    align: "center",
    maxWidth: contentWidth,
  });

  doc.setFontSize(8);
  doc.setTextColor(110, 110, 110);
  doc.text(`Exporté le ${generatedAt}`, centerX, 28, { align: "center" });

  doc.setDrawColor(185, 185, 185);
  doc.setLineWidth(0.25);
  doc.line(margin, 33, pageWidth - margin, 33);

  const filterSummary = options.filters.length > 0
    ? options.filters.map((filter) => `${filter.label} : ${filter.value}`).join("  ·  ")
    : "Aucun filtre actif";
  const sortSummary = options.customSort
    ? options.sortLabel
    : `${options.sortLabel} (par défaut)`;
  const scopeText = [
    `Filtres : ${filterSummary}`,
    `Tri : ${sortSummary}`,
    options.resultLabel,
  ].join("     ·     ");

  doc.setFont("Geist", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(45, 45, 45);
  const scopeLines = doc.splitTextToSize(scopeText, contentWidth - 8) as string[];
  const scopeLineHeight = 4.2;
  const scopeY = 37;
  const scopeHeight = Math.max(12, scopeLines.length * scopeLineHeight + 6);

  doc.setFillColor(249, 249, 249);
  doc.setDrawColor(215, 215, 215);
  doc.setLineWidth(0.2);
  doc.roundedRect(margin, scopeY, contentWidth, scopeHeight, 1.5, 1.5, "FD");
  doc.text(scopeLines, margin + 4, scopeY + 6);

  return scopeY + scopeHeight + 5;
}

function drawContinuationHeader(doc: jsPDF, options: PdfReportOptions, margin: number): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const centerX = pageWidth / 2;

  doc.setFont("Geist", "bold");
  doc.setFontSize(9);
  doc.setTextColor(25, 25, 25);
  doc.text(options.title, centerX, 8, { align: "center" });

  doc.setFont("Geist", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 100, 100);
  doc.text(options.subtitle, centerX, 12.5, { align: "center" });

  doc.setDrawColor(195, 195, 195);
  doc.setLineWidth(0.2);
  doc.line(margin, 16, pageWidth - margin, 16);
}

export async function downloadPdfReport(options: PdfReportOptions): Promise<void> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  await registerReportFonts(doc);

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 13;
  const contentWidth = pageWidth - margin * 2;
  const generatedAt = formatGeneratedAt(new Date());
  const firstTableY = drawFirstPageHeader(
    doc,
    options,
    generatedAt,
    margin,
    contentWidth,
  );

  const head = [options.columns];
  const body = options.rows.map((row) => row.map((value) => String(value ?? "")));
  const monoColumns = new Set(options.monoColumnIndices ?? []);

  autoTable(doc, {
    head,
    body,
    startY: firstTableY,
    theme: "grid",
    margin: { top: 21, right: margin, bottom: 17, left: margin },
    styles: {
      font: "Geist",
      fontStyle: "normal",
      fontSize: options.columns.length > 8 ? 6.7 : 8,
      cellPadding: options.columns.length > 8 ? 1.7 : 2.2,
      overflow: "linebreak",
      valign: "middle",
      textColor: [30, 30, 30],
      lineColor: [205, 205, 205],
      lineWidth: 0.15,
    },
    headStyles: {
      fillColor: [235, 235, 235],
      textColor: [20, 20, 20],
      font: "Geist",
      fontStyle: "bold",
      fontSize: options.columns.length > 8 ? 6.7 : 7.5,
      cellPadding: 2.5,
      lineColor: [185, 185, 185],
    },
    alternateRowStyles: {
      fillColor: [249, 249, 249],
    },
    bodyStyles: {
      minCellHeight: 7,
    },
    didParseCell: (data) => {
      if (data.section === "body" && monoColumns.has(data.column.index)) {
        data.cell.styles.font = "GeistMono";
        data.cell.styles.fontStyle = "normal";
      }
    },
    rowPageBreak: "avoid",
    showHead: "everyPage",
    didDrawPage: (data) => {
      if (data.pageNumber > 1) {
        drawContinuationHeader(doc, options, margin);
      }

      // jsPDF-AutoTable draws square cell borders. Add a subtle rounded outer
      // frame around each page segment so the table has visibly rounded
      // corners while retaining its normal internal grid.
      const tableTopY = data.pageNumber === 1 ? firstTableY : 21;
      const cursorY = data.cursor?.y;

      // AutoTable's cursor can be null in its hook type. Only draw the rounded
      // outline when the table's actual bottom coordinate is available.
      if (typeof cursorY === "number" && Number.isFinite(cursorY)) {
        const tableBottomY = Math.min(cursorY, pageHeight - 17);
        const tableSegmentHeight = Math.max(1, tableBottomY - tableTopY);
        doc.setDrawColor(175, 175, 175);
        doc.setLineWidth(0.35);
        doc.roundedRect(
          margin,
          tableTopY,
          contentWidth,
          tableSegmentHeight,
          1.8,
          1.8,
          "S",
        );
      }

      doc.setDrawColor(205, 205, 205);
      doc.setLineWidth(0.2);
      doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
      doc.setFont("Geist", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(115, 115, 115);
      doc.text(`PressStock · Exporté le ${generatedAt}`, margin, pageHeight - 7);
      doc.text(`Page ${data.pageNumber}`, pageWidth - margin, pageHeight - 7, {
        align: "right",
      });
    },
  });

  doc.save(options.fileName);
}
