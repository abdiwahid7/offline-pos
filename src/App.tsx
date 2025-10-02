// Apply dark mode on app load
if (localStorage.getItem("darkMode") === "true") {
  document.body.classList.add("dark");
}
import EditItemGroup from "./pages/items/EditItemGroup";
<Route path="/login" element={<Login />} />;
import Logout from "./pages/Logout";
import EditSupplier from "./pages/suppliers/EditSupplier";
import React, { useEffect } from "react";
import {
  HashRouter as Router,
  Routes,
  Route,
  useNavigate,
} from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Dashboard from "./pages/Dashboard";
import POS from "./pages/POS";
import Products from "./pages/Products";
import Customers from "./pages/Customers";
import Suppliers from "./pages/Suppliers";
import Reports from "./pages/Reports";
import Finance from "./pages/Finance";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import Register from "./pages/Register";

// File Module Components
import Users from "./pages/Users";

// Items Module Components
import NewProductGroup from "./pages/items/NewProductGroup";
import NewProductSubGroup from "./pages/items/NewProductSubGroup";
import ListItemGroups from "./pages/items/ListItemGroups";
import NewItem from "./pages/items/NewItem";
import QuickSearch from "./pages/items/QuickSearch";
import QuickSearchBalances from "./pages/items/QuickSearchBalances";
import ViewSellingPrice from "./pages/items/ViewSellingPrice";
import ItemsBuyingPrice from "./pages/items/ItemsBuyingPrice";
import ItemsLowStock from "./pages/items/ItemsLowStock";
import ListUnits from "./pages/items/ListUnits";
import AdjustStock from "./pages/items/AdjustStock";
import QuickPurchase from "./pages/items/QuickPurchase";
import TransformStock from "./pages/items/TransformStock";
import ItemJournal from "./pages/items/ItemJournal";
import ItemsValue from "./pages/items/ItemsValue";
import HSCodes from "./pages/items/HSCodes";

// Suppliers Module Components
import NewSupplier from "./pages/suppliers/NewSupplier";
import SuppliersList from "./pages/suppliers/SuppliersList";
import ReceiveGoods from "./pages/suppliers/ReceiveGoods";
import SupplierDashboard from "./pages/suppliers/SupplierDashboard";
import GoodsReceivedList from "./pages/suppliers/GoodsReceivedList";
import ReturnGoods from "./pages/suppliers/ReturnGoods";
import SupplierReturnedGoodsList from "./pages/suppliers/ReturnedGoodsList";
import MakePaymentToSupplier from "./pages/suppliers/MakePaymentToSupplier";
import ReceiveCashFromSupplier from "./pages/suppliers/ReceiveCashFromSupplier";
import ModifySupplierStatement from "./pages/suppliers/ModifySupplierStatement";
import PaymentsReceiptsList from "./pages/suppliers/PaymentsReceiptsList";
import SupplierStatement from "./pages/suppliers/SupplierStatement";

// Customers Module Components
import NewCustomer from "./pages/customers/NewCustomer";
import CustomersList from "./pages/customers/CustomersList";
import NewSalesReturn from "./pages/customers/NewSalesReturn";
import ReturnedSalesList from "./pages/customers/ReturnedSalesList";
import ListInvoices from "./pages/customers/ListInvoices";
import CashSalesList from "./pages/customers/CashSalesList";
import CreditSalesList from "./pages/customers/CreditSalesList";
import UninvoicedCredit from "./pages/customers/UninvoicedCredit";
import ReceivePayment from "./pages/customers/ReceivePayment";
import GiveCash from "./pages/customers/GiveCash";
import AdjustStatement from "./pages/customers/AdjustStatement";
import PaymentsPayouts from "./pages/customers/PaymentsPayouts";
import CustomersBalances from "./pages/customers/CustomersBalances";
import CustomerStatement from "./pages/customers/CustomerStatement";

// Loyalty Module Components
import LoyaltyCustomersList from "./pages/customers/loyalty/LoyaltyCustomersList";
import LoyaltyPointsManagement from "./pages/customers/loyalty/LoyaltyPointsManagement";
import LoyaltyRewards from "./pages/customers/loyalty/LoyaltyRewards";

// Reports Module Components
import DailyCashSales from "./pages/reports/DailyCashSales";
import CashSalesPeriod from "./pages/reports/CashSalesPeriod";
import CashSalesCustomer from "./pages/reports/CashSalesCustomer";
import CashSalesItem from "./pages/reports/CashSalesItem";
import CashSalesDay from "./pages/reports/CashSalesDay";
import CashSalesVendor from "./pages/reports/CashSalesVendor";
import DailyCreditSales from "./pages/reports/DailyCreditSales";
import CreditSalesPeriod from "./pages/reports/CreditSalesPeriod";
import CreditSalesCustomer from "./pages/reports/CreditSalesCustomer";
import CreditSalesSummaryCustomer from "./pages/reports/CreditSalesSummaryCustomer";
import CreditSalesSummaryItem from "./pages/reports/CreditSalesSummaryItem";
import CreditSalesSummaryDay from "./pages/reports/CreditSalesSummaryDay";
import CreditSalesVendor from "./pages/reports/CreditSalesVendor";
import AllDailySales from "./pages/reports/AllDailySales";
import AllDailySalesBalance from "./pages/reports/AllDailySalesBalance";
import AllSalesPeriod from "./pages/reports/AllSalesPeriod";
import AllSalesSummaryItem from "./pages/reports/AllSalesSummaryItem";
import AllSalesSummaryVendor from "./pages/reports/AllSalesSummaryVendor";
import CombinedSalesVendor from "./pages/reports/CombinedSalesVendor";
import SalesReturnsSummary from "./pages/reports/SalesReturnsSummary";
import SalesReturnsReceipt from "./pages/reports/SalesReturnsReceipt";
import DeletedCreditSales from "./pages/reports/DeletedCreditSales";
import DeletedCashSales from "./pages/reports/DeletedCashSales";
import ItemsTakenOut from "./pages/reports/ItemsTakenOut";
import ItemsTransformed from "./pages/reports/ItemsTransformed";
import PurchasesCashier from "./pages/reports/PurchasesCashier";
import PurchasesVendor from "./pages/reports/PurchasesVendor";
import ReorderReport from "./pages/reports/ReorderReport";
import SalesAnalysis from "./pages/reports/analysis/SalesAnalysis";
import ProfitAnalysis from "./pages/reports/analysis/ProfitAnalysis";
import CustomerAnalysis from "./pages/reports/analysis/CustomerAnalysis";

import VoidedSales from "./pages/reports/VoidedSales";

// Finance Module Components
import AccountStatement from "./pages/finance/AccountStatement";
import BalanceSheet from "./pages/finance/BalanceSheet";
import AgingReceivables from "./pages/finance/aging/AgingReceivables";
import AgingPayables from "./pages/finance/aging/AgingPayables";

// Tools Module Components
import PrintTillCash from "./pages/tools/PrintTillCash";
import PrintTillCredit from "./pages/tools/PrintTillCredit";

// Help Module Components
import About from "./pages/help/About";

import { AuthProvider, useAuth } from "./contexts/AuthContext";

function AppContent() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Define handleNavigate outside useEffect to keep reference stable
  const handleNavigate = React.useCallback(
    (_event: unknown, route: string) => {
      navigate(route);
    },
    [navigate]
  );

  useEffect(() => {
    if (window.electronAPI) {
      // Remove any previous listener before adding
      window.electronAPI.removeNavigateListener(handleNavigate);
      window.electronAPI.onNavigate(handleNavigate);
      return () => {
        window.electronAPI.removeNavigateListener(handleNavigate);
      };
    }
  }, [handleNavigate]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Ignore if typing in input fields or textareas
      if (
        event.target &&
        ((event.target as HTMLElement).tagName === "INPUT" ||
          (event.target as HTMLElement).tagName === "TEXTAREA")
      ) {
        return;
      }
      // Check for Ctrl + letter shortcuts
      if (event.ctrlKey) {
        const key = event.key.toUpperCase();
        switch (key) {
          case "D":
            event.preventDefault();
            navigate("/");
            break;
          // Removed Ctrl+F shortcut for /change-password
          case "I":
            event.preventDefault();
            navigate("/items/groups");
            break;
          case "S":
            event.preventDefault();
            navigate("/suppliers/dashboard");
            break;
          case "C":
            event.preventDefault();
            navigate("/customers/list");
            break;
            // case "R":
            //   event.preventDefault();
            //   navigate("/reports/daily-cash-sales");
            break;
          // Add more shortcuts as needed
          default:
            break;
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate]);

  // Always provide a /login and /register route for navigation
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900 transition-colors duration-300">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <Routes>
          <Route path="/logout" element={<Logout />} />
          <Route path="/" element={<Dashboard />} />

          {/* File Routes */}
          <Route path="/users" element={<Users />} />

          {/* Items Routes */}
          <Route path="/items/new-group" element={<NewProductGroup />} />
          <Route path="/items/edit-group/:id" element={<EditItemGroup />} />
          <Route path="/items/new-subgroup" element={<NewProductSubGroup />} />
          <Route path="/items/groups" element={<ListItemGroups />} />
          <Route path="/items/new" element={<NewItem />} />
          <Route path="/items/search" element={<QuickSearch />} />
          <Route
            path="/items/search-balances"
            element={<QuickSearchBalances />}
          />
          <Route path="/items/selling-prices" element={<ViewSellingPrice />} />
          <Route path="/items/buying-prices" element={<ItemsBuyingPrice />} />
          <Route path="/items/low-stock" element={<ItemsLowStock />} />
          <Route path="/items/units" element={<ListUnits />} />
          <Route path="/items/adjust-stock" element={<AdjustStock />} />
          <Route path="/items/quick-purchase" element={<QuickPurchase />} />
          <Route path="/items/transform" element={<TransformStock />} />
          <Route path="/items/journal" element={<ItemJournal />} />
          <Route path="/items/values" element={<ItemsValue />} />
          <Route path="/items/hs-codes" element={<HSCodes />} />

          {/* Suppliers Routes */}
          <Route path="/suppliers/new" element={<NewSupplier />} />
          <Route path="/suppliers/list" element={<SuppliersList />} />
          <Route path="/suppliers/edit/:id" element={<EditSupplier />} />
          <Route path="/suppliers/receive-goods" element={<ReceiveGoods />} />
          <Route
            path="/suppliers/goods-received"
            element={<GoodsReceivedList />}
          />
          <Route path="/suppliers/return-goods" element={<ReturnGoods />} />
          <Route
            path="/suppliers/returned-goods"
            element={<SupplierReturnedGoodsList />}
          />
          <Route
            path="/suppliers/make-payment"
            element={<MakePaymentToSupplier />}
          />
          <Route
            path="/suppliers/receive-cash"
            element={<ReceiveCashFromSupplier />}
          />
          <Route
            path="/suppliers/modify-statement"
            element={<ModifySupplierStatement />}
          />
          <Route
            path="/suppliers/payments-receipts"
            element={<PaymentsReceiptsList />}
          />
          <Route path="/suppliers/statement" element={<SupplierStatement />} />
          <Route path="/suppliers/dashboard" element={<SupplierDashboard />} />

          {/* Customers Routes */}
          <Route path="/customers/new" element={<NewCustomer />} />
          <Route path="/customers/list" element={<CustomersList />} />
          <Route path="/customers/sales-return" element={<NewSalesReturn />} />
          <Route
            path="/customers/returned-sales"
            element={<ReturnedSalesList />}
          />
          <Route path="/customers/invoices" element={<ListInvoices />} />
          <Route path="/customers/cash-sales" element={<CashSalesList />} />
          <Route path="/customers/credit-sales" element={<CreditSalesList />} />
          <Route
            path="/customers/uninvoiced-credit"
            element={<UninvoicedCredit />}
          />
          <Route
            path="/customers/receive-payment"
            element={<ReceivePayment />}
          />
          <Route path="/customers/give-cash" element={<GiveCash />} />
          <Route
            path="/customers/adjust-statement"
            element={<AdjustStatement />}
          />
          <Route
            path="/customers/payments-payouts"
            element={<PaymentsPayouts />}
          />
          <Route path="/customers/balances" element={<CustomersBalances />} />

          <Route path="/customers/statement" element={<CustomerStatement />} />

          {/* Loyalty Customers Dashboards */}
          <Route
            path="/customers/loyalty/list"
            element={<LoyaltyCustomersList />}
          />
          <Route
            path="/customers/loyalty/points"
            element={<LoyaltyPointsManagement />}
          />
          <Route
            path="/customers/loyalty/rewards"
            element={<LoyaltyRewards />}
          />

          {/* Reports Routes */}
          <Route
            path="/reports/daily-cash-sales"
            element={<DailyCashSales />}
          />
          <Route
            path="/reports/cash-sales-period"
            element={<CashSalesPeriod />}
          />
          <Route
            path="/reports/cash-sales-customer"
            element={<CashSalesCustomer />}
          />
          <Route path="/reports/cash-sales-item" element={<CashSalesItem />} />
          <Route path="/reports/cash-sales-day" element={<CashSalesDay />} />
          <Route
            path="/reports/cash-sales-vendor"
            element={<CashSalesVendor />}
          />
          <Route
            path="/reports/daily-credit-sales"
            element={<DailyCreditSales />}
          />
          <Route
            path="/reports/credit-sales-period"
            element={<CreditSalesPeriod />}
          />
          <Route
            path="/reports/credit-sales-customer"
            element={<CreditSalesCustomer />}
          />
          <Route
            path="/reports/credit-sales-summary-customer"
            element={<CreditSalesSummaryCustomer />}
          />
          <Route
            path="/reports/credit-sales-summary-item"
            element={<CreditSalesSummaryItem />}
          />
          <Route
            path="/reports/credit-sales-summary-day"
            element={<CreditSalesSummaryDay />}
          />
          <Route
            path="/reports/credit-sales-vendor"
            element={<CreditSalesVendor />}
          />
          <Route path="/reports/all-daily-sales" element={<AllDailySales />} />
          <Route
            path="/reports/all-daily-sales-balance"
            element={<AllDailySalesBalance />}
          />
          <Route
            path="/reports/all-sales-period"
            element={<AllSalesPeriod />}
          />
          <Route
            path="/reports/all-sales-summary-item"
            element={<AllSalesSummaryItem />}
          />
          <Route
            path="/reports/all-sales-summary-vendor"
            element={<AllSalesSummaryVendor />}
          />
          <Route
            path="/reports/combined-sales-vendor"
            element={<CombinedSalesVendor />}
          />
          <Route
            path="/reports/sales-returns-summary"
            element={<SalesReturnsSummary />}
          />
          <Route
            path="/reports/sales-returns-receipt"
            element={<SalesReturnsReceipt />}
          />
          <Route
            path="/reports/deleted-credit-sales"
            element={<DeletedCreditSales />}
          />
          <Route
            path="/reports/deleted-cash-sales"
            element={<DeletedCashSales />}
          />
          <Route path="/reports/items-taken-out" element={<ItemsTakenOut />} />
          <Route
            path="/reports/items-transformed"
            element={<ItemsTransformed />}
          />
          <Route
            path="/reports/purchases-cashier"
            element={<PurchasesCashier />}
          />
          <Route
            path="/reports/purchases-vendor"
            element={<PurchasesVendor />}
          />
          <Route path="/reports/reorder-report" element={<ReorderReport />} />
          <Route path="/reports/analysis/sales" element={<SalesAnalysis />} />
          <Route path="/reports/analysis/profit" element={<ProfitAnalysis />} />
          <Route
            path="/reports/analysis/customer"
            element={<CustomerAnalysis />}
          />

          <Route path="/reports/voided-sales" element={<VoidedSales />} />

          {/* Finance Routes */}
          <Route
            path="/finance/account-statement"
            element={<AccountStatement />}
          />
          <Route path="/finance/balance-sheet" element={<BalanceSheet />} />
          <Route
            path="/finance/aging/receivables"
            element={<AgingReceivables />}
          />
          <Route path="/finance/aging/payables" element={<AgingPayables />} />

          {/* Tools Routes */}
          <Route path="/tools/print-till-cash" element={<PrintTillCash />} />
          <Route
            path="/tools/print-till-credit"
            element={<PrintTillCredit />}
          />

          {/* Help Routes */}
          <Route path="/help/about" element={<About />} />

          {/* Legacy Routes */}
          <Route path="/pos" element={<POS />} />
          <Route path="/products" element={<Products />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/suppliers" element={<Suppliers />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/finance" element={<Finance />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;
