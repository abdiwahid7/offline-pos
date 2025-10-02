import React, { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { ArrowDownCircle, ArrowUpCircle, BookOpen } from "lucide-react";
import { DatabaseService } from "../../services/DatabaseService";

interface StatementRow {
  id: string;
  date: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
}

const AccountStatement: React.FC = () => {
  const { user } = useAuth();
  if (!user || (user.role !== "admin" && user.role !== "manager")) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20">
        <BookOpen className="w-16 h-16 text-gray-400 mb-4" />
        <h2 className="text-2xl font-semibold text-gray-700 mb-2">
          Access Denied
        </h2>
        <p className="text-gray-500">
          You do not have permission to view this page.
        </p>
      </div>
    );
  }
  const [rows, setRows] = useState<StatementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    opening: 0,
    totalDebit: 0,
    totalCredit: 0,
    closing: 0,
  });
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const db = DatabaseService.getInstance();
      // All sales (cash and credit)
      let salesQuery = `SELECT id, created_at as date, CASE WHEN payment_method = 'cash' THEN 'Cash Sale' ELSE 'Credit Sale' END as description, 0 as debit, total_amount as credit FROM sales`;
      let purchasesQuery = `SELECT id, created_at as date, 'Purchase' as description, total_amount as debit, 0 as credit FROM purchases`;
      let custPaymentsQuery = `SELECT id, created_at as date, 'Customer Payment' as description, amount as debit, 0 as credit FROM customer_payments`;
      let suppPaymentsQuery = `SELECT id, created_at as date, 'Supplier Payment' as description, amount as debit, 0 as credit FROM supplier_payments`;

      // Add date filters if set
      const dateFilter = (table: string) => {
        const cond = [];
        if (fromDate) cond.push(`${table}.created_at >= '${fromDate}'`);
        if (toDate) cond.push(`${table}.created_at <= '${toDate}'`);
        return cond.length ? " WHERE " + cond.join(" AND ") : "";
      };
      salesQuery += dateFilter("sales");
      purchasesQuery += dateFilter("purchases");
      custPaymentsQuery += dateFilter("customer_payments");
      suppPaymentsQuery += dateFilter("supplier_payments");

      const sales = await db.query(salesQuery);
      const purchases = await db.query(purchasesQuery);
      const custPayments = await db.query(custPaymentsQuery);
      const suppPayments = await db.query(suppPaymentsQuery);

      // Combine and sort by date
      let allRows = [
        ...sales,
        ...purchases,
        ...custPayments,
        ...suppPayments,
      ].map(
        (row: {
          id: string | number;
          date: string;
          description: string;
          debit: number;
          credit: number;
        }) => ({
          id: String(row.id),
          date: row.date ? row.date.split("T")[0] : "",
          description: row.description,
          debit: Number(row.debit) || 0,
          credit: Number(row.credit) || 0,
        })
      );

      // Apply search filter
      if (search) {
        const s = search.toLowerCase();
        allRows = allRows.filter((row) =>
          row.description.toLowerCase().includes(s)
        );
      }

      allRows = allRows.sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );

      // Calculate running balance
      let balance = 0;
      let opening = 0;
      let totalDebit = 0;
      let totalCredit = 0;
      const withBalance = allRows.map((row) => {
        balance += row.credit - row.debit;
        totalDebit += row.debit;
        totalCredit += row.credit;
        return { ...row, balance };
      });
      if (withBalance.length > 0)
        opening =
          withBalance[0].balance -
          (withBalance[0].credit - withBalance[0].debit);
      setRows(withBalance);
      setSummary({
        opening,
        totalDebit,
        totalCredit,
        closing: balance,
      });
    } catch {
      setRows([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line
  }, []);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Account Statement - Detailed
        </h1>
        <p className="text-gray-600">Detailed financial account statements</p>
      </div>

      {/* Search & Filter */}
      <div className="bg-white p-4 rounded-lg shadow-sm border mb-6 flex flex-col md:flex-row md:items-end gap-4">
        <div className="flex flex-col">
          <label className="text-xs text-gray-500 mb-1">Search</label>
          <input
            type="text"
            className="border rounded px-3 py-2 w-48"
            placeholder="Description or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-col">
          <label className="text-xs text-gray-500 mb-1">From</label>
          <input
            type="date"
            className="border rounded px-3 py-2 w-40"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
        </div>
        <div className="flex flex-col">
          <label className="text-xs text-gray-500 mb-1">To</label>
          <input
            type="date"
            className="border rounded px-3 py-2 w-40"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
        <button
          className="bg-blue-600 text-white px-6 py-2 rounded shadow hover:bg-blue-700 mt-4 md:mt-0"
          onClick={fetchData}
        >
          Search
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow-sm border flex items-center gap-3">
          <BookOpen className="h-8 w-8 text-blue-600" />
          <div>
            <p className="text-sm font-medium text-gray-500">Opening Balance</p>
            <p className="text-xl font-bold text-gray-900">
              {`KSH ${summary.opening.toLocaleString()}`}
            </p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border flex items-center gap-3">
          <ArrowDownCircle className="h-8 w-8 text-red-600" />
          <div>
            <p className="text-sm font-medium text-gray-500">Total Debits</p>
            <p className="text-xl font-bold text-gray-900">
              {`KSH ${summary.totalDebit.toLocaleString()}`}
            </p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border flex items-center gap-3">
          <ArrowUpCircle className="h-8 w-8 text-green-600" />
          <div>
            <p className="text-sm font-medium text-gray-500">Total Credits</p>
            <p className="text-xl font-bold text-gray-900">
              {`KSH ${summary.totalCredit.toLocaleString()}`}
            </p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border flex items-center gap-3">
          <span className="h-8 w-8 text-indigo-600 font-bold text-lg flex items-center justify-center">
            KSH
          </span>
          <div>
            <p className="text-sm font-medium text-gray-500">Closing Balance</p>
            <p className="text-xl font-bold text-gray-900">
              {`KSH ${summary.closing.toLocaleString()}`}
            </p>
          </div>
        </div>
      </div>

      {/* Statement Table */}
      <div className="bg-white rounded-lg shadow-sm border overflow-x-auto max-h-[400px] overflow-y-auto">
        <table className="min-w-full text-xs md:text-sm">
          <thead className="bg-gray-100 sticky top-0 z-10">
            <tr>
              <th className="px-4 py-2 text-left">Date</th>
              <th className="px-4 py-2 text-left">Description</th>
              <th className="px-4 py-2 text-right">Debit</th>
              <th className="px-4 py-2 text-right">Credit</th>
              <th className="px-4 py-2 text-right">Balance</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center py-8 text-gray-400">
                  Loading account statement...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-8 text-gray-400">
                  No account statement data found.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id + "-" + row.date + "-" + row.description}
                  className="hover:bg-gray-50"
                >
                  <td className="px-4 py-2 whitespace-nowrap">{row.date}</td>
                  <td className="px-4 py-2 whitespace-nowrap">
                    {row.description}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-right text-red-600">
                    {row.debit ? row.debit.toLocaleString() : ""}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-right text-green-600">
                    {row.credit ? row.credit.toLocaleString() : ""}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-right font-semibold">
                    {row.balance.toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AccountStatement;
