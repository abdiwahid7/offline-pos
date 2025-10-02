import React, { useState, useEffect } from "react";
import {
  Users as UsersIcon,
  UserPlus,
  Edit2,
  Trash2,
  Shield,
  User as UserIcon,
  Settings,
  X,
  Bell,
  CheckCircle,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

interface AppUser {
  id: number;
  username: string;
  name: string;
  role: string;
  email: string;
  department: string;
  last_login: string | null;
  status: string;
  invite_pending: number;
  created_at: string;
}

const Users: React.FC = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<AppUser[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [showPendingModal, setShowPendingModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailsUser, setDetailsUser] = useState<AppUser | null>(null);
  const openDetailsModal = (user: AppUser) => {
    setDetailsUser(user);
    setShowDetailsModal(true);
  };
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [formData, setFormData] = useState<{
    username: string;
    password: string;
    name: string;
    role: string;
    email: string;
    department: string;
    status: string;
    invite_pending: number;
  }>({
    username: "",
    password: "",
    name: "",
    role: "cashier",
    email: "",
    department: "",
    status: "active",
    invite_pending: 0,
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Only allow admin or manager to view this page
  if (!user || (user.role !== "admin" && user.role !== "manager")) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20">
        <Shield className="w-16 h-16 text-gray-400 mb-4" />
        <h2 className="text-2xl font-semibold text-gray-700 mb-2">
          Access Denied
        </h2>
        <p className="text-gray-500">
          You do not have permission to view this page.
        </p>
      </div>
    );
  }

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    // Handle focus events to prevent input hanging
    const handleFocus = () => {
      // Force reflow to fix input issues
      document.body.style.display = "none";
      document.body.offsetHeight; // Trigger reflow
      document.body.style.display = "";
    };

    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, []);

  // Summary metrics
  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === "active").length;
  const adminUsers = users.filter((u) => u.role === "admin").length;
  const pendingUsers: AppUser[] = users.filter(
    (u: AppUser) => u.invite_pending
  );
  const pendingInvites = pendingUsers.length;

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      if (!window.electronAPI) {
        throw new Error("Electron API not available");
      }
      const result = await window.electronAPI.invoke("get-users");
      if (result.success) {
        setUsers(result.users);
      } else {
        setError("Failed to load users");
      }
    } catch (err) {
      setError("Failed to load users");
      console.error("Load users error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formData.username || !formData.password || !formData.name) {
      setError("Please fill in all fields");
      return;
    }

    try {
      if (!window.electronAPI) {
        throw new Error("Electron API not available");
      }

      const result = await window.electronAPI.registerUser({
        username: formData.username,
        password: formData.password,
        name: formData.name,
        role: formData.role,
        email: formData.email,
        department: formData.department,
        status: formData.status,
        invite_pending: formData.invite_pending,
      });

      if (result.success) {
        setSuccess("User added successfully");
        setShowAddModal(false);
        setFormData({
          username: "",
          password: "",
          name: "",
          role: "cashier",
          email: "",
          department: "",
          status: "active",
          invite_pending: 0,
        });
        loadUsers();
      } else {
        setError(result.message || "Failed to add user");
      }
    } catch (err) {
      setError("Failed to add user");
      console.error("Add user error:", err);
    }
  };

  const handleEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!editingUser || !formData.username || !formData.name) {
      setError("Please fill in all fields");
      return;
    }

    try {
      if (!window.electronAPI) {
        throw new Error("Electron API not available");
      }

      const result = await window.electronAPI.invoke("update-user", {
        id: editingUser.id,
        username: formData.username,
        name: formData.name,
        role: formData.role,
        email: formData.email,
        department: formData.department,
        status: formData.status,
        invite_pending: formData.invite_pending,
      });

      if (result.success) {
        setSuccess("User updated successfully");
        setShowEditModal(false);
        setEditingUser(null);
        setFormData({
          username: "",
          password: "",
          name: "",
          role: "cashier",
          email: "",
          department: "",
          status: "active",
          invite_pending: 0,
        });
        loadUsers();
      } else {
        setError(result.message || "Failed to update user");
      }
    } catch (err) {
      setError("Failed to update user");
      console.error("Update user error:", err);
    }
  };

  const handleDeleteUser = (userId: number) => {
    setConfirmDialog({
      open: true,
      message: "Are you sure you want to delete this user?",
      onConfirm: async () => {
        try {
          if (!window.electronAPI)
            throw new Error("Electron API not available");
          const result = await window.electronAPI.invoke("delete-user", userId);
          if (result.success) {
            setToast({ type: "success", message: "User deleted successfully" });
            loadUsers();
          } else {
            setToast({
              type: "error",
              message: result.message || "Failed to delete user",
            });
          }
        } catch (err) {
          setToast({ type: "error", message: "Failed to delete user" });
        }
        setConfirmDialog(null);
      },
    });
  };

  const handleToggleStatus = (user: User) => {
    setConfirmDialog({
      open: true,
      message: `Are you sure you want to ${
        user.status === "active" ? "deactivate" : "activate"
      } this user?`,
      onConfirm: async () => {
        try {
          await window.electronAPI.invoke("update-user-status", {
            id: user.id,
            status: user.status === "active" ? "inactive" : "active",
          });
          setToast({
            type: "success",
            message: `User ${
              user.status === "active" ? "deactivated" : "activated"
            } successfully`,
          });
          loadUsers();
        } catch (err) {
          setToast({ type: "error", message: "Failed to update user status" });
        }
        setConfirmDialog(null);
      },
    });
  };

  const openEditModal = (user: User) => {
    setEditingUser(user);
    setFormData({
      username: user.username,
      password: "",
      name: user.name,
      role: user.role,
      email: user.email || "",
      department: user.department || "",
      status: user.status || "active",
      invite_pending: user.invite_pending || 0,
    });
    setShowEditModal(true);
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "admin":
        return <Shield size={16} className="text-red-500" />;
      case "manager":
        return <Settings size={16} className="text-blue-500" />;
      default:
        return <UserIcon size={16} className="text-gray-500" />;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-red-100 text-red-800";
      case "manager":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Summary Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4 flex flex-col items-center">
          <span className="text-2xl font-bold text-blue-700">{totalUsers}</span>
          <span className="text-gray-500 text-sm">Total Users</span>
        </div>
        <div className="bg-white rounded-lg shadow p-4 flex flex-col items-center">
          <span className="text-2xl font-bold text-green-700">
            {activeUsers}
          </span>
          <span className="text-gray-500 text-sm">Active Users</span>
        </div>
        <div className="bg-white rounded-lg shadow p-4 flex flex-col items-center">
          <span className="text-2xl font-bold text-red-700">{adminUsers}</span>
          <span className="text-gray-500 text-sm">Admins</span>
        </div>
        <div className="bg-white rounded-lg shadow p-4 flex flex-col items-center w-full">
          <span className="text-2xl font-bold text-yellow-600">
            {pendingInvites}
          </span>
          <span className="text-gray-500 text-sm">Pending Invites</span>
          {pendingUsers.length > 0 && (
            <div className="mt-2 w-full">
              <ul className="text-xs text-gray-700 divide-y divide-gray-200">
                {pendingUsers.slice(0, 3).map((u) => (
                  <li
                    key={u.id}
                    className="py-1 flex justify-between items-center"
                  >
                    <span>
                      {u.name}{" "}
                      <span className="text-gray-400">({u.username})</span>
                    </span>
                    <span className="text-yellow-600 font-semibold">
                      Pending
                    </span>
                  </li>
                ))}
              </ul>
              {pendingUsers.length > 3 && (
                <button
                  className="mt-2 text-blue-600 hover:underline text-xs"
                  onClick={() => setShowPendingModal(true)}
                >
                  View all pending invites
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <UsersIcon className="mr-3" size={28} />
            User Management
          </h1>
          <p className="text-gray-600 mt-1">
            Manage system users and their permissions
          </p>
        </div>
        <div className="flex flex-col md:flex-row gap-2 md:gap-4 items-center">
          <input
            type="text"
            placeholder="Search by name or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="manager">Manager</option>
            <option value="cashier">Cashier</option>
          </select>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
          >
            <UserPlus size={20} className="mr-2" />
            Add User
          </button>
          {pendingInvites > 0 && (
            <button
              onClick={() => setShowPendingModal(true)}
              className="relative bg-yellow-100 text-yellow-800 px-3 py-2 rounded-lg hover:bg-yellow-200 transition-colors flex items-center ml-2"
              title="Pending Invites"
            >
              <Bell size={20} className="mr-1" />
              Pending Invites
              <span className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full px-2 text-xs font-bold">
                {pendingInvites}
              </span>
            </button>
          )}
        </div>
      </div>
      {/* Pending Invites Modal */}
      {showPendingModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-lg shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Pending Invites
              </h3>
              <button
                onClick={() => setShowPendingModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>
            {pendingUsers.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                No pending invites.
              </div>
            ) : (
              <table className="min-w-full divide-y divide-gray-200 mb-4">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Name
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Username
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Email
                    </th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {pendingUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-2">{u.name}</td>
                      <td className="px-4 py-2">{u.username}</td>
                      <td className="px-4 py-2">{u.email}</td>
                      <td className="px-4 py-2">
                        <button
                          className="bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700 flex items-center"
                          onClick={async () => {
                            if (!window.electronAPI) return;
                            const result = await window.electronAPI.invoke(
                              "update-user",
                              { id: u.id, invite_pending: 0 }
                            );
                            if (result.success) {
                              setShowPendingModal(false);
                              setToast({
                                type: "success",
                                message: "User approved successfully",
                              });
                              loadUsers();
                            } else {
                              setToast({
                                type: "error",
                                message:
                                  result.message || "Failed to approve user",
                              });
                            }
                          }}
                          title="Approve User"
                        >
                          <CheckCircle size={16} className="mr-1" /> Approve
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Error/Success Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
          {success}
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                User
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Username
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Email
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Role
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Department
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Last Login
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Pending Invite
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users
              .filter(
                (u) =>
                  (!search ||
                    u.name.toLowerCase().includes(search.toLowerCase()) ||
                    u.email.toLowerCase().includes(search.toLowerCase())) &&
                  (!roleFilter || u.role === roleFilter)
              )
              .map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center">
                      <button
                        className="flex-shrink-0 h-10 w-10 focus:outline-none"
                        onClick={() => openDetailsModal(user)}
                        title="View Details"
                      >
                        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-700 text-lg">
                          {user.name
                            ? user.name
                                .split(" ")
                                .map((n) => n[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase()
                            : "?"}
                        </div>
                      </button>
                      <div className="ml-4">
                        <button
                          className="text-sm font-medium text-gray-900 hover:underline focus:outline-none"
                          onClick={() => openDetailsModal(user)}
                          title="View Details"
                        >
                          {user.name}
                        </button>
                      </div>
                    </div>
                  </td>
                  {/* User Details Modal */}
                  {showDetailsModal && detailsUser && (
                    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
                      <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6 relative animate-fade-in">
                        <button
                          className="absolute top-3 right-3 text-gray-400 hover:text-gray-700 focus:outline-none"
                          onClick={() => setShowDetailsModal(false)}
                          title="Close"
                        >
                          <X size={22} />
                        </button>
                        <div className="flex flex-col items-center mb-4">
                          <div className="h-16 w-16 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-700 text-2xl mb-2">
                            {detailsUser.name
                              ? detailsUser.name
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")
                                  .slice(0, 2)
                                  .toUpperCase()
                              : "?"}
                          </div>
                          <div className="text-xl font-semibold text-gray-900 mb-1">
                            {detailsUser.name}
                          </div>
                          <div className="flex gap-2 mb-2">
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getRoleColor(
                                detailsUser.role
                              )}`}
                            >
                              {detailsUser.role.charAt(0).toUpperCase() +
                                detailsUser.role.slice(1)}
                            </span>
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                detailsUser.status === "active"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-gray-200 text-gray-600"
                              }`}
                            >
                              {detailsUser.status.charAt(0).toUpperCase() +
                                detailsUser.status.slice(1)}
                            </span>
                            {detailsUser.invite_pending && (
                              <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
                                Pending Invite
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">Username:</span>
                            <span className="font-medium text-gray-900">
                              {detailsUser.username}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">Email:</span>
                            <span className="font-medium text-gray-900">
                              {detailsUser.email || (
                                <span className="italic text-gray-400">
                                  N/A
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">Department:</span>
                            <span className="font-medium text-gray-900">
                              {detailsUser.department || (
                                <span className="italic text-gray-400">
                                  N/A
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">Last Login:</span>
                            <span className="font-medium text-gray-900">
                              {detailsUser.last_login ? (
                                new Date(
                                  detailsUser.last_login
                                ).toLocaleString()
                              ) : (
                                <span className="italic text-gray-400">
                                  Never
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">User ID:</span>
                            <span className="font-medium text-gray-900">
                              {detailsUser.id}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    {user.username}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    {user.email}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getRoleColor(
                        user.role
                      )}`}
                    >
                      {user.role
                        ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
                        : "Unknown"}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    {user.department}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                    {user.last_login
                      ? new Date(user.last_login).toLocaleString()
                      : "Never"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        user.status === "active"
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {user.status
                        ? user.status.charAt(0).toUpperCase() +
                          user.status.slice(1)
                        : "Unknown"}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-center text-sm">
                    {user.invite_pending ? (
                      <span className="text-yellow-600 font-bold">Yes</span>
                    ) : (
                      <span className="text-gray-400">No</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right text-sm font-medium flex gap-2 justify-end">
                    <button
                      onClick={() => openEditModal(user)}
                      className="text-blue-600 hover:text-blue-900"
                      title="Edit"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDeleteUser(user.id)}
                      className="text-red-600 hover:text-red-900"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                    <button
                      onClick={() => handleToggleStatus(user)}
                      className={
                        user.status === "active"
                          ? "text-gray-500 hover:text-gray-700"
                          : "text-green-600 hover:text-green-800"
                      }
                      title={
                        user.status === "active" ? "Deactivate" : "Activate"
                      }
                    >
                      {user.status === "active" ? "Deactivate" : "Activate"}
                    </button>
                    {/* Toast Notification */}
                    {toast && (
                      <div
                        className={`fixed top-6 right-6 z-50 px-6 py-3 rounded shadow-lg text-white font-semibold transition-all ${
                          toast.type === "success"
                            ? "bg-green-600"
                            : "bg-red-600"
                        }`}
                      >
                        {toast.message}
                      </div>
                    )}

                    {/* Confirmation Dialog */}
                    {confirmDialog && confirmDialog.open && (
                      <div className="fixed inset-0 bg-black bg-opacity-30 flex items-center justify-center z-50">
                        <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-xs">
                          <div className="mb-4 text-gray-800 font-medium">
                            {confirmDialog.message}
                          </div>
                          <div className="flex justify-end gap-3">
                            <button
                              className="px-4 py-2 rounded bg-gray-200 text-gray-700 hover:bg-gray-300"
                              onClick={() => setConfirmDialog(null)}
                            >
                              Cancel
                            </button>
                            <button
                              className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700"
                              onClick={confirmDialog.onConfirm}
                            >
                              Confirm
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        {users.length === 0 && (
          <div className="text-center py-12">
            <UsersIcon className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No users</h3>
            <p className="mt-1 text-sm text-gray-500">
              Get started by adding your first user.
            </p>
          </div>
        )}
      </div>

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Add New User
              </h3>
              <form onSubmit={handleAddUser} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={formData.name || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Username
                  </label>
                  <input
                    type="text"
                    value={formData.username || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, username: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Department
                  </label>
                  <input
                    type="text"
                    value={formData.department || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, department: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Status
                  </label>
                  <select
                    value={formData.status || "active"}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Pending Invite
                  </label>
                  <select
                    value={formData.invite_pending ? "1" : "0"}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        invite_pending: Number(e.target.value),
                      })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="0">No</option>
                    <option value="1">Yes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Password
                  </label>
                  <input
                    type="password"
                    value={formData.password || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Role
                  </label>
                  <select
                    value={formData.role || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, role: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="cashier">Cashier</option>
                    <option value="manager">Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 border border-transparent rounded-md text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Add User
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {showEditModal && editingUser && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Edit User
              </h3>
              <form onSubmit={handleEditUser} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={formData.name || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Username
                  </label>
                  <input
                    type="text"
                    value={formData.username || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, username: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Department
                  </label>
                  <input
                    type="text"
                    value={formData.department || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, department: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Status
                  </label>
                  <select
                    value={formData.status || "active"}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Pending Invite
                  </label>
                  <select
                    value={formData.invite_pending ? "1" : "0"}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        invite_pending: Number(e.target.value),
                      })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="0">No</option>
                    <option value="1">Yes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Role
                  </label>
                  <select
                    value={formData.role || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, role: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="cashier">Cashier</option>
                    <option value="manager">Manager</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div className="flex justify-end space-x-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 border border-transparent rounded-md text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Update User
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
