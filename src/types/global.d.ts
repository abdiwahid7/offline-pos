// Extend the Window interface for custom electronAPI properties
interface Window {
  electronAPI: {
    saveSupplierPDF: (buffer: any, defaultPath: string) => Promise<any>;
    query: (sql: string, params?: any[]) => Promise<any>;
    getDashboardStats: () => Promise<any>;
    getItemsData: () => Promise<any>;
    getCustomersData: () => Promise<any>;
    getSuppliersData: () => Promise<any>;
    getFinanceData: () => Promise<any>;
    onNavigate: (callback: (...args: any[]) => void) => void;
    removeNavigateListener: (callback: (...args: any[]) => void) => void;
    platform: string;
    versions: { node: string; chrome: string; electron: string };
    getGeneralSettings: () => Promise<any>;
    saveGeneralSettings: (general: any) => Promise<any>;
    getStoreSettings: () => Promise<any>;
    saveStoreSettings: (store: any) => Promise<any>;
    updateUserPassword: (data: any) => Promise<any>;
    getNotificationSettings: () => Promise<any>;
    saveNotificationSettings: (notifications: any) => Promise<any>;
    listPrinters: () => Promise<any[]>;
    getPrinterSettings: () => Promise<any>;
    savePrinterSettings: (printer: any) => Promise<any>;
    testPrint: (printerName: string) => Promise<any>;
    invoke: (channel: string, ...args: any[]) => Promise<any>;
    // User management methods
    registerUser: (userData: { username: string; password: string; name: string; role: string; email?: string; department?: string; status?: string; invite_pending?: number }) => Promise<any>;
    getUsers: () => Promise<any>;
    updateUser: (userData: { id: number; username: string; name: string; role: string; email?: string; department?: string; status?: string; invite_pending?: number }) => Promise<any>;
    deleteUser: (userId: number) => Promise<any>;
    updateUserStatus: (userData: { id: number; status: string }) => Promise<any>;
  };
}
