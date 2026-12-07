'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('auraDesktop', Object.freeze({
  isDesktop: true,
  openFiles: () => ipcRenderer.invoke('aura:open-files'),
  saveFile: (request) => ipcRenderer.invoke('aura:save-file', request),
}));
