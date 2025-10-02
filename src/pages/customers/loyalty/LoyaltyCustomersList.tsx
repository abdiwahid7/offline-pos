import React, { useEffect, useState } from "react";

interface LoyaltyCustomer {
  id: number;
  name: string;
  email: string;
  phone: string;
  loyaltyPoints: number;
}

interface LoyaltyTransaction {
  id: number;
  points: number;
  type: string;
  reason: string;
  notes: string;
  transaction_date: string;
}

const LoyaltyCustomersList: React.FC = () => {
  const [customers, setCustomers] = useState<LoyaltyCustomer[]>([]);
  const [loading, setLoading] = useState(false);
  const [adjustingId, setAdjustingId] = useState<number | null>(null);
  const [adjustValue, setAdjustValue] = useState(0);
  const [adjustType, setAdjustType] = useState<"add" | "remove">("add");
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const [adjustLoading, setAdjustLoading] = useState(false);
  const [historyId, setHistoryId] = useState<number | null>(null);
  const [history, setHistory] = useState<LoyaltyTransaction[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [redeemId, setRedeemId] = useState<number | null>(null);
  const [rewards, setRewards] = useState<
    { id: number; points: number; reward: string }[]
  >([]);
  const [redeemRewardId, setRedeemRewardId] = useState<number | null>(null);
  const [redeemLoading, setRedeemLoading] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemSuccess, setRedeemSuccess] = useState<string | null>(null);
  // Fetch available rewards
  const fetchRewards = async () => {
    setRewards([]);
    if (window.electronAPI) {
      const res = await window.electronAPI.invoke("loyalty-rewards-list");
      if (res.success) setRewards(res.rewards || []);
    }
  };

  // Handle reward redemption
  const handleRedeem = async (customerId: number) => {
    setRedeemLoading(true);
    setRedeemError(null);
    setRedeemSuccess(null);
    try {
      if (!redeemRewardId) {
        setRedeemError("Select a reward");
        setRedeemLoading(false);
        return;
      }
      const reward = rewards.find((r) => r.id === redeemRewardId);
      if (!reward) {
        setRedeemError("Invalid reward");
        setRedeemLoading(false);
        return;
      }
      if (window.electronAPI) {
        const res = await window.electronAPI.invoke("loyalty-redeem", {
          customerId,
          points: reward.points,
          reward: reward.reward,
          rewardId: reward.id,
          userId: null,
        });
        if (res.success) {
          setRedeemSuccess("Reward redeemed!");
          setCustomers((prev) =>
            prev.map((c) =>
              c.id === customerId
                ? { ...c, loyaltyPoints: c.loyaltyPoints - reward.points }
                : c
            )
          );
        } else {
          setRedeemError(res.message || "Failed to redeem");
        }
      }
    } catch {
      setRedeemError("Error redeeming reward");
    }
    setRedeemLoading(false);
  };
  // Fetch transaction history for a customer
  const fetchHistory = async (customerId: number) => {
    setHistoryLoading(true);
    setHistoryError(null);
    setHistory([]);
    try {
      if (window.electronAPI) {
        const res = await window.electronAPI.invoke(
          "loyalty-transaction-history",
          { customerId }
        );
        if (res.success) setHistory(res.transactions || []);
        else setHistoryError(res.message || "Failed to fetch history");
      }
    } catch {
      setHistoryError("Error fetching history");
    }
    setHistoryLoading(false);
  };

  useEffect(() => {
    const fetchLoyaltyCustomers = async () => {
      setLoading(true);
      try {
        if (window.electronAPI) {
          const result = await window.electronAPI.query(
            `SELECT id, name, email, phone, loyalty_points FROM customers WHERE loyalty_points > 0 ORDER BY loyalty_points DESC`
          );
          setCustomers(result || []);
        }
      } catch (e) {
        setCustomers([]);
      }
      setLoading(false);
    };
    fetchLoyaltyCustomers();
  }, []);

  // Handle point adjustment
  const handleAdjustPoints = async (customerId: number) => {
    setAdjustLoading(true);
    setAdjustError(null);
    try {
      if (!adjustValue || adjustValue <= 0) {
        setAdjustError("Enter a positive number");
        setAdjustLoading(false);
        return;
      }
      if (window.electronAPI) {
        const res = await window.electronAPI.invoke("loyalty-adjust-points", {
          customerId,
          points: adjustType === "add" ? adjustValue : -adjustValue,
          type: adjustType,
          reason: "Manual adjustment",
          notes: "",
          userId: null,
        });
        if (res.success) {
          setCustomers((prev) =>
            prev.map((c) =>
              c.id === customerId ? { ...c, loyaltyPoints: res.newPoints } : c
            )
          );
          setAdjustingId(null);
          setAdjustValue(0);
        } else {
          setAdjustError(res.message || "Failed to adjust points");
        }
      }
    } catch {
      setAdjustError("Error adjusting points");
    }
    setAdjustLoading(false);
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Loyalty Customers Dashboard</h1>
      <p className="text-gray-600 mb-4">
        All customers with loyalty points are listed below. You can manually add
        or remove points for any customer.
      </p>
      <div className="bg-white rounded-lg shadow p-4">
        <table className="min-w-full text-sm border">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-2 py-2 border">Name</th>
              <th className="px-2 py-2 border">Email</th>
              <th className="px-2 py-2 border">Phone</th>
              <th className="px-2 py-2 border">Loyalty Points</th>
              <th className="px-2 py-2 border">Adjust Points</th>
              <th className="px-2 py-2 border">History</th>
              <th className="px-2 py-2 border">Redeem</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center py-8">
                  Loading...
                </td>
              </tr>
            ) : customers.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-8 text-gray-400">
                  No loyalty customers found.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.id} className="hover:bg-blue-50 transition">
                  <td className="border px-2 py-1">{c.name}</td>
                  <td className="border px-2 py-1">{c.email}</td>
                  <td className="border px-2 py-1">{c.phone}</td>
                  <td className="border px-2 py-1 text-blue-700 font-bold">
                    {c.loyaltyPoints}
                  </td>
                  <td className="border px-2 py-1">
                    {adjustingId === c.id ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex gap-1">
                          <select
                            value={adjustType}
                            onChange={(e) =>
                              setAdjustType(e.target.value as "add" | "remove")
                            }
                            className="border rounded px-1 py-0.5"
                          >
                            <option value="add">Add</option>
                            <option value="remove">Remove</option>
                          </select>
                          <input
                            type="number"
                            min={1}
                            value={adjustValue}
                            onChange={(e) =>
                              setAdjustValue(Number(e.target.value))
                            }
                            className="border rounded px-1 py-0.5 w-16"
                          />
                          <button
                            disabled={adjustLoading}
                            onClick={() => handleAdjustPoints(c.id)}
                            className="bg-blue-600 text-white px-2 py-0.5 rounded hover:bg-blue-700 disabled:opacity-50"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => {
                              setAdjustingId(null);
                              setAdjustError(null);
                            }}
                            className="ml-1 text-gray-500 hover:text-red-600"
                          >
                            Cancel
                          </button>
                        </div>
                        {adjustError && (
                          <div className="text-xs text-red-600">
                            {adjustError}
                          </div>
                        )}
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setAdjustingId(c.id);
                          setAdjustValue(0);
                          setAdjustType("add");
                          setAdjustError(null);
                        }}
                        className="bg-gray-200 px-2 py-0.5 rounded hover:bg-blue-100"
                      >
                        Adjust
                      </button>
                    )}
                  </td>
                  <td className="border px-2 py-1">
                    <button
                      onClick={() => {
                        setHistoryId(c.id);
                        fetchHistory(c.id);
                      }}
                      className="bg-gray-200 px-2 py-0.5 rounded hover:bg-blue-100"
                    >
                      View
                    </button>
                  </td>
                  <td className="border px-2 py-1">
                    <button
                      onClick={() => {
                        setRedeemId(c.id);
                        setRedeemRewardId(null);
                        setRedeemError(null);
                        setRedeemSuccess(null);
                        fetchRewards();
                      }}
                      className="bg-green-200 px-2 py-0.5 rounded hover:bg-green-300"
                    >
                      Redeem
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {/* Transaction History Modal */}
      {historyId && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-2xl relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-red-600"
              onClick={() => {
                setHistoryId(null);
                setHistory([]);
              }}
            >
              &times;
            </button>
            <h2 className="text-xl font-bold mb-2">Loyalty Point History</h2>
            {historyLoading ? (
              <div className="py-8 text-center">Loading...</div>
            ) : historyError ? (
              <div className="py-8 text-center text-red-600">
                {historyError}
              </div>
            ) : history.length === 0 ? (
              <div className="py-8 text-center text-gray-400">
                No transactions found.
              </div>
            ) : (
              <table className="min-w-full text-sm border mb-2">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-2 py-1 border">Date</th>
                    <th className="px-2 py-1 border">Type</th>
                    <th className="px-2 py-1 border">Points</th>
                    <th className="px-2 py-1 border">Reason</th>
                    <th className="px-2 py-1 border">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((t) => (
                    <tr key={t.id}>
                      <td className="border px-2 py-1">
                        {new Date(t.transaction_date).toLocaleString()}
                      </td>
                      <td className="border px-2 py-1">{t.type}</td>
                      <td className="border px-2 py-1 text-blue-700 font-bold">
                        {t.points}
                      </td>
                      <td className="border px-2 py-1">{t.reason}</td>
                      <td className="border px-2 py-1">{t.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
      {/* Reward Redemption Modal */}
      {redeemId && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md relative">
            <button
              className="absolute top-2 right-2 text-gray-500 hover:text-red-600"
              onClick={() => {
                setRedeemId(null);
                setRedeemRewardId(null);
                setRedeemError(null);
                setRedeemSuccess(null);
              }}
            >
              &times;
            </button>
            <h2 className="text-xl font-bold mb-2">Redeem Reward</h2>
            <div className="mb-2">
              Select a reward to redeem for this customer:
            </div>
            <select
              className="border rounded px-2 py-1 w-full mb-2"
              value={redeemRewardId || ""}
              onChange={(e) => setRedeemRewardId(Number(e.target.value))}
            >
              <option value="">-- Select Reward --</option>
              {rewards.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.reward} ({r.points} pts)
                </option>
              ))}
            </select>
            {redeemError && (
              <div className="text-xs text-red-600 mb-2">{redeemError}</div>
            )}
            {redeemSuccess && (
              <div className="text-xs text-green-600 mb-2">{redeemSuccess}</div>
            )}
            <button
              disabled={redeemLoading}
              onClick={() => handleRedeem(redeemId)}
              className="bg-green-600 text-white px-4 py-1 rounded hover:bg-green-700 disabled:opacity-50"
            >
              Redeem
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoyaltyCustomersList;
