import React, { useEffect, useState } from "react";
import { getStoreInfo, StoreInfo } from "../utils/getStoreInfo";

export interface ReceiptProps {
  invoiceNumber: string;
  date: string;
  time: string;
  items: Array<{
    sku: string;
    name: string;
    quantity: number;
    price: number;
    total: number;
  }>;
  total: number;
  paid: number;
  change: number;
  tax?: number;
  taxRate?: number;
  currency?: string;
  customerName?: string;
  storeName?: string;
  storeAddress?: string;
  storePhone?: string;
  storeEmail?: string;
  subtotal?: number;
  discountPercent?: number;
  discountAmount?: number;
}

const Receipt: React.FC<ReceiptProps> = ({
  invoiceNumber,
  date,
  time,
  items,
  total,
  paid,
  change,
  tax,
  taxRate,
  currency,
  customerName,
  storeName,
  storeAddress,
  storePhone,
  storeEmail,
}) => {
  const [storeInfo, setStoreInfo] = useState<StoreInfo>({
    name: "",
    address: "",
    phone: "",
    email: "",
    taxRate: 0,
    currency: "KES",
  });

  useEffect(() => {
    // Only fetch if not all store props provided
    if (!storeName || !storeAddress || !storePhone) {
      getStoreInfo().then(setStoreInfo);
    }
  }, [storeName, storeAddress, storePhone]);

  const name = storeName || storeInfo.name || "RECEIPT";
  const address = storeAddress || storeInfo.address;
  const phone = storePhone || storeInfo.phone;
  const email = storeEmail || storeInfo.email;
  const currencySymbol =
    (typeof currency === "string" && currency) || storeInfo.currency || "KES";
  const receiptFooter =
    storeInfo.receiptFooter || "Thank you for your purchase!";
  const effectiveTaxRate =
    typeof taxRate === "number" ? taxRate : storeInfo.taxRate || 0;
  const taxAmount =
    typeof tax === "number" ? tax : total * (effectiveTaxRate / 100);
  const totalWithTax = total + taxAmount;

  return (
    <div
      style={{
        width: 340,
        fontFamily: "Segoe UI, Arial, sans-serif",
        background: "#fff",
        padding: 20,
        borderRadius: 12,
        boxShadow: "0 2px 12px rgba(0,0,0,0.08)",
        margin: "0 auto",
        border: "1px solid #e5e7eb",
      }}
    >
      {/* Logo or Icon */}
      <div style={{ textAlign: "center", marginBottom: 8 }}>
        <div
          style={{
            fontSize: 32,
            color: "#2563eb",
            fontWeight: 700,
            letterSpacing: 2,
          }}
        >
          <span role="img" aria-label="store">
            🛒
          </span>
        </div>
      </div>
      {/* Store Info */}
      <h2
        style={{
          textAlign: "center",
          marginBottom: 2,
          fontWeight: 700,
          fontSize: 20,
          color: "#2563eb",
          letterSpacing: 1,
        }}
      >
        {name}
      </h2>
      <div
        style={{
          fontSize: 12,
          textAlign: "center",
          marginBottom: 8,
          color: "#374151",
        }}
      >
        {address && <div>{address}</div>}
        {phone && <div>Tel: {phone}</div>}
        {email && <div>{email}</div>}
      </div>
      <hr
        style={{
          border: "none",
          borderTop: "1px dashed #d1d5db",
          margin: "10px 0",
        }}
      />
      {/* Invoice Info */}
      <div
        style={{
          fontSize: 13,
          marginBottom: 8,
          color: "#111827",
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <div>
          Invoice: <b>{invoiceNumber}</b>
        </div>
        <div>
          {date} {time}
        </div>
      </div>
      {customerName && (
        <div
          style={{
            fontSize: 13,
            marginBottom: 8,
            color: "#2563eb",
            textAlign: "center",
          }}
        >
          Customer: <b>{customerName}</b>
        </div>
      )}
      {/* Items Table */}
      <table
        style={{
          width: "100%",
          fontSize: 13,
          marginBottom: 10,
          borderCollapse: "collapse",
        }}
      >
        <thead>
          <tr style={{ background: "#f3f4f6" }}>
            <th
              style={{
                textAlign: "left",
                padding: "4px 0",
                fontWeight: 600,
                color: "#374151",
              }}
            >
              Item
            </th>
            <th
              style={{
                textAlign: "left",
                padding: "4px 0",
                fontWeight: 600,
                color: "#374151",
              }}
            >
              SKU
            </th>
            <th
              style={{
                textAlign: "right",
                padding: "4px 0",
                fontWeight: 600,
                color: "#374151",
              }}
            >
              Qty
            </th>
            <th
              style={{
                textAlign: "right",
                padding: "4px 0",
                fontWeight: 600,
                color: "#374151",
              }}
            >
              Price
            </th>
            <th
              style={{
                textAlign: "right",
                padding: "4px 0",
                fontWeight: 600,
                color: "#374151",
              }}
            >
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => (
            <tr key={idx} style={{ borderBottom: "1px solid #f3f4f6" }}>
              <td style={{ padding: "2px 0", color: "#111827" }}>
                {item.name}
              </td>
              <td style={{ padding: "2px 0", color: "#6b7280" }}>{item.sku}</td>
              <td
                style={{
                  textAlign: "right",
                  padding: "2px 0",
                  color: "#111827",
                }}
              >
                {item.quantity}
              </td>
              <td
                style={{
                  textAlign: "right",
                  padding: "2px 0",
                  color: "#111827",
                }}
              >
                {currencySymbol} {item.price.toFixed(2)}
              </td>
              <td
                style={{
                  textAlign: "right",
                  padding: "2px 0",
                  color: "#111827",
                }}
              >
                {currencySymbol} {item.total.toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <hr
        style={{
          border: "none",
          borderTop: "1px dashed #d1d5db",
          margin: "10px 0",
        }}
      />
      {/* Totals */}
      <div
        style={{
          fontSize: 15,
          marginBottom: 4,
          color: "#111827",
          fontWeight: 600,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 2,
          }}
        >
          <span>Subtotal:</span>{" "}
          <span>
            {currencySymbol} {total.toFixed(2)}
          </span>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 2,
          }}
        >
          <span>Tax ({effectiveTaxRate}%):</span>{" "}
          <span>
            {currencySymbol} {taxAmount.toFixed(2)}
          </span>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 2,
          }}
        >
          <span>Total:</span>{" "}
          <span>
            {currencySymbol} {totalWithTax.toFixed(2)}
          </span>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 2,
          }}
        >
          <span>Paid:</span>{" "}
          <span>
            {currencySymbol} {paid.toFixed(2)}
          </span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Change:</span>{" "}
          <span>
            {currencySymbol} {change.toFixed(2)}
          </span>
        </div>
      </div>
      <hr
        style={{
          border: "none",
          borderTop: "1px dashed #d1d5db",
          margin: "10px 0",
        }}
      />
      {/* Footer */}
      <div
        style={{
          textAlign: "center",
          fontSize: 12,
          marginTop: 10,
          color: "#2563eb",
          fontWeight: 500,
        }}
      >
        {receiptFooter}
      </div>
    </div>
  );
};

export default Receipt;
