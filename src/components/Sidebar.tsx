import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Users,
  Truck,
  FileText,
  DollarSign,
  Settings,
  ChevronDown,
  ChevronRight,
  LogOut,
  Store,
  User,
  Wrench,
  HelpCircle,
  Plus,
  Search,
  List,
  Eye,
  AlertTriangle,
  Scale,
  ShoppingBag,
  RotateCcw,
  BookOpen,
  Barcode,
  CreditCard,
  Receipt,
  TrendingUp,
  TrendingDown,
  Calendar,
  PieChart,
  Target,
  Star,
  Trash2,
  Printer,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";
import { getStoreInfo, StoreInfo } from "../utils/getStoreInfo";

interface MenuItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  path?: string;
  shortcut?: string;
  children?: MenuItem[];
}

const menuItems: MenuItem[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: <LayoutDashboard size={20} />,
    path: "/",
  },
  {
    id: "file",
    label: "File",
    icon: <User size={20} />,
    children: [
      {
        id: "products-dashboard",
        label: "Products Dashboard",
        icon: <Package size={16} />,
        path: "/products",
      },
      {
        id: "users",
        label: "User Management",
        icon: <Users size={16} />,
        path: "/users",
      },
      {
        id: "logout",
        label: "Logout",
        icon: <LogOut size={16} />,
        path: "/logout",
      },
      { id: "exit", label: "Exit", icon: <LogOut size={16} />, path: "/exit" },
    ],
  },
  {
    id: "items",
    label: "Items",
    icon: <Package size={20} />,
    children: [
      {
        id: "Product",
        label: "Products Dashboard",
        icon: <LayoutDashboard size={16} />,
        path: "/Products",
        shortcut: "Ctrl+P",
      },
      {
        id: "new-product-group",
        label: "New Product Group",
        icon: <Plus size={16} />,
        path: "/items/new-group",
        shortcut: "Ctrl+G",
      },
      {
        id: "new-product-subgroup",
        label: "New Product Sub Group",
        icon: <Plus size={16} />,
        path: "/items/new-subgroup",
        shortcut: "Ctrl+U",
      },
      {
        id: "list-item-groups",
        label: "List Item Groups",
        icon: <List size={16} />,
        path: "/items/groups",
        shortcut: "Ctrl+I",
      },
      {
        id: "new-item",
        label: "New Item",
        icon: <Plus size={16} />,
        path: "/items/new",
        shortcut: "Ctrl+N",
      },
      {
        id: "quick-search",
        label: "Quick Search",
        icon: <Search size={16} />,
        path: "/items/search",
        shortcut: "F3",
      },
      {
        id: "quick-search-balances",
        label: "Quick Search With Balances",
        icon: <Search size={16} />,
        path: "/items/search-balances",
        shortcut: "F11",
      },
      {
        id: "view-selling-price",
        label: "View Selling Price at Search Window",
        icon: <Eye size={16} />,
        path: "/items/selling-prices",
      },
      {
        id: "items-buying-price",
        label: "Items List With Buying Price",
        icon: <List size={16} />,
        path: "/items/buying-prices",
        shortcut: "F4",
      },
      {
        id: "items-low-stock",
        label: "Items with Low Stock",
        icon: <AlertTriangle size={16} />,
        path: "/items/low-stock",
      },
      {
        id: "list-units",
        label: "List Units of Measure",
        icon: <Scale size={16} />,
        path: "/items/units",
      },
      {
        id: "adjust-stock",
        label: "Adjust Stock",
        icon: <Settings size={16} />,
        path: "/items/adjust-stock",
      },
      {
        id: "quick-purchase",
        label: "Quick Purchase",
        icon: <ShoppingBag size={16} />,
        path: "/items/quick-purchase",
        shortcut: "Ctrl+B",
      },
      {
        id: "transform-stock",
        label: "Transform Stock",
        icon: <RotateCcw size={16} />,
        path: "/items/transform",
      },
      {
        id: "item-journal",
        label: "Item Journal",
        icon: <BookOpen size={16} />,
        path: "/items/journal",
      },
      {
        id: "items-value",
        label: "List all Items and Their Value",
        icon: <DollarSign size={16} />,
        path: "/items/values",
      },
      {
        id: "hs-codes",
        label: "HS Codes",
        icon: <Barcode size={16} />,
        path: "/items/hs-codes",
      },
    ],
  },
  {
    id: "suppliers",
    label: "Suppliers",
    icon: <Truck size={20} />,
    children: [
      {
        id: "supplier-dashboard",
        label: "Supplier Dashboard",
        icon: <LayoutDashboard size={16} />,
        path: "/suppliers/dashboard",
        shortcut: "Ctrl+S",
      },
      {
        id: "new-supplier",
        label: "New Supplier",
        icon: <Plus size={16} />,
        path: "/suppliers/new",
      },
      {
        id: "suppliers-list",
        label: "Suppliers List",
        icon: <List size={16} />,
        path: "/suppliers/list",
      },
      {
        id: "receive-goods",
        label: "Receive Goods / Services",
        icon: <Package size={16} />,
        path: "/suppliers/receive-goods",
      },
      {
        id: "goods-received-list",
        label: "List of Goods Received",
        icon: <List size={16} />,
        path: "/suppliers/goods-received",
      },
      {
        id: "return-goods",
        label: "Return Goods",
        icon: <RotateCcw size={16} />,
        path: "/suppliers/return-goods",
      },
      {
        id: "returned-goods-list",
        label: "List of Returned Goods",
        icon: <List size={16} />,
        path: "/suppliers/returned-goods",
      },
      // Removed duplicate and misplaced entry
      {
        id: "make-payment-supplier",
        label: "Make Payment to Supplier",
        icon: <CreditCard size={16} />,
        path: "/suppliers/make-payment",
      },
      {
        id: "receive-cash-supplier",
        label: "Receive Cash From Supplier",
        icon: <DollarSign size={16} />,
        path: "/suppliers/receive-cash",
      },
      {
        id: "modify-supplier-statement",
        label: "Modify Supplier Statement",
        icon: <Settings size={16} />,
        path: "/suppliers/modify-statement",
      },
      {
        id: "payments-receipts-list",
        label: "List of Payments and Receipts",
        icon: <List size={16} />,
        path: "/suppliers/payments-receipts",
      },

      {
        id: "supplier-statement",
        label: "Statement of Account",
        icon: <FileText size={16} />,
        path: "/suppliers/statement",
      },
    ],
  },
  {
    id: "customers",
    label: "Customers",
    icon: <Users size={20} />,
    children: [
      {
        id: "new-customer",
        label: "New Customer",
        icon: <Plus size={16} />,
        path: "/customers/new",
      },
      {
        id: "customers-list",
        label: "List Customers",
        icon: <List size={16} />,
        path: "/customers/list",
      },
      {
        id: "new-sale",
        label: "New Sale",
        icon: <ShoppingCart size={16} />,
        path: "/pos",
        shortcut: "F5",
      },
      {
        id: "new-sales-return",
        label: "New Sales Return",
        icon: <RotateCcw size={16} />,
        path: "/customers/sales-return",
        shortcut: "Ctrl+F5",
      },
      {
        id: "returned-sales-list",
        label: "List of Returned Sales",
        icon: <List size={16} />,
        path: "/customers/returned-sales",
      },
      {
        id: "list-invoices",
        label: "List Invoices",
        icon: <Receipt size={16} />,
        path: "/customers/invoices",
      },
      {
        id: "cash-sales-list",
        label: "List of Cash Sales",
        icon: <DollarSign size={16} />,
        path: "/customers/cash-sales",
      },
      {
        id: "credit-sales-list",
        label: "List of Credit Sales",
        icon: <CreditCard size={16} />,
        path: "/customers/credit-sales",
      },
      {
        id: "uninvoiced-credit",
        label: "Uninvoiced Credit Sales",
        icon: <AlertTriangle size={16} />,
        path: "/customers/uninvoiced-credit",
      },
      {
        id: "receive-payment",
        label: "Receive Payment from Customer",
        icon: <DollarSign size={16} />,
        path: "/customers/receive-payment",
      },
      {
        id: "give-cash",
        label: "Give Cash to Customer",
        icon: <DollarSign size={16} />,
        path: "/customers/give-cash",
      },
      {
        id: "adjust-statement",
        label: "Adjust Customer Statement",
        icon: <Settings size={16} />,
        path: "/customers/adjust-statement",
      },
      {
        id: "payments-payouts",
        label: "List of Received Payments and Payouts",
        icon: <List size={16} />,
        path: "/customers/payments-payouts",
      },
      {
        id: "customers-balances",
        label: "Customers With Balances",
        icon: <DollarSign size={16} />,
        path: "/customers/balances",
      },
      {
        id: "customer-statement",
        label: "Statement of Account",
        icon: <FileText size={16} />,
        path: "/customers/statement",
      },
      {
        id: "loyalty-customers",
        label: "Loyalty Customers",
        icon: <Star size={16} />,
        children: [
          {
            id: "loyalty-list",
            label: "Loyalty Customers List",
            icon: <List size={14} />,
            path: "/customers/loyalty/list",
          },
          {
            id: "loyalty-points",
            label: "Loyalty Points Management",
            icon: <Star size={14} />,
            path: "/customers/loyalty/points",
          },
          {
            id: "loyalty-rewards",
            label: "Loyalty Rewards",
            icon: <Target size={14} />,
            path: "/customers/loyalty/rewards",
          },
        ],
      },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    icon: <FileText size={20} />,
    children: [
      {
        id: "daily-cash-sales",
        label: "Daily Cash Sales",
        icon: <Calendar size={16} />,
        path: "/reports/daily-cash-sales",
      },
      {
        id: "cash-sales-period",
        label: "Cash Sales By Period",
        icon: <Calendar size={16} />,
        path: "/reports/cash-sales-period",
      },
      {
        id: "cash-sales-customer",
        label: "Cash Sales By Customer",
        icon: <Users size={16} />,
        path: "/reports/cash-sales-customer",
      },
      {
        id: "cash-sales-item",
        label: "Cash Sales Summary By Item",
        icon: <Package size={16} />,
        path: "/reports/cash-sales-item",
      },
      {
        id: "cash-sales-day",
        label: "Cash Sales Summary By Day",
        icon: <Calendar size={16} />,
        path: "/reports/cash-sales-day",
      },
      {
        id: "cash-sales-vendor",
        label: "Cash Sales By Vendor",
        icon: <Truck size={16} />,
        path: "/reports/cash-sales-vendor",
      },
      {
        id: "daily-credit-sales",
        label: "Daily Credit Sales",
        icon: <CreditCard size={16} />,
        path: "/reports/daily-credit-sales",
      },
      {
        id: "credit-sales-period",
        label: "Credit Sales By Period",
        icon: <Calendar size={16} />,
        path: "/reports/credit-sales-period",
      },
      {
        id: "credit-sales-customer",
        label: "Credit Sales By Customer",
        icon: <Users size={16} />,
        path: "/reports/credit-sales-customer",
      },
      {
        id: "credit-sales-summary-customer",
        label: "Credit Sales Summary By Customer",
        icon: <Users size={16} />,
        path: "/reports/credit-sales-summary-customer",
      },
      {
        id: "credit-sales-summary-item",
        label: "Credit Sales Summary By Item",
        icon: <Package size={16} />,
        path: "/reports/credit-sales-summary-item",
      },
      {
        id: "credit-sales-summary-day",
        label: "Credit Sales Summary By Day",
        icon: <Calendar size={16} />,
        path: "/reports/credit-sales-summary-day",
      },
      {
        id: "credit-sales-vendor",
        label: "Credit Sales By Vendor",
        icon: <Truck size={16} />,
        path: "/reports/credit-sales-vendor",
      },
      {
        id: "all-daily-sales",
        label: "All Daily Sales",
        icon: <Calendar size={16} />,
        path: "/reports/all-daily-sales",
      },
      {
        id: "all-daily-sales-balance",
        label: "All Daily Sales and Item Balance",
        icon: <Scale size={16} />,
        path: "/reports/all-daily-sales-balance",
      },
      {
        id: "all-sales-period",
        label: "All Sales By Period",
        icon: <Calendar size={16} />,
        path: "/reports/all-sales-period",
      },
      {
        id: "all-sales-item",
        label: "All Sales Summary By Item",
        icon: <Package size={16} />,
        path: "/reports/all-sales-summary-item",
      },
      {
        id: "all-sales-vendor",
        label: "All Sales Summary By Vendor",
        icon: <Truck size={16} />,
        path: "/reports/all-sales-summary-vendor",
      },
      {
        id: "combined-sales-vendor",
        label: "Combined Sales By Vendor",
        icon: <Truck size={16} />,
        path: "/reports/combined-sales-vendor",
      },
      {
        id: "sales-returns-summary",
        label: "Summary of Sales and Returns",
        icon: <RotateCcw size={16} />,
        path: "/reports/sales-returns-summary",
      },
      {
        id: "sales-returns-receipt",
        label: "Summary of Sales and Returns by Receipt",
        icon: <Receipt size={16} />,
        path: "/reports/sales-returns-receipt",
      },
      {
        id: "deleted-credit-sales",
        label: "Deleted Credit Sales By Period",
        icon: <Trash2 size={16} />,
        path: "/reports/deleted-credit-sales",
      },
      {
        id: "deleted-cash-sales",
        label: "Deleted Cash Sales By Period",
        icon: <Trash2 size={16} />,
        path: "/reports/deleted-cash-sales",
      },
      {
        id: "items-taken-out",
        label: "Items Taken Out",
        icon: <Package size={16} />,
        path: "/reports/items-taken-out",
      },
      {
        id: "items-transformed",
        label: "Items Transformed",
        icon: <RotateCcw size={16} />,
        path: "/reports/items-transformed",
      },
      {
        id: "purchases-cashier",
        label: "Item Purchases By Cashier",
        icon: <User size={16} />,
        path: "/reports/purchases-cashier",
      },
      {
        id: "purchases-vendor",
        label: "Item Purchases By Vendor",
        icon: <Truck size={16} />,
        path: "/reports/purchases-vendor",
      },
      {
        id: "reorder-report",
        label: "Items Re-order Report",
        icon: <AlertTriangle size={16} />,
        path: "/reports/reorder-report",
      },
      {
        id: "analysis",
        label: "Analysis",
        icon: <PieChart size={16} />,
        children: [
          {
            id: "sales-analysis",
            label: "Sales Analysis",
            icon: <TrendingUp size={14} />,
            path: "/reports/analysis/sales",
          },
          {
            id: "profit-analysis",
            label: "Profit Analysis",
            icon: <DollarSign size={14} />,
            path: "/reports/analysis/profit",
          },
          {
            id: "customer-analysis",
            label: "Customer Analysis",
            icon: <Users size={14} />,
            path: "/reports/analysis/customer",
          },
        ],
      },
      {
        id: "loyalty-reports",
        label: "Loyalty Customers",
        icon: <Star size={16} />,
        children: [
          {
            id: "loyalty-report",
            label: "Loyalty Customers Report",
            icon: <Star size={14} />,
            path: "/reports/loyalty/report",
          },
          {
            id: "loyalty-analysis",
            label: "Loyalty Analysis",
            icon: <PieChart size={14} />,
            path: "/reports/loyalty/analysis",
          },
        ],
      },
      {
        id: "voided-sales",
        label: "Voided Sales By Period",
        icon: <Trash2 size={16} />,
        path: "/reports/voided-sales",
      },
    ],
  },
  {
    id: "finance",
    label: "Finance",
    icon: <DollarSign size={20} />,
    children: [
      {
        id: "account-statement",
        label: "Account Statement - Detailed",
        icon: <FileText size={16} />,
        path: "/finance/account-statement",
      },
      {
        id: "balance-sheet",
        label: "Balance Sheet",
        icon: <Scale size={16} />,
        path: "/finance/balance-sheet",
      },
      {
        id: "aging-analysis",
        label: "Aging Analysis",
        icon: <Calendar size={16} />,
        children: [
          {
            id: "aging-receivables",
            label: "Aging Receivables",
            icon: <TrendingUp size={14} />,
            path: "/finance/aging/receivables",
          },
          {
            id: "aging-payables",
            label: "Aging Payables",
            icon: <TrendingDown size={14} />,
            path: "/finance/aging/payables",
          },
        ],
      },
    ],
  },
  {
    id: "tools",
    label: "Tools",
    icon: <Wrench size={20} />,
    children: [
      {
        id: "print-till-cash",
        label: "Print Till Cash Sales & Cash Returns",
        icon: <Printer size={16} />,
        path: "/tools/print-till-cash",
      },
      {
        id: "print-till-credit",
        label: "Print Till Credit Sales and Credit Returns",
        icon: <Printer size={16} />,
        path: "/tools/print-till-credit",
      },
    ],
  },
  {
    id: "help",
    label: "Help",
    icon: <HelpCircle size={20} />,
    children: [
      {
        id: "about",
        label: "About",
        icon: <HelpCircle size={16} />,
        path: "/help/about",
      },
    ],
  },
];

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  // Keyboard shortcut handler for important item actions
  useEffect(() => {
    function normalizeShortcut(shortcut: string): string {
      return shortcut
        .toLowerCase()
        .replace(/\s+/g, "")
        .replace("ctrl", "control");
    }

    function getAllMenuItems(items: MenuItem[]): MenuItem[] {
      let result: MenuItem[] = [];
      for (const item of items) {
        result.push(item);
        if (item.children) {
          result = result.concat(getAllMenuItems(item.children));
        }
      }
      return result;
    }

    function handleKeyDown(e: KeyboardEvent): void {
      const key = e.key;
      const ctrl = e.ctrlKey || e.metaKey;
      const alt = e.altKey;
      const shift = e.shiftKey;
      let pressed = "";
      // Special handling for F5 and Ctrl+F5
      if (key === "F5") {
        pressed = ctrl ? "control+F5" : "F5";
      } else {
        pressed =
          (ctrl ? "control+" : "") +
          (alt ? "alt+" : "") +
          (shift ? "shift+" : "") +
          (key.length === 1 ? key.toUpperCase() : key.toLowerCase());
      }

      // Only check for the specific items requested
      const importantIds = [
        "Product", // Products Dashboard under Items
        "new-product-group",
        "new-product-subgroup",
        "new-item",
        "list-item-groups",
        "supplier-dashboard",
        "new-sale",
        "new-sales-return",
        "quick-search",
        "quick-search-balances",
        "items-buying-price",
        "quick-purchase",
      ];
      const allItems = getAllMenuItems(menuItems).filter((item) =>
        importantIds.includes(item.id)
      );
      const found = allItems.find(
        (item: MenuItem) =>
          item.shortcut &&
          normalizeShortcut(item.shortcut) === normalizeShortcut(pressed)
      );
      if (found) {
        e.preventDefault();
        if (found.path) {
          handleSpecialActions(found.path);
          navigate(found.path);
        }
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]);
  // Expand loyalty menu if on a loyalty dashboard route
  const location = useLocation();
  const loyaltyPaths = [
    "/customers/loyalty/list",
    "/customers/loyalty/points",
    "/customers/loyalty/rewards",
  ];
  const isLoyaltyRoute = loyaltyPaths.some((p) =>
    location.pathname.startsWith(p)
  );
  const [expandedItems, setExpandedItems] = useState<string[]>(
    isLoyaltyRoute ? ["customers", "loyalty-customers"] : []
  );
  const [storeInfo, setStoreInfo] = useState<StoreInfo>({
    name: "",
    address: "",
    phone: "",
    email: "",
  });
  // Load store info from settings (DB) on mount
  useEffect(() => {
    async function fetchStoreInfo() {
      const info = await getStoreInfo();
      setStoreInfo(info);
    }
    fetchStoreInfo();
    // Optionally, listen for store settings changes (if you have an event system)
  }, []);
  // location already declared above
  const { user, logout } = useAuth();

  const toggleExpanded = (itemId: string) => {
    setExpandedItems((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    );
  };

  const isActive = (path: string) => {
    return (
      location.pathname === path || location.pathname.startsWith(path + "/")
    );
  };

  const handleSpecialActions = (path: string) => {
    if (path === "/logout") {
      logout();
      return;
    }
    if (path === "/exit") {
      if (window.electronAPI) {
        window.close();
      } else {
        logout();
      }
      return;
    }
  };

  const renderMenuItem = (item: MenuItem, level: number = 0) => {
    const hasChildren = item.children && item.children.length > 0;
    const isExpanded = expandedItems.includes(item.id);
    const active = item.path ? isActive(item.path) : false;

    return (
      <div key={item.id}>
        {item.path ? (
          <Link
            to={item.path}
            onClick={() => handleSpecialActions(item.path!)}
            className={`flex items-center justify-between px-4 py-2 text-sm transition-colors ${
              level > 0 ? "ml-4" : ""
            } ${level > 1 ? "ml-8" : ""} ${
              active
                ? "bg-blue-600 text-white"
                : "text-gray-300 hover:bg-gray-700 hover:text-white"
            }`}
          >
            <div className="flex items-center">
              {item.icon}
              <span className="ml-3">{item.label}</span>
            </div>
            {item.shortcut && (
              <span className="text-xs text-gray-400">{item.shortcut}</span>
            )}
          </Link>
        ) : (
          <button
            onClick={() => toggleExpanded(item.id)}
            className={`w-full flex items-center justify-between px-4 py-2 text-sm transition-colors ${
              level > 0 ? "ml-4" : ""
            } ${
              level > 1 ? "ml-8" : ""
            } text-gray-300 hover:bg-gray-700 hover:text-white`}
          >
            <div className="flex items-center">
              {item.icon}
              <span className="ml-3">{item.label}</span>
            </div>
            {hasChildren &&
              (isExpanded ? (
                <ChevronDown size={16} />
              ) : (
                <ChevronRight size={16} />
              ))}
          </button>
        )}

        {hasChildren && isExpanded && (
          <div className="bg-gray-700">
            {item.children!.map((child) => renderMenuItem(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-64 bg-gray-800 text-white flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center">
          <Store className="text-blue-400" size={32} />
          <div className="ml-3">
            <h1 className="text-xl font-bold">
              {storeInfo.name || "Modern POS"}
            </h1>
            {storeInfo.address && (
              <p className="text-gray-400 text-xs">{storeInfo.address}</p>
            )}
            {storeInfo.phone && (
              <p className="text-gray-400 text-xs">Tel: {storeInfo.phone}</p>
            )}
            {storeInfo.email && (
              <p className="text-gray-400 text-xs">{storeInfo.email}</p>
            )}
            <p className="text-gray-400 text-sm">v1.0.0</p>
          </div>
        </div>
      </div>

      {/* User Info */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center">
          <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
            <span className="text-sm font-semibold">
              {user?.username.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="ml-3">
            <p className="text-sm font-medium">{user?.username}</p>
            <p className="text-gray-400 text-xs capitalize">{user?.role}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto">
        <div className="py-2">
          {menuItems.map((item) => renderMenuItem(item))}
        </div>
      </nav>
    </div>
  );
};

export default Sidebar;
