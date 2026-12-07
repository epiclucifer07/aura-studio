export type Area = 'Documents' | 'Sheets' | 'Slides' | 'PDF' | 'Photos' | 'Video' | 'Audio' | 'Code' | 'Files';

export type PreviewKind = 'image' | 'video' | 'audio' | 'pdf' | 'text' | 'unsupported';

export interface LocalFile {
  id: string;
  file: File;
  name: string;
  ext: string;
  size: number;
  modified: number;
  area: Area;
  preview: PreviewKind;
  objectUrl?: string;
  text?: string;
  pinned: boolean;
  dirty: boolean;
}

const extOf = (name: string) => name.split('.').pop()?.toLowerCase() ?? '';
const imageExts = new Set(['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'bmp', 'tif', 'tiff', 'ico', 'heic', 'heif']);
const videoExts = new Set(['mp4', 'mkv', 'mov', 'mpeg', 'mpg', 'webm']);
const audioExts = new Set(['mp3', 'wav']);
const sheetExts = new Set(['xlsx', 'xls', 'csv', 'tsv', 'ods']);
const slideExts = new Set(['pptx', 'ppt', 'odp']);
const textExts = new Set(['txt', 'md', 'rtf', 'html', 'css', 'js', 'jsx', 'ts', 'tsx', 'py', 'json', 'xml', 'yaml', 'yml', 'sql', 'svg', 'csv', 'tsv']);
const codeExts = new Set(['html', 'css', 'js', 'jsx', 'ts', 'tsx', 'py', 'json', 'xml', 'yaml', 'yml', 'sql']);

export function classifyFile(file: File): Omit<LocalFile, 'id' | 'file' | 'name' | 'size' | 'modified' | 'pinned' | 'dirty'> & { name: string; ext: string; area: Area; preview: PreviewKind } {
  const ext = extOf(file.name);
  let area: Area = 'Files';
  let preview: PreviewKind = 'unsupported';

  if (ext === 'pdf' || file.type === 'application/pdf') {
    area = 'PDF';
    preview = 'pdf';
  } else if (imageExts.has(ext) || file.type.startsWith('image/')) {
    area = 'Photos';
    preview = ['heic', 'heif', 'tif', 'tiff'].includes(ext) ? 'unsupported' : 'image';
  } else if (videoExts.has(ext) || file.type.startsWith('video/')) {
    area = 'Video';
    preview = 'video';
  } else if (audioExts.has(ext)) {
    area = 'Audio';
    preview = 'audio';
  } else if (['mp3', 'wav'].includes(ext) || file.type.startsWith('audio/')) {
    area = 'Audio';
    preview = 'unsupported';
  } else if (sheetExts.has(ext)) {
    area = 'Sheets';
    preview = ['csv', 'tsv'].includes(ext) ? 'text' : 'unsupported';
  } else if (slideExts.has(ext)) {
    area = 'Slides';
  } else if (['docx', 'doc', 'odt', 'rtf', 'txt', 'md'].includes(ext)) {
    area = 'Documents';
    preview = textExts.has(ext) ? 'text' : 'unsupported';
  } else if (codeExts.has(ext)) {
    area = 'Code';
    preview = 'text';
  }

  return { name: file.name, ext, area, preview };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDate(timestamp: number): string {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(timestamp);
}
