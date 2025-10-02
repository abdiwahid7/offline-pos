import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { DatabaseService } from "../../services/DatabaseService";
import {
  Search,
  Plus,
  Edit,
  Trash2,
  Mail,
  Phone,
  MapPin,
  Star,
  CreditCard,
} from "lucide-react";

interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  balance: number;
  loyaltyPoints: number;
  totalPurchases: number;
  lastPurchase: string;
  status: string;
  customerType: string;
  outstandingCredit: number;
  notes?: string;
}

const CustomersList: React.FC = () => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus] = useState<"all" | "active" | "inactive">("all");
  const [filterType, setFilterType] = useState<
    "all" | "regular" | "vip" | "wholesale" | "loyalty"
  >("all");
  const [sortBy] = useState<
    "name" | "balance" | "lastPurchase" | "totalPurchases"
  >("name");
  const [sortOrder] = useState<"asc" | "desc">("asc");

  const [summary, setSummary] = useState({
    totalCustomers: 0,
    activeCustomers: 0,
    vipCustomers: 0,
    totalOutstanding: 0,
  });

  useEffect(() => {
    const fetchCustomers = async () => {
      if (window.electronAPI && window.electronAPI.query) {
        try {
          // Fetch limited customers
          // The DB returns snake_case fields, so we need to map them to our Customer interface
          const dbRawCustomers: Array<Record<string, unknown>> =
            await window.electronAPI.query("SELECT * FROM customers LIMIT 500");
          const dbCustomers: Customer[] = dbRawCustomers.map((c) => ({
            id: c.id as number,
            name: c.name as string,
            email: c.email as string,
            phone: c.phone as string,
            address: c.address as string,
            city: c.city as string,
            balance: 0, // will be calculated
            loyaltyPoints: (c.loyalty_points as number) || 0,
            totalPurchases: 0, // will be calculated
            lastPurchase: "", // will be calculated
            status: (c.status as string) || "active",
            customerType: (c.customer_type as string) || "regular",
            outstandingCredit: 0, // will be calculated
            notes: (c.notes as string) || "",
          }));

          if (dbCustomers.length === 0) {
            setCustomers([]);
            setSummary({
              totalCustomers: 0,
              activeCustomers: 0,
              vipCustomers: 0,
              totalOutstanding: 0,
            });
            return;
          }

          const customerIds = dbCustomers.map((c) => c.id).join(",");

          // Aggregate queries for stats
          const totalPurchasesRows = await window.electronAPI.query(
            "SELECT customer_id, COALESCE(SUM(total_amount), 0) as total FROM sales WHERE customer_id IN (" +
              customerIds +
              ") GROUP BY customer_id"
          );

          const lastPurchaseRows = await window.electronAPI.query(
            "SELECT customer_id, MAX(created_at) as created_at FROM sales WHERE customer_id IN (" +
              customerIds +
              ") GROUP BY customer_id"
          );

          // Always calculate outstanding credit as sum of unpaid sales
          const outstandingCreditRows = await window.electronAPI.query(
            `SELECT customer_id, SUM(CASE WHEN paid_amount < total_amount THEN total_amount - paid_amount ELSE 0 END) as outstanding
             FROM sales WHERE customer_id IN (${customerIds}) GROUP BY customer_id`
          );

          const totalPaidRows = await window.electronAPI.query(
            "SELECT customer_id, COALESCE(SUM(paid_amount), 0) as total_paid FROM sales WHERE customer_id IN (" +
              customerIds +
              ") GROUP BY customer_id"
          );

          const totalAmountRows = await window.electronAPI.query(
            "SELECT customer_id, COALESCE(SUM(total_amount), 0) as total_amount FROM sales WHERE customer_id IN (" +
              customerIds +
              ") GROUP BY customer_id"
          );

          // Map stats to lookup objects
          const totalPurchasesMap: Record<number, number> = {};
          totalPurchasesRows.forEach(
            (row: { customer_id: number; total: number }) => {
              totalPurchasesMap[row.customer_id] = row.total;
            }
          );

          const lastPurchaseMap: Record<number, string> = {};
          lastPurchaseRows.forEach(
            (row: { customer_id: number; created_at: string }) => {
              lastPurchaseMap[row.customer_id] = row.created_at;
            }
          );

          const outstandingCreditMap: Record<number, number> = {};
          outstandingCreditRows.forEach(
            (row: { customer_id: number; outstanding: number }) => {
              outstandingCreditMap[row.customer_id] = row.outstanding || 0;
            }
          );

          const totalPaidMap: Record<number, number> = {};
          totalPaidRows.forEach(
            (row: { customer_id: number; total_paid: number }) => {
              totalPaidMap[row.customer_id] = row.total_paid;
            }
          );

          const totalAmountMap: Record<number, number> = {};
          totalAmountRows.forEach(
            (row: { customer_id: number; total_amount: number }) => {
              totalAmountMap[row.customer_id] = row.total_amount;
            }
          );

          // Map customers with stats
          const customersWithStats: Customer[] = dbCustomers.map((customer) => {
            const balance =
              totalPaidMap[customer.id] - totalAmountMap[customer.id] || 0;
            return {
              ...customer,
              totalPurchases: totalPurchasesMap[customer.id] || 0,
              lastPurchase: lastPurchaseMap[customer.id] || "",
              outstandingCredit: outstandingCreditMap[customer.id] || 0,
              balance,
            };
          });

          setCustomers(customersWithStats);

          // Calculate summary
          setSummary({
            totalCustomers: customersWithStats.length,
            activeCustomers: customersWithStats.filter(
              (c) => c.status === "active"
            ).length,
            vipCustomers: customersWithStats.filter(
              (c) => c.customerType === "vip"
            ).length,
            totalOutstanding: customersWithStats.reduce(
              (sum, c) => sum + (c.outstandingCredit || 0),
              0
            ),
          });
        } catch (error) {
          console.error("Error fetching customers:", error);
          setCustomers([]);
          setSummary({
            totalCustomers: 0,
            activeCustomers: 0,
            vipCustomers: 0,
            totalOutstanding: 0,
          });
        }
      } else {
        setCustomers([]);
        setSummary({
          totalCustomers: 0,
          activeCustomers: 0,
          vipCustomers: 0,
          totalOutstanding: 0,
        });
      }
    };
    fetchCustomers();
  }, []);

  const filteredAndSortedCustomers = useMemo(() => {
    return customers
      .filter((customer) => {
        const matchesSearch =
          customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          customer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          customer.phone.includes(searchTerm);
        const matchesStatus =
          filterStatus === "all" || customer.status === filterStatus;
        let matchesType = true;
        if (filterType === "loyalty") {
          matchesType = (customer.loyaltyPoints || 0) > 0;
        } else {
          matchesType =
            filterType === "all" || customer.customerType === filterType;
        }
        return matchesSearch && matchesStatus && matchesType;
      })
      .sort((a, b) => {
        let aValue: string | number | Date = a[sortBy as keyof Customer] as
          | string
          | number;
        let bValue: string | number | Date = b[sortBy as keyof Customer] as
          | string
          | number;
        if (sortBy === "lastPurchase") {
          aValue = new Date(aValue as string);
          bValue = new Date(bValue as string);
        }
        if (sortOrder === "asc") {
          return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
        } else {
          return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
        }
      });
  }, [customers, searchTerm, filterStatus, filterType, sortBy, sortOrder]);

  // Edit modal state
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const handleEditClick = (customer: Customer) => {
    setEditCustomer(customer);
    setShowEditModal(true);
  };

  const handleEditChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    if (!editCustomer) return;
    const { name, value } = e.target;
    setEditCustomer({ ...editCustomer, [name]: value });
  };

  const handleEditSave = async () => {
    if (!editCustomer) return;
    try {
      if (window.electronAPI && window.electronAPI.query) {
        await window.electronAPI.query(
          "UPDATE customers SET name = ?, email = ?, phone = ?, address = ?, notes = ? WHERE id = ?",
          [
            editCustomer.name,
            editCustomer.email,
            editCustomer.phone,
            editCustomer.address,
            editCustomer.notes || "",
            editCustomer.id,
          ]
        );
        setShowEditModal(false);
        setEditCustomer(null);
        // Refresh the customer list with stats
        const fetchCustomers = async () => {
          const dbRawCustomersEdit: Array<Record<string, unknown>> =
            await window.electronAPI.query("SELECT * FROM customers");
          const customersWithStats = await Promise.all(
            (dbRawCustomersEdit || []).map(async (c) => {
              const customer: Customer = {
                id: c.id as number,
                name: c.name as string,
                email: c.email as string,
                phone: c.phone as string,
                address: c.address as string,
                city: c.city as string,
                balance: 0,
                loyaltyPoints: (c.loyalty_points as number) || 0,
                totalPurchases: 0,
                lastPurchase: "",
                status: (c.status as string) || "active",
                customerType: (c.customer_type as string) || "regular",
                outstandingCredit: 0,
                notes: (c.notes as string) || "",
              };

              const totalPurchasesRow = await window.electronAPI.query(
                "SELECT COALESCE(SUM(total_amount), 0) as total FROM sales WHERE customer_id = ?",
                [customer.id]
              );
              const lastPurchaseRow = await window.electronAPI.query(
                "SELECT created_at FROM sales WHERE customer_id = ? ORDER BY created_at DESC LIMIT 1",
                [customer.id]
              );
              const outstandingCreditRow = await window.electronAPI.query(
                "SELECT COALESCE(SUM(total_amount - paid_amount), 0) as outstanding FROM sales WHERE customer_id = ? AND paid_amount < total_amount",
                [customer.id]
              );
              const totalPaidRow = await window.electronAPI.query(
                "SELECT COALESCE(SUM(paid_amount), 0) as total_paid FROM sales WHERE customer_id = ?",
                [customer.id]
              );
              const totalAmountRow = await window.electronAPI.query(
                "SELECT COALESCE(SUM(total_amount), 0) as total_amount FROM sales WHERE customer_id = ?",
                [customer.id]
              );
              const balance =
                totalPaidRow &&
                totalPaidRow[0] &&
                totalAmountRow &&
                totalAmountRow[0]
                  ? totalPaidRow[0].total_paid - totalAmountRow[0].total_amount
                  : 0;

              return {
                ...customer,
                totalPurchases:
                  totalPurchasesRow && totalPurchasesRow[0]
                    ? totalPurchasesRow[0].total
                    : 0,
                lastPurchase:
                  lastPurchaseRow && lastPurchaseRow[0]
                    ? lastPurchaseRow[0].created_at
                    : "",
                outstandingCredit:
                  outstandingCreditRow && outstandingCreditRow[0]
                    ? outstandingCreditRow[0].outstanding
                    : 0,
                balance,
              };
            })
          );
          setCustomers(customersWithStats);

          setSummary({
            totalCustomers: customersWithStats.length,
            activeCustomers: customersWithStats.filter(
              (c: Customer) => c.status === "active"
            ).length,
            vipCustomers: customersWithStats.filter(
              (c: Customer) => c.customerType === "vip"
            ).length,
            totalOutstanding: customersWithStats.reduce(
              (sum: number, c: Customer) => sum + (c.outstandingCredit || 0),
              0
            ),
          });
        };
        fetchCustomers();
      }
    } catch {
      alert("Failed to update customer.");
    }
  };

  const handleDeleteCustomer = async (customerId: number) => {
    if (window.confirm("Are you sure you want to delete this customer?")) {
      try {
        const db = DatabaseService.getInstance();
        // Check for references in sales, payments, and other relevant tables
        const [salesCount, paymentCount, creditCount] = await Promise.all([
          db.query(
            "SELECT COUNT(*) as count FROM sales WHERE customer_id = ?",
            [customerId]
          ),
          db.query(
            "SELECT COUNT(*) as count FROM customer_payments WHERE customer_id = ?",
            [customerId]
          ),
          db.query(
            "SELECT COUNT(*) as count FROM uninvoiced_credit WHERE customer_id = ?",
            [customerId]
          ),
        ]);
        if (
          salesCount[0].count > 0 ||
          paymentCount[0].count > 0 ||
          creditCount[0].count > 0
        ) {
          alert(
            "Cannot delete customer: This customer is still referenced by sales, payments, or credit records. Please reassign or remove those records first."
          );
          return;
        }
        // Actually delete the customer (implement deleteCustomer if not present)
        await db.query("DELETE FROM customers WHERE id = ?", [customerId]);
        // Refresh the customer list from the database
        if (window.electronAPI && window.electronAPI.query) {
          const dbCustomers = await window.electronAPI.query(
            "SELECT * FROM customers LIMIT 500"
          );
          setCustomers(dbCustomers || []);
        }
      } catch (error) {
        console.error("Error deleting customer:", error);
        alert("Error deleting customer");
      }
    }
  };

  const getCustomerTypeColor = (type: string) => {
    switch (type) {
      case "vip":
        return "bg-purple-100 text-purple-800";
      case "wholesale":
        return "bg-blue-100 text-blue-800";
      case "regular":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusColor = (status: string) => {
    return status === "active"
      ? "bg-green-100 text-green-800"
      : "bg-red-100 text-red-800";
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Customers List</h1>
            <p className="text-gray-600 mt-1">Manage your customer database</p>
          </div>
          <button
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            onClick={() => navigate("/customers/new")}
          >
            <Plus className="w-4 h-4" />
            Add Customer
          </button>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search Customers
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search by name, email, or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Customer Type
            </label>
            <select
              value={filterType}
              onChange={(e) =>
                setFilterType(e.target.value as typeof filterType)
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All</option>
              <option value="regular">Regular</option>
              <option value="vip">VIP</option>
              <option value="wholesale">Wholesale</option>
              <option value="loyalty">Loyalty</option>
            </select>
          </div>
          {/* ...other filters as needed... */}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <CreditCard className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Total Customers
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {summary.totalCustomers}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <Star className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Active Customers
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {summary.activeCustomers}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Star className="w-6 h-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">VIP Customers</p>
              <p className="text-2xl font-bold text-gray-900">
                {summary.vipCustomers}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <CreditCard className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Total Outstanding
              </p>
              <p className="text-2xl font-bold text-red-600">
                KES {summary.totalOutstanding.toFixed(2)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto max-h-[400px] overflow-y-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Customer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type & Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Balance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Loyalty Points
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Purchases
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Outstanding Credit
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Purchase
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredAndSortedCustomers.map((customer: Customer) => (
                <tr key={customer.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {customer.name}
                      </div>
                      <div className="text-sm text-gray-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {customer.address}, {customer.city}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      {customer.email}
                    </div>
                    <div className="text-sm text-gray-500 flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {customer.phone}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="space-y-1">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getCustomerTypeColor(
                          typeof customer.customerType === "string" &&
                            customer.customerType.trim() !== ""
                            ? customer.customerType
                            : "regular"
                        )}`}
                      >
                        {typeof customer.customerType === "string" &&
                        customer.customerType.trim() !== ""
                          ? customer.customerType.toUpperCase()
                          : "REGULAR"}
                      </span>
                      <br />
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                          typeof customer.status === "string" &&
                            customer.status.trim() !== ""
                            ? customer.status
                            : "active"
                        )}`}
                      >
                        {typeof customer.status === "string" &&
                        customer.status.trim() !== ""
                          ? customer.status.toUpperCase()
                          : "ACTIVE"}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`text-sm font-medium ${
                        customer.balance > 0
                          ? "text-green-600"
                          : customer.balance < 0
                          ? "text-red-600"
                          : "text-gray-600"
                      }`}
                    >
                      KES {Math.abs(customer.balance).toFixed(2)}
                    </span>
                    <div className="text-xs text-gray-500">
                      {customer.balance > 0
                        ? "Credit"
                        : customer.balance < 0
                        ? "Owes"
                        : "Balanced"}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Star className="w-4 h-4 text-yellow-400 mr-1" />
                      <span className="text-sm text-gray-900">
                        {customer.loyaltyPoints?.toLocaleString?.() ?? 0}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    KES {customer.totalPurchases?.toLocaleString?.() ?? 0}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                    KES {customer.outstandingCredit?.toFixed(2) ?? 0}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {customer.lastPurchase}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center space-x-2">
                      <button
                        className="text-blue-600 hover:text-blue-900"
                        onClick={() => handleEditClick(customer)}
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      {/* Edit Customer Modal */}
                      {showEditModal && editCustomer && (
                        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
                          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md">
                            <h2 className="text-lg font-bold mb-4">
                              Edit Customer
                            </h2>
                            <div className="space-y-4">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <label className="block">
                                  <span className="text-gray-700 font-medium">
                                    Name *
                                  </span>
                                  <input
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    name="name"
                                    value={editCustomer.name || ""}
                                    onChange={handleEditChange}
                                    placeholder="Customer full name"
                                    required
                                  />
                                </label>
                                <label className="block">
                                  <span className="text-gray-700 font-medium">
                                    Phone
                                  </span>
                                  <input
                                    className="w-full border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                    name="phone"
                                    value={editCustomer.phone || ""}
                                    onChange={handleEditChange}
                                    placeholder="Phone number"
                                    type="tel"
                                  />
                                </label>
                              </div>
                              <label className="block">
                                <span className="text-gray-700 font-medium">
                                  Email
                                </span>
                                <input
                                  className="w-full border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                  name="email"
                                  value={editCustomer.email || ""}
                                  onChange={handleEditChange}
                                  placeholder="Email address"
                                  type="email"
                                />
                              </label>
                              <label className="block">
                                <span className="text-gray-700 font-medium">
                                  Address
                                </span>
                                <input
                                  className="w-full border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                  name="address"
                                  value={editCustomer.address || ""}
                                  onChange={handleEditChange}
                                  placeholder="Customer address"
                                />
                              </label>
                              <label className="block">
                                <span className="text-gray-700 font-medium">
                                  Notes
                                </span>
                                <textarea
                                  className="w-full border border-gray-300 rounded-lg px-3 py-2 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                  name="notes"
                                  value={editCustomer.notes || ""}
                                  onChange={handleEditChange}
                                  placeholder="Additional notes about this customer"
                                  rows={3}
                                />
                              </label>
                            </div>
                            <div className="flex justify-end space-x-2 mt-6">
                              <button
                                className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
                                onClick={() => {
                                  setShowEditModal(false);
                                  setEditCustomer(null);
                                }}
                              >
                                Cancel
                              </button>
                              <button
                                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                                onClick={handleEditSave}
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                      <button
                        onClick={() => handleDeleteCustomer(customer.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredAndSortedCustomers.length === 0 && (
          <div className="text-center py-12">
            <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">
              No customers found matching your criteria
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomersList;
