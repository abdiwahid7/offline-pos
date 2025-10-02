import React, { useState } from 'react';
import {
  HelpCircle,
  Book,
  Phone,
  Mail,
  MessageCircle,
  Info,
  Download,
  ExternalLink,
  Search,
  FileText,
  Video,
  Users,
  Settings,
  Zap
} from 'lucide-react';

const HelpDashboard: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const systemInfo = {
    version: '1.0.0',
    buildDate: '2024-01-01',
    platform: window.electronAPI?.platform || 'Web',
    nodeVersion: window.electronAPI?.versions?.node || 'N/A',
    electronVersion: window.electronAPI?.versions?.electron || 'N/A',
    chromeVersion: window.electronAPI?.versions?.chrome || 'N/A'
  };

  const faqItems = [
    {
      category: 'general',
      question: 'How do I add a new product?',
      answer: 'Go to Products > Add New Product, fill in the required information including barcode, name, price, and stock quantity.'
    },
    {
      category: 'pos',
      question: 'How do I process a sale?',
      answer: 'Navigate to POS, scan or enter product barcodes, review the cart, enter payment details, and complete the transaction.'
    },
    {
      category: 'inventory',
      question: 'How do I check low stock items?',
      answer: 'Go to Products dashboard or Inventory section to view low stock alerts and items that need restocking.'
    },
    {
      category: 'reports',
      question: 'How do I generate sales reports?',
      answer: 'Visit the Reports section, select the desired report type and date range, then click Generate or Export.'
    },
    {
      category: 'customers',
      question: 'How do I manage customer loyalty points?',
      answer: 'In the Customers section, select a customer and update their loyalty points or view their transaction history.'
    },
    {
      category: 'backup',
      question: 'How do I backup my data?',
      answer: 'Go to Tools > Database Backup to create a backup of your data. Regular backups are recommended.'
    }
  ];

  const documentationLinks = [
    { title: 'User Manual', icon: Book, description: 'Complete user guide and documentation' },
    { title: 'Quick Start Guide', icon: Zap, description: 'Get started quickly with basic operations' },
    { title: 'Video Tutorials', icon: Video, description: 'Step-by-step video guides' },
    { title: 'API Documentation', icon: FileText, description: 'Technical documentation for developers' },
    { title: 'Troubleshooting Guide', icon: Settings, description: 'Common issues and solutions' },
    { title: 'Best Practices', icon: Users, description: 'Recommended workflows and tips' }
  ];

  const supportChannels = [
    {
      title: 'Email Support',
      icon: Mail,
      contact: 'support@modernpos.com',
      description: 'Get help via email within 24 hours'
    },
    {
      title: 'Phone Support',
      icon: Phone,
      contact: '+1-800-POS-HELP',
      description: 'Call us for immediate assistance'
    },
    {
      title: 'Live Chat',
      icon: MessageCircle,
      contact: 'Available 9 AM - 6 PM EST',
      description: 'Chat with our support team'
    }
  ];

  const filteredFAQ = faqItems.filter(item => {
    const matchesSearch = item.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.answer.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleContactSupport = (method: string, contact: string) => {
    if (method === 'Email Support') {
      window.open(`mailto:${contact}?subject=Modern POS Support Request`);
    } else if (method === 'Phone Support') {
      alert(`Please call ${contact} for phone support`);
    } else {
      alert('Live chat feature will be available soon!');
    }
  };

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Help & Support</h1>
        <p className="text-gray-600 mt-1">Get help, documentation, and support for Modern POS</p>
      </div>

      {/* Quick Help Search */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center mb-4">
          <Search className="text-blue-600 mr-2" size={24} />
          <h2 className="text-xl font-semibold text-gray-900">Quick Help Search</h2>
        </div>
        <div className="flex space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search for help topics..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Categories</option>
            <option value="general">General</option>
            <option value="pos">Point of Sale</option>
            <option value="inventory">Inventory</option>
            <option value="reports">Reports</option>
            <option value="customers">Customers</option>
            <option value="backup">Backup & Data</option>
          </select>
        </div>
      </div>

      {/* Documentation Links */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center mb-4">
          <Book className="text-green-600 mr-2" size={24} />
          <h2 className="text-xl font-semibold text-gray-900">Documentation</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documentationLinks.map((doc, index) => (
            <button
              key={index}
              className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors text-left"
              onClick={() => alert(`Opening ${doc.title}...`)}
            >
              <div className="flex items-center mb-2">
                <doc.icon className="text-blue-500 mr-2" size={20} />
                <h3 className="font-medium text-gray-900">{doc.title}</h3>
                <ExternalLink className="text-gray-400 ml-auto" size={16} />
              </div>
              <p className="text-sm text-gray-600">{doc.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* FAQ Section */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center mb-4">
          <HelpCircle className="text-purple-600 mr-2" size={24} />
          <h2 className="text-xl font-semibold text-gray-900">Frequently Asked Questions</h2>
        </div>
        <div className="space-y-4">
          {filteredFAQ.map((faq, index) => (
            <div key={index} className="border border-gray-200 rounded-lg p-4">
              <h3 className="font-medium text-gray-900 mb-2">{faq.question}</h3>
              <p className="text-gray-600 text-sm">{faq.answer}</p>
              <span className="inline-block mt-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full capitalize">
                {faq.category}
              </span>
            </div>
          ))}
          {filteredFAQ.length === 0 && (
            <div className="text-center py-8">
              <HelpCircle className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-500">No FAQ items found matching your search.</p>
            </div>
          )}
        </div>
      </div>

      {/* Support Channels */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex items-center mb-4">
          <MessageCircle className="text-orange-600 mr-2" size={24} />
          <h2 className="text-xl font-semibold text-gray-900">Contact Support</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {supportChannels.map((channel, index) => (
            <div key={index} className="text-center p-6 border border-gray-200 rounded-lg">
              <div className="bg-blue-100 p-4 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                <channel.icon className="text-blue-600" size={32} />
              </div>
              <h3 className="font-semibold text-gray-900 mb-2">{channel.title}</h3>
              <p className="text-blue-600 font-medium mb-2">{channel.contact}</p>
              <p className="text-sm text-gray-600 mb-4">{channel.description}</p>
              <button
                onClick={() => handleContactSupport(channel.title, channel.contact)}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
              >
                Contact Now
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* System Information */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center mb-4">
          <Info className="text-gray-600 mr-2" size={24} />
          <h2 className="text-xl font-semibold text-gray-900">System Information</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Application Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Version:</span>
                <span className="font-medium">{systemInfo.version}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Build Date:</span>
                <span className="font-medium">{systemInfo.buildDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Platform:</span>
                <span className="font-medium">{systemInfo.platform}</span>
              </div>
            </div>
          </div>
          
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">Runtime Information</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Node.js:</span>
                <span className="font-medium">{systemInfo.nodeVersion}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Electron:</span>
                <span className="font-medium">{systemInfo.electronVersion}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Chrome:</span>
                <span className="font-medium">{systemInfo.chromeVersion}</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="mt-6 pt-6 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-gray-900">Modern POS System</h3>
              <p className="text-sm text-gray-600">Complete offline Point of Sale and Inventory Management System</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600">Developed by</p>
              <p className="font-semibold text-gray-900">POS Solutions Inc.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HelpDashboard;