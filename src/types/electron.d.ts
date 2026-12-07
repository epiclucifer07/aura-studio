export interface AuraDesktopFile {
  name: string;
  mimeType: string;
  lastModified: number;
  bytes: Uint8Array;
}

export interface AuraDesktopBridge {
  readonly isDesktop: true;
  openFiles(): Promise<AuraDesktopFile[]>;
  saveFile(request: { fileName: string; bytes: Uint8Array }): Promise<string | null>;
}

declare global {
  interface Window {
    auraDesktop?: AuraDesktopBridge;
  }
}

export {};
