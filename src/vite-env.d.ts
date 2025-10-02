/// <reference types="vite/client" />

interface Window {
  electronAPI: {
    saveSupplierPDF: (buffer: any, defaultPath: string) => Promise<any>;
    query: (sql: string, params?: any[]) => Promise<any>;
    getDashboardStats: () => Promise<any>;
    getItemsData: () => Promise<any>;
    getCustomersData: () => Promise<any>;
    getSuppliersData: () => Promise<any>;
    getFinanceData: () => Promise<any>;
    onNavigate: (callback: (event: any, route: string) => void) => void;
    removeNavigateListener: (callback: (event: any, route: string) => void) => void;
    platform: string;
    versions: {
      node: string;
      chrome: string;
      electron: string;
    };
    getGeneralSettings: () => Promise<any>;
    saveGeneralSettings: (general: any) => Promise<any>;
    getStoreSettings: () => Promise<any>;
    saveStoreSettings: (store: any) => Promise<any>;
    updateUserPassword: (data: any) => Promise<any>;
  invoke: (channel: string, ...args: any[]) => Promise<any>;
  onForceLogout: (callback: () => void) => void;
  registerUser: (userData: { username: string; password: string; name: string; role: string }) => Promise<any>;
  };
}
