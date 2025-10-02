import React from "react";
import { Store, Info, Code, Mail, Phone, Globe, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

const About: React.FC = () => {
  const systemInfo = {
    version: "1.0.0",
    buildDate: "2024-01-01",
    platform: window.electronAPI?.platform || "Web",
    nodeVersion: window.electronAPI?.versions?.node || "N/A",
    electronVersion: window.electronAPI?.versions?.electron || "N/A",
    chromeVersion: window.electronAPI?.versions?.chrome || "N/A",
  };

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6">
        <div className="flex items-center mb-4">
          <Link
            to="/"
            className="mr-4 p-2 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              About Modern POS
            </h1>
            <p className="text-gray-600 mt-1">System information and details</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Main Info Card */}
        <div className="bg-white rounded-lg shadow p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Store className="text-white" size={40} />
            </div>
            <h2 className="text-3xl font-bold text-gray-900">
              Modern POS System
            </h2>
            <p className="text-xl text-gray-600 mt-2">
              Version {systemInfo.version}
            </p>
            <p className="text-gray-500">
              Complete Offline Point of Sale & Inventory Management
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Key Features
              </h3>
              <ul className="space-y-2 text-gray-600">
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                  Complete POS System with Barcode Support
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                  Comprehensive Inventory Management
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                  Customer & Supplier Management
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                  Advanced Reporting & Analytics
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                  Financial Management & Accounting
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                  Offline Operation Capability
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mr-3"></div>
                  Cross-Platform Desktop Application
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Technical Specifications
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Database:</span>
                  <span className="font-medium">SQLite</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Platform:</span>
                  <span className="font-medium">{systemInfo.platform}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Build Date:</span>
                  <span className="font-medium">2025-09-09</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <Info className="text-blue-600 mr-2" size={24} />
            <h3 className="text-lg font-semibold text-gray-900">
              Support & Contact
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="text-center">
              <div className="bg-blue-100 p-3 rounded-full w-12 h-12 mx-auto mb-3 flex items-center justify-center">
                <Mail className="text-blue-600" size={24} />
              </div>
              <h4 className="font-semibold text-gray-900">Email Support</h4>
              <p className="text-blue-600 text-sm">iwnexatech@gmail.com</p>
            </div>
            <div className="text-center">
              <div className="bg-green-100 p-3 rounded-full w-12 h-12 mx-auto mb-3 flex items-center justify-center">
                <Phone className="text-green-600" size={24} />
              </div>
              <h4 className="font-semibold text-gray-900">Phone Support</h4>
              <p className="text-green-600 text-sm">0719538283</p>
            </div>
          </div>
        </div>

        {/* License & Copyright */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            License & Copyright
          </h3>
          <div className="text-sm text-gray-600 space-y-2">
            <p>© 2025 IwnexaTech. All rights reserved.</p>
            <p>
              This software is licensed for commercial use. Unauthorized
              copying, distribution, or modification is prohibited.
            </p>
            <p>For licensing inquiries, please contact iwnexatech@gmail.com.</p>
          </div>
        </div>

        {/* System Requirements */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            System Requirements
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Windows</h4>
              <ul className="text-gray-600 space-y-1">
                <li>• Windows 10 or later</li>
                <li>• 4GB RAM minimum</li>
                <li>• 500MB disk space</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">macOS</h4>
              <ul className="text-gray-600 space-y-1">
                <li>• macOS 10.14 or later</li>
                <li>• 4GB RAM minimum</li>
                <li>• 500MB disk space</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">Linux</h4>
              <ul className="text-gray-600 space-y-1">
                <li>• Ubuntu 18.04 or equivalent</li>
                <li>• 4GB RAM minimum</li>
                <li>• 500MB disk space</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default About;
