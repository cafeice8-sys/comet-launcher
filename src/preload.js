// สะพานเชื่อมหน้าจอกับโปรเซสหลัก (หน้าจอเข้าถึงได้เฉพาะคำสั่งในนี้)
const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('comet', {
  loadPack: () => ipcRenderer.invoke('pack:load'),
  refreshPack: () => ipcRenderer.invoke('pack:refresh'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (patch) => ipcRenderer.invoke('settings:save', patch),
  gfxState: () => ipcRenderer.invoke('gfx:state'),
  setOptional: (key, on) => ipcRenderer.invoke('mods:setOptional', key, on),
  authStatus: () => ipcRenderer.invoke('auth:status'),
  login: () => ipcRenderer.invoke('auth:login'),
  logout: () => ipcRenderer.invoke('auth:logout'),
  discord: {
    status: () => ipcRenderer.invoke('discord:status'),
    login: () => ipcRenderer.invoke('discord:login'),
    logout: () => ipcRenderer.invoke('discord:logout')
  },
  skin: {
    get: () => ipcRenderer.invoke('skin:get'),
    set: (data, name, slim) => ipcRenderer.invoke('skin:set', { data, name, slim }),
    setModel: (slim) => ipcRenderer.invoke('skin:setModel', slim)
  },
  figura: {
    list: () => ipcRenderer.invoke('figura:list'),
    read: (rel) => ipcRenderer.invoke('figura:read', rel),
    import: (name, data) => ipcRenderer.invoke('figura:import', name, data),
    bind: (rel) => ipcRenderer.invoke('figura:bind', rel)
  },
  profiles: {
    state: () => ipcRenderer.invoke('prof:state'),
    versions: () => ipcRenderer.invoke('prof:versions'),
    select: (id) => ipcRenderer.invoke('prof:select', id),
    create: (input) => ipcRenderer.invoke('prof:create', input),
    edit: (id, input) => ipcRenderer.invoke('prof:edit', id, input),
    remove: (id) => ipcRenderer.invoke('prof:remove', id),
    addFiles: (id, files) => ipcRenderer.invoke('prof:add', id, [...files].map(f => webUtils.getPathForFile(f)).filter(Boolean)),
    pick: (id) => ipcRenderer.invoke('prof:pick', id),
    toggle: (id, file, on) => ipcRenderer.invoke('prof:toggle', id, file, on),
    deleteMod: (id, file) => ipcRenderer.invoke('prof:deleteMod', id, file),
    openFolder: (id) => ipcRenderer.invoke('prof:folder', id)
  },
  launch: () => ipcRenderer.invoke('game:launch'),
  reset: () => ipcRenderer.invoke('game:reset'),
  repair: () => ipcRenderer.invoke('game:repair'),
  openGameFolder: () => ipcRenderer.invoke('open:gameFolder'),
  ask: (q) => ipcRenderer.invoke('ask', q),
  openLogs: () => ipcRenderer.invoke('open:logs'),
  openExternal: (url) => ipcRenderer.invoke('open:external', url),
  appInfo: () => ipcRenderer.invoke('app:info'),
  updateState: () => ipcRenderer.invoke('app:updateState'),
  installUpdate: () => ipcRenderer.invoke('app:installUpdate'),
  onUpdate: (cb) => ipcRenderer.on('app:update', (_e, d) => cb(d)),
  admin: {
    status: () => ipcRenderer.invoke('admin:status'),
    login: (token) => ipcRenderer.invoke('admin:login', token),
    logout: () => ipcRenderer.invoke('admin:logout'),
    load: () => ipcRenderer.invoke('admin:load'),
    publish: (payload) => ipcRenderer.invoke('admin:publish', payload),
    unzip: (name, data) => ipcRenderer.invoke('admin:unzip', name, data),
    lookupPlayer: (name) => ipcRenderer.invoke('admin:lookupPlayer', name),
    onProgress: (cb) => ipcRenderer.on('admin:progress', (_e, d) => cb(d))
  },
  onProgress: (cb) => ipcRenderer.on('launch:progress', (_e, d) => cb(d)),
  onGameState: (cb) => ipcRenderer.on('game:state', (_e, d) => cb(d)),
  onLaunchFailed: (cb) => ipcRenderer.on('launch:failed', (_e, d) => cb(d))
});
