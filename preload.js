const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  executeCurl: (options) => ipcRenderer.invoke('execute-curl', options)
});
