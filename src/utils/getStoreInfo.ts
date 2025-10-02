// Utility to get store info from settings (DB via electronAPI)
export type StoreInfo = {
  name: string;
  address: string;
  phone: string;
  email?: string;
  taxRate?: number;
  currency?: string;
  receiptFooter?: string;
};

export async function getStoreInfo(): Promise<StoreInfo> {
  if (window.electronAPI?.getStoreSettings) {
    const store = await window.electronAPI.getStoreSettings();
    return store || {};
  }
  return {
    name: "",
    address: "",
    phone: "",
  };
}
