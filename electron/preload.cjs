'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('algDesktop', {
  isElectron: true,
  platform: process.platform,
  arch: process.arch,
  appVersion: '3.0.0',

  getFullscreen: () => ipcRenderer.invoke('alg:getFullscreen'),
  toggleFullscreen: () => ipcRenderer.invoke('alg:toggleFullscreen'),
  onFullscreenChange: (callback) => {
    const listener = (_event, active) => callback(active);
    ipcRenderer.on('alg:fullscreenChanged', listener);
    return () => ipcRenderer.removeListener('alg:fullscreenChanged', listener);
  },

  checkFastEngine: () => ipcRenderer.invoke('alg:checkFastEngine'),

  getPrinters: () => ipcRenderer.invoke('alg:getPrinters'),

  printPdf: (request) => ipcRenderer.invoke('alg:printPdf', request),

  getSpoolerJobs: (printerName) =>
    ipcRenderer.invoke('alg:getSpoolerJobs', printerName),

  cancelPrintJob: (printerName, windowsJobId, documentToken) =>
    ipcRenderer.invoke('alg:cancelPrintJob', {
      printerName,
      windowsJobId,
      documentToken,
    }),

  openPrinterProperties: (printerName) =>
    ipcRenderer.invoke('alg:openPrinterProperties', printerName),

  openPrintQueueWindow: (printerName) =>
    ipcRenderer.invoke('alg:openPrintQueueWindow', printerName),

  openPdfExternal: (fileName, pdfBase64) =>
    ipcRenderer.invoke('alg:openPdfExternal', { fileName, pdfBase64 }),

  savePdfDialog: (defaultName, pdfBase64) =>
    ipcRenderer.invoke('alg:savePdfDialog', { defaultName, pdfBase64 }),
});
