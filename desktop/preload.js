// (2026-12-04) What the web app may ask of this PC app: only the World monitor's place in the window (Wiki > World).
// The monitor (kenny-wong's, http://127.0.0.1:8870) is shown by main.js in a view of its own over that place.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('xifoDesktop', {
  monitor: {
    show: (rect) => ipcRenderer.invoke('monitor:show', rect),
    hide: () => ipcRenderer.invoke('monitor:hide'),
    status: () => ipcRenderer.invoke('monitor:status'),
  },
});
