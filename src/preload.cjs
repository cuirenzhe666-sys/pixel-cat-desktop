const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pixelCat', {
  getState: () => ipcRenderer.invoke('cat:get'),
  onState: callback => {
    const listener = (_event, data) => callback(data);
    ipcRenderer.on('cat:state', listener);
    return () => ipcRenderer.removeListener('cat:state', listener);
  },
  hit: value => ipcRenderer.send('cat:hit', value),
  dragStart: () => ipcRenderer.invoke('cat:drag-start'),
  dragEnd: () => ipcRenderer.invoke('cat:drag-end'),
  menu: () => ipcRenderer.send('cat:menu'),
  pet: () => ipcRenderer.send('cat:pet'),
  double: () => ipcRenderer.send('cat:double'),
  setPrefs: patch => ipcRenderer.send('cat:prefs', patch),
  setSkin: skin => ipcRenderer.send('cat:skin', skin),
  selectPet: id => ipcRenderer.invoke('cat:select-pet', id),
  addPet: skin => ipcRenderer.invoke('cat:add-pet', skin),
  removePet: id => ipcRenderer.invoke('cat:remove-pet', id),
  getPetArt: () => ipcRenderer.invoke('cat:art'),
  getCatalog: () => ipcRenderer.invoke('cat:catalog'),
  selectPokemon: id => ipcRenderer.invoke('cat:select-pokemon', id)
});
