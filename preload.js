const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
    // File operations
    deleteFile: (filePath) => ipcRenderer.invoke('delete-file', filePath),
    showInFolder: (filePath) => ipcRenderer.invoke('show-in-folder', filePath),
    openExternal: (url) => ipcRenderer.invoke('open-external', url),
    
    // Save/Load operations
    saveGame: (saveData) => ipcRenderer.invoke('save-game', saveData),
    loadGame: () => ipcRenderer.invoke('load-game'),
    importWebSave: (webSaveData) => ipcRenderer.invoke('import-web-save', webSaveData),
    listSaves: () => ipcRenderer.invoke('list-saves'),
    openSavesFolder: () => ipcRenderer.invoke('open-saves-folder'),
    loadSaveFromFile: () => ipcRenderer.invoke('load-save-from-file'),
    
    // System info
    platform: process.platform,
    
    // Utility functions
    isElectron: true
});
