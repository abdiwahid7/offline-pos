// Utility to load shop info from shopInfo.json
export type ShopInfo = {
  name: string;
  address: string;
  phone: string;
  location: string;
};

export async function getShopInfo(): Promise<ShopInfo> {
  // In Electron, use window.electronAPI to read file
  if (window.electronAPI && window.electronAPI.readFile) {
    const data = await window.electronAPI.readFile('shopInfo.json');
    return JSON.parse(data);
  }
  // Fallback for dev: fetch from public folder
  const resp = await fetch('/shopInfo.json');
  return await resp.json();
}
