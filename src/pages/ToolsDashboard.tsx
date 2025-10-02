import React, { useState } from "react";
import {
  Printer,
  FileText,
  Download,
  Settings,
  Database,
  RefreshCw,
  Upload,
  Shield,
  Calculator,
  BarChart3,
  Wrench,
  HardDrive,
} from "lucide-react";

const ToolsDashboard: React.FC = () => {
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [stats, setStats] = useState({
    dbSize: null as null | string,
    lastBackup: null as null | string,
    systemHealth: null as null | string,
    maintenance: null as null | string,
  });

  React.useEffect(() => {
    async function fetchStats() {
      if (window.electronAPI) {
        const result = await window.electronAPI.invoke(
          "get-tools-dashboard-stats"
        );
        setStats({
          dbSize: result.dbSize,
          lastBackup: result.lastBackup,
          systemHealth: result.systemHealth,
          maintenance: result.maintenance,
        });
      }
    }
    fetchStats();
  }, []);

  const handlePrintReport = (reportType: string) => {
    window.electronAPI.invoke("print-report", { reportType });
  };

  const handleExportData = (dataType: string) => {
    window.electronAPI.invoke("export-data", { dataType });
  };

  const handleBackupDatabase = async () => {
    setIsBackingUp(true);
    try {
      await window.electronAPI.invoke("backup-database");
      alert("Database backup completed successfully!");
      // Optionally refresh stats
    } catch (e) {
      alert("Database backup failed.");
    }
    setIsBackingUp(false);
  };

  const handleRestoreDatabase = async () => {
    if (
      confirm(
        "Are you sure you want to restore the database? This will overwrite current data."
      )
    ) {
      setIsRestoring(true);
      try {
        await window.electronAPI.invoke("restore-database");
        alert("Database restore completed successfully!");
        // Optionally refresh stats
      } catch (e) {
        alert("Database restore failed.");
      }
      setIsRestoring(false);
    }
  };

  const handleDataSync = () => {
    window.electronAPI.invoke("sync-data");
  };

  const handleSystemMaintenance = () => {
    window.electronAPI.invoke("open-system-maintenance");
  };

  const printReports = [
    {
      name: "Daily Sales Report",
      icon: FileText,
      description: "Print daily sales summary",
    },
    {
      name: "Till Cash Sales",
      icon: Printer,
      description: "Print cash sales from till",
    },
    {
      name: "Till Credit Sales",
      icon: Printer,
      description: "Print credit sales from till",
    },
    {
      name: "Inventory Report",
      icon: BarChart3,
      description: "Print current inventory status",
    },
    {
      name: "Customer List",
      icon: FileText,
      description: "Print customer directory",
    },
    {
      name: "Supplier List",
      icon: FileText,
      description: "Print supplier directory",
    },
  ];

  const exportOptions = [
    {
      name: "Sales Data",
      icon: Download,
      description: "Export sales transactions",
    },
    {
      name: "Customer Data",
      icon: Download,
      description: "Export customer information",
    },
    {
      name: "Product Data",
      icon: Download,
      description: "Export product catalog",
    },
    {
      name: "Financial Data",
      icon: Download,
      description: "Export financial records",
    },
    {
      name: "Inventory Data",
      icon: Download,
      description: "Export inventory data",
    },
    {
      name: "Complete Backup",
      icon: Database,
      description: "Export complete database",
    },
  ];

  const systemTools = [
    {
      name: "Database Backup",
      icon: Database,
      action: handleBackupDatabase,
      description: "Create database backup",
    },
    {
      name: "Database Restore",
      icon: Upload,
      action: handleRestoreDatabase,
      description: "Restore from backup",
    },
    {
      name: "Data Sync",
      icon: RefreshCw,
      action: handleDataSync,
      description: "Synchronize data",
    },
    {
      name: "System Maintenance",
      icon: Wrench,
      action: handleSystemMaintenance,
      description: "System maintenance tools",
    },
    {
      name: "Performance Monitor",
      icon: BarChart3,
      action: () => window.electronAPI.invoke("open-performance-monitor"),
      description: "Monitor system performance",
    },
    {
      name: "Security Audit",
      icon: Shield,
      action: () => window.electronAPI.invoke("run-security-audit"),
      description: "Run security audit",
    },
  ];

  const [dateTime, setDateTime] = useState(new Date());
  React.useEffect(() => {
    const interval = setInterval(() => setDateTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);
  const dateStr = dateTime.toLocaleDateString("en-KE", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const timeStr = dateTime.toLocaleTimeString("en-KE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Tools Dashboard</h1>
          <p className="text-gray-600 mt-1">
            System utilities and maintenance tools
          </p>
        </div>
        <div className="flex flex-col md:items-end">
          <div className="text-sm text-gray-500">Current Date</div>
          <div className="font-semibold text-gray-900">{dateStr}</div>
          <div className="text-sm text-gray-500">Current Time</div>
          <div className="font-mono font-semibold text-gray-900">{timeStr}</div>
        </div>
      </div>

      {/* Quick Stats (real data) */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 p-3 rounded-full">
              <HardDrive className="text-blue-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Database Size</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.dbSize ?? "..."}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-green-100 p-3 rounded-full">
              <Shield className="text-green-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Last Backup</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.lastBackup ?? "..."}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-purple-100 p-3 rounded-full">
              <Calculator className="text-purple-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">System Health</p>
              <p className="text-2xl font-bold text-green-600">
                {stats.systemHealth ?? "..."}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-yellow-100 p-3 rounded-full">
              <Wrench className="text-yellow-600" size={24} />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Maintenance</p>
              <p className="text-2xl font-bold text-gray-900">
                {stats.maintenance ?? "..."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Print Reports Section */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center mb-4">
          <Printer className="text-blue-600 mr-2" size={24} />
          <h2 className="text-xl font-semibold text-gray-900">Print Reports</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {printReports.map((report, index) => (
            <button
              key={index}
              onClick={() => handlePrintReport(report.name)}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left"
            >
              <div className="flex items-center mb-2">
                <report.icon className="text-blue-500 mr-2" size={20} />
                <h3 className="font-medium text-gray-900">{report.name}</h3>
              </div>
              <p className="text-sm text-gray-600">{report.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Export Data Section */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center mb-4">
          <Download className="text-green-600 mr-2" size={24} />
          <h2 className="text-xl font-semibold text-gray-900">Export Data</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {exportOptions.map((option, index) => (
            <button
              key={index}
              onClick={() => handleExportData(option.name)}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left"
            >
              <div className="flex items-center mb-2">
                <option.icon className="text-green-500 mr-2" size={20} />
                <h3 className="font-medium text-gray-900">{option.name}</h3>
              </div>
              <p className="text-sm text-gray-600">{option.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* System Tools Section */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center mb-4">
          <Settings className="text-purple-600 mr-2" size={24} />
          <h2 className="text-xl font-semibold text-gray-900">System Tools</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {systemTools.map((tool, index) => (
            <button
              key={index}
              onClick={tool.action}
              disabled={isBackingUp || isRestoring}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="flex items-center mb-2">
                <tool.icon className="text-purple-500 mr-2" size={20} />
                <h3 className="font-medium text-gray-900">{tool.name}</h3>
              </div>
              <p className="text-sm text-gray-600">{tool.description}</p>
              {((tool.name === "Database Backup" && isBackingUp) ||
                (tool.name === "Database Restore" && isRestoring)) && (
                <div className="mt-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-600"></div>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Utility Tools */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center mb-4">
          <Wrench className="text-orange-600 mr-2" size={24} />
          <h2 className="text-xl font-semibold text-gray-900">Utility Tools</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 border border-gray-200 rounded-lg">
            <h3 className="font-medium text-gray-900 mb-2">Data Cleanup</h3>
            <p className="text-sm text-gray-600 mb-3">
              Remove old transactions and optimize database
            </p>
            <button className="bg-orange-600 text-white px-4 py-2 rounded hover:bg-orange-700 transition-colors">
              Run Cleanup
            </button>
          </div>

          <div className="p-4 border border-gray-200 rounded-lg">
            <h3 className="font-medium text-gray-900 mb-2">
              System Diagnostics
            </h3>
            <p className="text-sm text-gray-600 mb-3">
              Check system health and performance
            </p>
            <button className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors">
              Run Diagnostics
            </button>
          </div>

          <div className="p-4 border border-gray-200 rounded-lg">
            <h3 className="font-medium text-gray-900 mb-2">Cache Management</h3>
            <p className="text-sm text-gray-600 mb-3">
              Clear system cache and temporary files
            </p>
            <button className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition-colors">
              Clear Cache
            </button>
          </div>

          <div className="p-4 border border-gray-200 rounded-lg">
            <h3 className="font-medium text-gray-900 mb-2">Update Check</h3>
            <p className="text-sm text-gray-600 mb-3">
              Check for system updates and patches
            </p>
            <button className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition-colors">
              Check Updates
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ToolsDashboard;
