const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  executeCurl: (options) => ipcRenderer.invoke('execute-curl', options),
  getSavedRequests: () => ipcRenderer.invoke('get-saved-requests'),
  saveRequest: (request) => ipcRenderer.invoke('save-request', request),
  deleteRequest: (id) => ipcRenderer.invoke('delete-request', id),
  updateRequest: (id, request) => ipcRenderer.invoke('update-request', { id, request })
});
