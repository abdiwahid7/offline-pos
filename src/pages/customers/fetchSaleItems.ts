// Utility to fetch sale items for a given sale ID
// Used for PDF invoice generation in CashSalesList

export type SaleItem = {
  id: number;
  sale_id: number;
  item_name: string;
  quantity: number;
  price: number;
  total: number;
};

export async function fetchSaleItems(saleId: number): Promise<SaleItem[]> {
  if (window.electronAPI && window.electronAPI.query) {
    const rows = await window.electronAPI.query(
      `SELECT si.id, si.sale_id, p.name as item_name, si.quantity, si.unit_price as price, (si.quantity * si.unit_price) as total
       FROM sale_items si
       JOIN products p ON si.product_id = p.id
       WHERE si.sale_id = ?`,
      [saleId]
    );
    return rows || [];
  }
  return [];
}
