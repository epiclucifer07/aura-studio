import type { jsPDF as JsPDF } from 'jspdf';
import type { LocalFile } from './filetypes';

export type ExportFormat = 'original' | 'pdf' | 'png' | 'jpg' | 'txt' | 'md' | 'html' | 'csv' | 'tsv';
export interface ExportOption { format: ExportFormat; label: string; detail: string }

const labels: Record<ExportFormat, string> = {
  original: 'Original file', pdf: 'PDF document', png: 'PNG image', jpg: 'JPEG image',
  txt: 'Plain text (.txt)', md: 'Markdown (.md)', html: 'HTML page', csv: 'CSV table (.csv)', tsv: 'TSV table (.tsv)',
};

export function getExportOptions(file: LocalFile): ExportOption[] {
  const formats: ExportFormat[] = file.preview === 'image'
    ? ['pdf', 'png', 'jpg', 'original']
    : file.preview === 'text' && ['csv', 'tsv'].includes(file.ext)
      ? ['pdf', 'csv', 'tsv', 'txt', 'original']
      : file.preview === 'text'
        ? ['pdf', 'txt', 'md', 'html', 'original']
        : ['original'];
  return formats.map((format) => ({
    format,
    label: file.preview === 'pdf' && format === 'original' ? 'PDF file' : labels[format],
    detail: format === 'original'
      ? 'Save unchanged; no conversion'
      : format === 'pdf'
        ? file.preview === 'image' ? 'Create a one-page PDF from this image' : 'Create a paginated PDF from this text'
        : format === 'png' || format === 'jpg'
          ? 'Convert this image locally'
          : format === 'csv' || format === 'tsv'
            ? 'Convert the table delimiter locally'
            : 'Export text locally',
  }));
}

export async function exportLocalFile(file: LocalFile, format: ExportFormat): Promise<string | null> {
  const base = file.name.replace(/\.[^.]+$/, '') || file.name;
  if (format === 'original') {
    return saveBlob(file.file, file.name);
  }

  if (format === 'png' || format === 'jpg') {
    if (file.preview !== 'image') throw new Error('This file is not a browser-renderable image.');
    const canvas = await imageCanvas(file.file, format === 'jpg');
    const blob = await canvasBlob(canvas, format === 'png' ? 'image/png' : 'image/jpeg', format === 'jpg' ? 0.92 : undefined);
    const name = `${base}.${format === 'jpg' ? 'jpg' : 'png'}`;
    return saveBlob(blob, name);
  }

  if (format === 'pdf') {
    const doc = file.preview === 'image' ? await imagePdf(file.file) : await textPdf(file);
    const name = `${base}.pdf`;
    return saveBlob(doc.output('blob'), name);
  }

  if (file.preview !== 'text') throw new Error('Text conversion is not available for this format.');
  const text = await readText(file);
  let output = text;
  let mime = 'text/plain;charset=utf-8';
  let extension = format;
  if (format === 'csv' || format === 'tsv') {
    const sourceDelimiter = file.ext === 'tsv' ? '\t' : ',';
    const targetDelimiter = format === 'tsv' ? '\t' : ',';
    output = serializeDelimited(parseDelimited(text, sourceDelimiter), targetDelimiter);
    mime = format === 'csv' ? 'text/csv;charset=utf-8' : 'text/tab-separated-values;charset=utf-8';
  } else if (format === 'html') {
    output = `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(base)}</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:860px;margin:48px auto;padding:0 24px;color:#3E2A1E;background:#EDE6DA}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#FBF8F2;padding:24px;border-radius:14px}</style></head><body><pre>${escapeHtml(text)}</pre></body></html>`;
    mime = 'text/html;charset=utf-8';
    extension = 'html';
  }
  const name = `${base}.${extension}`;
  return saveBlob(new Blob([output], { type: mime }), name);
}

async function saveBlob(blob: Blob, filename: string): Promise<string | null> {
  if (window.auraDesktop) {
    return window.auraDesktop.saveFile({
      fileName: filename,
      bytes: new Uint8Array(await blob.arrayBuffer()),
    });
  }
  download(blob, filename);
  return filename;
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function readText(file: LocalFile): Promise<string> {
  if (file.size > 10_000_000) throw new Error('Text export is limited to 10 MB in this prototype. Download the original file for larger items.');
  return file.text ?? file.file.text();
}

async function imageCanvas(file: File, useJpegBackground: boolean): Promise<HTMLCanvasElement> {
  if (!('createImageBitmap' in window)) throw new Error('This browser does not support local image conversion.');
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error('The browser could not decode this image format. Download the original file instead.'); }
  const maxEdge = 5000;
  const scale = Math.min(1, maxEdge / bitmap.width, maxEdge / bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) { bitmap.close(); throw new Error('Image conversion could not start in this browser.'); }
  if (useJpegBackground) { context.fillStyle = '#EDE6DA'; context.fillRect(0, 0, canvas.width, canvas.height); }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('The browser could not create the exported image.')), type, quality));
}

async function imagePdf(file: File): Promise<JsPDF> {
  const { jsPDF } = await import('jspdf');
  const canvas = await imageCanvas(file, false);
  const landscape = canvas.width > canvas.height;
  const doc = new jsPDF({ orientation: landscape ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const margin = 28;
  const scale = Math.min((width - margin * 2) / canvas.width, (height - margin * 2) / canvas.height);
  const drawWidth = canvas.width * scale;
  const drawHeight = canvas.height * scale;
  const data = canvas.toDataURL('image/png');
  doc.addImage(data, 'PNG', (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
  return doc;
}

async function textPdf(file: LocalFile): Promise<JsPDF> {
  const raw = await readText(file);
  const text = file.ext === 'html' && typeof DOMParser !== 'undefined'
    ? new DOMParser().parseFromString(raw, 'text/html').body.innerText
    : raw;
  if (/[^\u0000-\u00ff]/.test(text)) throw new Error('PDF export currently supports basic Latin text. Download the original for scripts that need an embedded font.');
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  doc.setFont('courier', 'normal');
  doc.setFontSize(10);
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const lineHeight = 14;
  let y = margin;
  const lines = doc.splitTextToSize(text || '(empty file)', pageWidth - margin * 2);
  for (const line of lines) {
    if (y > pageHeight - margin) { doc.addPage(); y = margin; }
    doc.text(line, margin, y);
    y += lineHeight;
  }
  return doc;
}

function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { value += '"'; i += 1; }
      else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      row.push(value); value = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      row.push(value); rows.push(row); row = []; value = '';
    } else value += char;
  }
  if (value.length || row.length || !rows.length) { row.push(value); rows.push(row); }
  return rows;
}

function serializeDelimited(rows: string[][], delimiter: string): string {
  return rows.map((row) => row.map((cell) => {
    const value = cell ?? '';
    return value.includes(delimiter) || /["\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  }).join(delimiter)).join('\r\n');
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character);
}
