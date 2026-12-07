'use strict';

const { app, BrowserWindow, dialog, ipcMain, session } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');

const OPEN_EXTENSIONS = [
  'pdf', 'jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'bmp', 'ico', 'tif', 'tiff', 'heic', 'heif',
  'mp4', 'mkv', 'mov', 'mpeg', 'mpg', 'webm', 'mp3', 'wav',
  'xlsx', 'xls', 'csv', 'tsv', 'ods', 'pptx', 'ppt', 'odp',
  'docx', 'doc', 'odt', 'rtf', 'txt', 'md', 'html', 'css', 'js',
  'jsx', 'ts', 'tsx', 'py', 'json', 'xml', 'yaml', 'yml', 'sql',
];

const MIME_TYPES = {
  pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
  webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml', bmp: 'image/bmp',
  ico: 'image/x-icon', mp4: 'video/mp4', mkv: 'video/x-matroska', mov: 'video/quicktime',
  mpeg: 'video/mpeg', mpg: 'video/mpeg', webm: 'video/webm', mp3: 'audio/mpeg',
  wav: 'audio/wav', csv: 'text/csv', tsv: 'text/tab-separated-values', txt: 'text/plain',
  md: 'text/markdown', html: 'text/html', css: 'text/css', js: 'text/javascript',
  json: 'application/json', xml: 'application/xml', yaml: 'text/yaml', yml: 'text/yaml',
};

let mainWindow;

function assertTrustedWindow(event) {
  if (!mainWindow || event.sender !== mainWindow.webContents) {
    throw new Error('This request is not from the Aura Studio window.');
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: 'Aura Studio',
    backgroundColor: '#EDE6DA',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    },
  });

  const entryPath = path.join(app.getAppPath(), 'dist', 'index.html');
  const entryUrl = require('node:url').pathToFileURL(entryPath).href;
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
    if (navigationUrl !== entryUrl) event.preventDefault();
  });
  mainWindow.webContents.on('will-redirect', (event, redirectUrl) => {
    if (redirectUrl !== entryUrl) event.preventDefault();
  });
  mainWindow.on('closed', () => { mainWindow = undefined; });
  void mainWindow.loadFile(entryPath);
}

ipcMain.handle('aura:open-files', async (event) => {
  assertTrustedWindow(event);
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Open files in Aura Studio',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Aura-supported files', extensions: OPEN_EXTENSIONS },
      { name: 'All files', extensions: ['*'] },
    ],
  });
  if (result.canceled) return [];

  return Promise.all(result.filePaths.map(async (filePath) => {
    const [bytes, stats] = await Promise.all([fs.readFile(filePath), fs.stat(filePath)]);
    const name = path.basename(filePath);
    const extension = path.extname(name).slice(1).toLowerCase();
    return {
      name,
      mimeType: MIME_TYPES[extension] || 'application/octet-stream',
      lastModified: stats.mtimeMs,
      bytes: new Uint8Array(bytes),
    };
  }));
});

ipcMain.handle('aura:save-file', async (event, request) => {
  assertTrustedWindow(event);
  if (!request || typeof request.fileName !== 'string' || request.fileName.length > 255 || request.fileName.includes('\0')) {
    throw new Error('The requested file name is invalid.');
  }
  const fileName = path.basename(request.fileName.trim());
  if (!fileName || fileName === '.' || fileName === '..') throw new Error('The requested file name is invalid.');
  if (!request.bytes || !ArrayBuffer.isView(request.bytes) || request.bytes.BYTES_PER_ELEMENT !== 1) {
    throw new Error('The exported file data is invalid.');
  }

  const extension = path.extname(fileName).slice(1).toLowerCase();
  const filters = /^[a-z0-9]{1,12}$/.test(extension)
    ? [{ name: `${extension.toUpperCase()} file`, extensions: [extension] }]
    : undefined;
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Save export from Aura Studio',
    defaultPath: fileName,
    ...(filters ? { filters } : {}),
  });
  if (result.canceled || !result.filePath) return null;

  const view = request.bytes;
  const bytes = Buffer.from(view.buffer, view.byteOffset, view.byteLength);
  await fs.writeFile(result.filePath, bytes);
  return path.basename(result.filePath);
});

app.whenReady().then(() => {
  // The installed desktop build is fully local; deny outbound HTTP(S) and WebSocket requests.
  session.defaultSession.webRequest.onBeforeRequest(
    { urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
    (_details, callback) => callback({ cancel: true }),
  );
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
