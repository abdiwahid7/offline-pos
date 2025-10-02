const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Listen for force-logout event
  onForceLogout: (callback) => ipcRenderer.on('force-logout', callback),
  saveSupplierPDF: (buffer, defaultPath) => ipcRenderer.invoke('save-supplier-pdf', { buffer, defaultPath }),
  // Database operations
  query: (sql, params) => ipcRenderer.invoke('db-query', sql, params),
  
  // Dashboard stats
  getDashboardStats: () => ipcRenderer.invoke('get-dashboard-stats'),
  
  // Module-specific data
  getItemsData: () => ipcRenderer.invoke('get-items-data'),
  getCustomersData: () => ipcRenderer.invoke('get-customers-data'),
  getSuppliersData: () => ipcRenderer.invoke('get-suppliers-data'),
  getFinanceData: () => ipcRenderer.invoke('get-finance-data'),
  
  // Navigation (track listeners to prevent leaks)
  _navigateListeners: [],
  onNavigate: function(callback) {
    // Store the callback so we can remove it later
    this._navigateListeners = this._navigateListeners || [];
    this._navigateListeners.push(callback);
    ipcRenderer.on('navigate-to', callback);
  },
  removeNavigateListener: function(callback) {
    this._navigateListeners = this._navigateListeners || [];
    // Remove all matching references
    this._navigateListeners = this._navigateListeners.filter(fn => {
      if (fn === callback) {
        ipcRenderer.removeListener('navigate-to', fn);
        return false;
      }
      return true;
    });
  },
  
  // Platform info
  platform: process.platform,
  
  // Version info
    versions: {
      node: process.versions.node,
      chrome: process.versions.chrome,
      electron: process.versions.electron
    },
  

  // Settings
  getGeneralSettings: () => ipcRenderer.invoke('get-general-settings'),
  saveGeneralSettings: (general) => ipcRenderer.invoke('save-general-settings', general),
  getStoreSettings: () => ipcRenderer.invoke('get-store-settings'),
  saveStoreSettings: (store) => ipcRenderer.invoke('save-store-settings', store),
  updateUserPassword: (data) => ipcRenderer.invoke('update-user-password', data),

  // User management
  registerUser: (userData) => ipcRenderer.invoke('register-user', userData),
  getUsers: () => ipcRenderer.invoke('get-users'),
  updateUser: (userData) => ipcRenderer.invoke('update-user', userData),
  deleteUser: (userId) => ipcRenderer.invoke('delete-user', userId),

  // Notification settings
  getNotificationSettings: () => ipcRenderer.invoke('get-notification-settings'),
  saveNotificationSettings: (notifications) => ipcRenderer.invoke('save-notification-settings', notifications),

  // Printer settings
  listPrinters: () => ipcRenderer.invoke('list-printers'),
  getPrinterSettings: () => ipcRenderer.invoke('get-printer-settings'),
  savePrinterSettings: (printer) => ipcRenderer.invoke('save-printer-settings', printer),
  testPrint: (printerName) => ipcRenderer.invoke('test-print', printerName),

  // Generic invoke for custom IPC calls
  invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
});
