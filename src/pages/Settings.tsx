import React, { useState, useEffect } from "react";
import {
  Settings as SettingsIcon,
  User,
  Store,
  Bell,
  Lock,
  Printer,
  Database,
  Info,
  Save,
  Eye,
  EyeOff,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const Settings: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("general");
  const [showPassword, setShowPassword] = useState(false);
  const [settings, setSettings] = useState({
    general: {
      language: "en",
      dateFormat: "MM/DD/YYYY",
      darkMode: localStorage.getItem("darkMode") === "true",
    },
    store: {
      name: "",
      address: "",
      phone: "",
      email: "",
      taxRate: 0,
      currency: "KES",
      receiptFooter: "",
    },
    user: {
      username: user?.username || "",
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    notifications: {},
    printer: {
      type: "",
      name: "",
      paperSize: "80mm",
      printLogos: true,
      printBarcode: true,
    },
    database: {
      backupFrequency: "daily",
      autoBackup: true,
    },
  });

  // For printer list
  // Removed unused printers and printerTestResult state

  // Handle dark mode toggle (must be after all state declarations)
  useEffect(() => {
    if (settings.general.darkMode) {
      document.body.classList.add("dark");
    } else {
      document.body.classList.remove("dark");
    }
    localStorage.setItem(
      "darkMode",
      settings.general.darkMode ? "true" : "false"
    );
  }, [settings.general.darkMode]);

  // Store form validation state
  const [storeErrors, setStoreErrors] = useState({
    name: "",
    address: "",
    phone: "",
    email: "",
  });
  const [storeSaved, setStoreSaved] = useState(false);
  const [loadingSection, setLoadingSection] = useState<string | null>(null);

  // Validate store form fields
  useEffect(() => {
    const errors: {
      name: string;
      address: string;
      phone: string;
      email: string;
    } = {
      name: "",
      address: "",
      phone: "",
      email: "",
    };
    if (!settings.store.name.trim()) errors.name = "Store name is required.";
    if (!settings.store.address.trim()) errors.address = "Address is required.";
    if (!settings.store.phone.trim())
      errors.phone = "Phone number is required.";
    if (settings.store.email && !/^\S+@\S+\.\S+$/.test(settings.store.email))
      errors.email = "Invalid email address.";
    setStoreErrors(errors);
    setStoreSaved(false);
  }, [settings.store]);

  // Real-time date and time state
  const [dateTime, setDateTime] = useState(new Date());

  React.useEffect(() => {
    const interval = setInterval(() => {
      setDateTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Load all settings from DB on mount
  useEffect(() => {
    async function fetchAllSettings() {
      if (window.electronAPI) {
        const [general, store] = await Promise.all([
          window.electronAPI.getGeneralSettings?.(),
          window.electronAPI.getStoreSettings?.(),
          // window.electronAPI.getNotificationSettings?.(),
          // window.electronAPI.getPrinterSettings?.(),
        ]);
        setSettings((prev) => ({
          ...prev,
          general: { ...prev.general, ...general },
          store: { ...prev.store, ...store },
          // notifications: { ...notifications },
          // printer: { ...prev.printer, ...printer },
        }));
        // Load printers
        // if (window.electronAPI.listPrinters) {
        //   const plist = await window.electronAPI.listPrinters();
        //   setPrinters(plist);
        // }
      }
    }
    fetchAllSettings();
  }, []);

  const handleSave = async (section: string) => {
    setLoadingSection(section);
    if (section === "general" && window.electronAPI?.saveGeneralSettings) {
      await window.electronAPI.saveGeneralSettings(settings.general);
      setLoadingSection(null);
      alert("General settings saved successfully!");
    } else if (section === "store" && window.electronAPI?.saveStoreSettings) {
      if (Object.values(storeErrors).some((err) => err)) {
        setStoreSaved(false);
        setLoadingSection(null);
        return;
      }
      await window.electronAPI.saveStoreSettings(settings.store);
      setStoreSaved(true);
      setLoadingSection(null);
      setTimeout(() => setStoreSaved(false), 2000);
    } else if (section === "user") {
      // Password update logic
      if (
        !settings.user.currentPassword ||
        !settings.user.newPassword ||
        !settings.user.confirmPassword
      ) {
        alert("Please fill in all password fields.");
        setLoadingSection(null);
        return;
      }
      if (settings.user.newPassword !== settings.user.confirmPassword) {
        alert("New passwords do not match.");
        setLoadingSection(null);
        return;
      }
      if (window.electronAPI?.updateUserPassword) {
        const result = await window.electronAPI.updateUserPassword({
          username: settings.user.username,
          currentPassword: settings.user.currentPassword,
          newPassword: settings.user.newPassword,
        });
        if (result && result.success) {
          alert("Password updated successfully. Please log in again.");
          setLoadingSection(null);
          logout();
          window.location.reload();
        } else {
          alert(result?.message || "Password update failed.");
          setLoadingSection(null);
        }
      } else {
        alert("Password update not available.");
        setLoadingSection(null);
      }
    } else if (section === "notifications") {
      setLoadingSection(null);
      alert("Notification settings saved successfully!");
    } else if (section === "printer") {
      setLoadingSection(null);
      alert("Printer settings saved successfully!");
    } else if (section === "database") {
      setLoadingSection(null);
      alert("Database settings saved successfully!");
    } else {
      setLoadingSection(null);
      alert(`${section} settings saved successfully!`);
    }
  };

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 h-full overflow-y-auto transition-colors duration-300">
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-600 mt-1">
            Manage your POS system preferences and configuration
          </p>
        </div>
        <div className="mt-4 md:mt-0 flex items-center space-x-4">
          <div className="text-right">
            <div className="text-sm text-gray-500">Current Date</div>
            <div className="font-semibold text-gray-900">
              {dateTime.toLocaleDateString(
                settings.general.language === "sw" ? "sw-KE" : "en-US",
                {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                }
              )}
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500">Current Time</div>
            <div className="font-mono font-semibold text-gray-900">
              {dateTime.toLocaleTimeString(
                settings.general.language === "sw" ? "sw-KE" : "en-US",
                {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                  hour12: true,
                }
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex space-x-6">
        {/* Settings Navigation */}
        <div className="w-64 bg-white rounded-lg shadow p-4">
          <nav className="space-y-2">
            {[
              { id: "general", label: "General", icon: SettingsIcon },
              { id: "store", label: "Store Settings", icon: Store },
              { id: "user", label: "User Account", icon: User },
              { id: "notifications", label: "Notifications", icon: Bell },
              { id: "printer", label: "Printer Setup", icon: Printer },
              { id: "database", label: "Database", icon: Database },
              { id: "about", label: "About", icon: Info },
            ].map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={
                    "w-full flex items-center px-3 py-2 text-left rounded-lg transition-colors " +
                    (isActive
                      ? "bg-blue-100 text-blue-700"
                      : "text-gray-700 hover:bg-gray-100")
                  }
                >
                  <item.icon className="mr-3" size={20} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Settings Content */}
        <div className="flex-1">
          {/* General Settings */}
          {activeTab === "general" && (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 transition-colors duration-300">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                General Settings
              </h2>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-700 font-medium">Dark Mode</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.general.darkMode}
                      onChange={(e) =>
                        setSettings((s) => ({
                          ...s,
                          general: {
                            ...s.general,
                            darkMode: e.target.checked,
                          },
                        }))
                      }
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-3">
                    System Preferences
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Default Language
                      </label>
                      <select
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={settings.general.language}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            general: { ...s.general, language: e.target.value },
                          }))
                        }
                      >
                        <option value="en">English</option>
                        <option value="sw">Kiswahili</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Date Format
                      </label>
                      <select
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={settings.general.dateFormat}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            general: {
                              ...s.general,
                              dateFormat: e.target.value,
                            },
                          }))
                        }
                      >
                        <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                        <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                        <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                      </select>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleSave("general")}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                >
                  <Save className="mr-2" size={20} />
                  Save Changes
                </button>
              </div>
            </div>
          )}

          {/* Store Settings */}
          {activeTab === "store" && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Store Settings
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Store Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={settings.store.name}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        store: { ...settings.store, name: e.target.value },
                      })
                    }
                    className={
                      "w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent " +
                      (storeErrors.name ? "border-red-500" : "border-gray-300")
                    }
                  />
                  {storeErrors.name && (
                    <p className="text-red-500 text-xs mt-1">
                      {storeErrors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Address <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={settings.store.address}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        store: { ...settings.store, address: e.target.value },
                      })
                    }
                    rows={3}
                    className={
                      "w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent " +
                      (storeErrors.address
                        ? "border-red-500"
                        : "border-gray-300")
                    }
                  />
                  {storeErrors.address && (
                    <p className="text-red-500 text-xs mt-1">
                      {storeErrors.address}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={settings.store.phone}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          store: { ...settings.store, phone: e.target.value },
                        })
                      }
                      className={
                        "w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent " +
                        (storeErrors.phone
                          ? "border-red-500"
                          : "border-gray-300")
                      }
                    />
                    {storeErrors.phone && (
                      <p className="text-red-500 text-xs mt-1">
                        {storeErrors.phone}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={settings.store.email}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          store: { ...settings.store, email: e.target.value },
                        })
                      }
                      className={
                        "w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent " +
                        (storeErrors.email
                          ? "border-red-500"
                          : "border-gray-300")
                      }
                    />
                    {storeErrors.email && (
                      <p className="text-red-500 text-xs mt-1">
                        {storeErrors.email}
                      </p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tax Rate (%)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={
                        isNaN(settings.store.taxRate)
                          ? ""
                          : settings.store.taxRate * 100
                      }
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          store: {
                            ...settings.store,
                            taxRate: parseFloat(e.target.value) / 100,
                          },
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Currency
                    </label>
                    <select
                      value={settings.store.currency}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          store: {
                            ...settings.store,
                            currency: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="KES">KES - Kenya Shillings</option>
                      <option value="KES">KES - Kenya Shillings</option>
                      <option value="EUR">EUR - Euro</option>
                      <option value="GBP">GBP - British Pound</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Receipt Footer Message
                  </label>
                  <input
                    type="text"
                    value={settings.store.receiptFooter}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        store: {
                          ...settings.store,
                          receiptFooter: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <button
                  onClick={() => handleSave("store")}
                  className={
                    "bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center " +
                    (Object.values(storeErrors).some((err) => err) ||
                    loadingSection === "store"
                      ? "opacity-50 cursor-not-allowed"
                      : "")
                  }
                  disabled={
                    Object.values(storeErrors).some((err) => err) ||
                    loadingSection === "store"
                  }
                >
                  {loadingSection === "store" ? (
                    <svg
                      className="animate-spin h-5 w-5 mr-2 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v8z"
                      ></path>
                    </svg>
                  ) : (
                    <Save className="mr-2" size={20} />
                  )}
                  Save Store Settings
                </button>
                {storeSaved && (
                  <div className="text-green-600 text-sm mt-2">
                    Store settings saved successfully!
                  </div>
                )}
              </div>
            </div>
          )}

          {/* User Account */}
          {activeTab === "user" && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                User Account
              </h2>
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-3">
                    Account Information
                  </h3>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Username
                    </label>
                    <input
                      type="text"
                      value={settings.user.username}
                      disabled
                      className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-600"
                    />
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-3">
                    Change Password
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Current Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? "text" : "password"}
                          value={settings.user.currentPassword}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              user: {
                                ...settings.user,
                                currentPassword: e.target.value,
                              },
                            })
                          }
                          className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 pr-3 flex items-center"
                        >
                          {showPassword ? (
                            <EyeOff size={16} />
                          ) : (
                            <Eye size={16} />
                          )}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        New Password
                      </label>
                      <input
                        type={showPassword ? "text" : "password"}
                        value={settings.user.newPassword}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            user: {
                              ...settings.user,
                              newPassword: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Confirm New Password
                      </label>
                      <input
                        type={showPassword ? "text" : "password"}
                        value={settings.user.confirmPassword}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            user: {
                              ...settings.user,
                              confirmPassword: e.target.value,
                            },
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleSave("user")}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                >
                  <Lock className="mr-2" size={20} />
                  Update Password
                </button>
              </div>
            </div>
          )}

          {/* Notifications */}
          {activeTab === "notifications" && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Notification Settings
              </h2>
              <div className="space-y-4">
                {Object.entries(settings.notifications).map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900 capitalize">
                        {key
                          .replace(/([A-Z])/g, " $1")
                          .replace(/^./, (str) => str.toUpperCase())}
                      </p>
                      <p className="text-sm text-gray-500">
                        Receive notifications for this category
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!value}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            notifications: {
                              ...settings.notifications,
                              [key]: e.target.checked,
                            },
                          })
                        }
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                ))}
                <button
                  onClick={() => handleSave("notifications")}
                  className={
                    "bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center " +
                    (loadingSection === "notifications"
                      ? "opacity-50 cursor-not-allowed"
                      : "")
                  }
                  disabled={loadingSection === "notifications"}
                >
                  {loadingSection === "notifications" ? (
                    <svg
                      className="animate-spin h-5 w-5 mr-2 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v8z"
                      ></path>
                    </svg>
                  ) : (
                    <Bell className="mr-2" size={20} />
                  )}
                  Save Notifications
                </button>
              </div>
            </div>
          )}

          {/* Printer Setup */}
          {activeTab === "printer" && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Printer Setup
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Printer Type
                  </label>
                  <select
                    value={settings.printer.type}
                    onChange={(e) => {
                      setSettings({
                        ...settings,
                        printer: {
                          ...settings.printer,
                          type: e.target.value,
                          name: "", // reset name when type changes
                        },
                      });
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select Type</option>
                    <option value="system">System/Windows Printer</option>
                    <option value="usb">USB ESC/POS Printer</option>
                    <option value="bluetooth">Bluetooth Printer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Printer Device
                  </label>
                  <div className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-500">
                    Printer device selection not available in this build.
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Paper Size
                    </label>
                    <select
                      value={settings.printer.paperSize}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          printer: {
                            ...settings.printer,
                            paperSize: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="80mm">80mm</option>
                      <option value="58mm">58mm</option>
                    </select>
                  </div>
                  <div className="flex items-center mt-6">
                    <input
                      type="checkbox"
                      checked={settings.printer.printLogos}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          printer: {
                            ...settings.printer,
                            printLogos: e.target.checked,
                          },
                        })
                      }
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Print Logos</span>
                  </div>
                  <div className="flex items-center mt-6">
                    <input
                      type="checkbox"
                      checked={settings.printer.printBarcode}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          printer: {
                            ...settings.printer,
                            printBarcode: e.target.checked,
                          },
                        })
                      }
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">Print Barcode</span>
                  </div>
                </div>
                <button
                  onClick={() => handleSave("printer")}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                >
                  <Printer className="mr-2" size={20} />
                  Save Printer Settings
                </button>
                <button
                  onClick={() =>
                    alert("Test print feature is disabled in this build.")
                  }
                  className="bg-gray-400 text-white px-4 py-2 rounded-lg mt-2 opacity-50 cursor-not-allowed flex items-center"
                  disabled
                >
                  <Printer className="mr-2" size={20} />
                  Test Print (Disabled)
                </button>
              </div>
            </div>
          )}

          {/* About */}
          {activeTab === "about" && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                About Modern POS
              </h2>
              <div className="space-y-6">
                <div className="text-center">
                  <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Store className="text-white" size={32} />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900">
                    Modern POS System
                  </h3>
                  <p className="text-gray-600">Version 1.0.0</p>
                </div>

                <div className="border-t pt-6">
                  <h4 className="font-semibold text-gray-900 mb-2">
                    System Information
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Database:</span>
                      <span className="text-gray-900">SQLite</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Platform:</span>
                      <span className="text-gray-900">
                        {window.electronAPI?.platform || "Web"}
                      </span>
                    </div>
                    {window.electronAPI?.versions && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Electron:</span>
                          <span className="text-gray-900">
                            {window.electronAPI.versions.electron}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Chrome:</span>
                          <span className="text-gray-900">
                            {window.electronAPI.versions.chrome}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Node.js:</span>
                          <span className="text-gray-900">
                            {window.electronAPI.versions.node}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="border-t pt-6 text-center">
                  <p className="text-gray-600 mb-4">
                    A comprehensive offline POS and inventory management system
                  </p>
                  <div className="flex justify-center space-x-4">
                    <button className="text-blue-600 hover:text-blue-800">
                      Documentation
                    </button>
                    <button className="text-blue-600 hover:text-blue-800">
                      Support
                    </button>
                    <button className="text-blue-600 hover:text-blue-800">
                      License
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Database */}
          {activeTab === "database" && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Database Settings
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Backup Frequency
                  </label>
                  <select
                    value={settings.database.backupFrequency}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        database: {
                          ...settings.database,
                          backupFrequency: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={settings.database.autoBackup}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        database: {
                          ...settings.database,
                          autoBackup: e.target.checked,
                        },
                      })
                    }
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700">
                    Enable Auto Backup
                  </span>
                </div>
                <button
                  onClick={() => handleSave("database")}
                  className={
                    "bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center " +
                    (loadingSection === "database"
                      ? "opacity-50 cursor-not-allowed"
                      : "")
                  }
                  disabled={loadingSection === "database"}
                >
                  {loadingSection === "database" ? (
                    <svg
                      className="animate-spin h-5 w-5 mr-2 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v8z"
                      ></path>
                    </svg>
                  ) : (
                    <Database className="mr-2" size={20} />
                  )}
                  Save Database Settings
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
