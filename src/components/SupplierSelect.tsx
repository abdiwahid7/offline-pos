import React, { useState, useEffect } from "react";

export interface Supplier {
  id: number;
  name: string;
  contact_person?: string;
  email?: string;
  phone?: string;
  balance?: number;
}

interface SupplierSelectProps {
  value: string;
  onChange: (id: string) => void;
  filter?: (supplier: Supplier) => boolean;
  placeholder?: string;
  required?: boolean;
  showBalance?: boolean;
}

const SupplierSelect: React.FC<SupplierSelectProps> = ({
  value,
  onChange,
  filter,
  placeholder = "Select Supplier",
  required = false,
  showBalance = true,
}) => {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const loadSuppliers = async () => {
      try {
        const result = await window.electronAPI.query(
          "SELECT * FROM suppliers ORDER BY name"
        );
        setSuppliers(result || []);
      } catch (error) {
        setSuppliers([]);
      }
    };
    loadSuppliers();
  }, []);

  const filtered = suppliers.filter(
    (s) =>
      (!filter || filter(s)) &&
      (s.name.toLowerCase().includes(search.toLowerCase()) ||
        (s.contact_person &&
          s.contact_person.toLowerCase().includes(search.toLowerCase())) ||
        (s.email && s.email.toLowerCase().includes(search.toLowerCase())) ||
        (s.phone && s.phone.toLowerCase().includes(search.toLowerCase())))
  );

  return (
    <div>
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search suppliers..."
        className="w-full mb-2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        required={required}
      >
        <option value="">{placeholder}</option>
        {filtered.map((supplier) => (
          <option key={supplier.id} value={supplier.id}>
            {supplier.name}
            {supplier.contact_person ? ` | ${supplier.contact_person}` : ""}
            {showBalance && typeof supplier.balance === "number"
              ? ` | Balance: $${supplier.balance.toFixed(2)}`
              : ""}
          </option>
        ))}
      </select>
    </div>
  );
};

export default SupplierSelect;
