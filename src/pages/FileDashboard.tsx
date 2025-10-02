import React, { useState } from 'react';
import {
  User,
  LogOut,
  Lock,
  Power,
  Bell,
  Activity,
  Clock,
  AlertCircle,
  Settings,
  Shield,
  Key,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const FileDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const recentActivities = [
    { id: 1, action: 'Login', time: '2 minutes ago', type: 'success' },
    { id: 2, action: 'Product Added', time: '15 minutes ago', type: 'info' },
    { id: 3, action: 'Sale Completed', time: '1 hour ago', type: 'success' },
    { id: 4, action: 'Low Stock Alert', time: '2 hours ago', type: 'warning' },
  ];

  const notifications = [
    { id: 1, message: 'System backup completed successfully', type: 'success', time: '1 hour ago' },
    { id: 2, message: '5 products are running low on stock', type: 'warning', time: '2 hours ago' },
    { id: 3, message: 'Monthly report is ready for review', type: 'info', time: '1 day ago' },
  ];

  const handlePasswordChange = () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('New passwords do not match');
      return;
    }
    if (passwordData.newPassword.length < 6) {
      alert('Password must be at least 6 characters long');
      return;
    }
    // Here you would typically validate current password and update
    alert('Password changed successfully');
    setShowPasswordModal(false);
    setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
  };

  const handleExit = () => {
    if (confirm('Are you sure you want to exit the application?')) {
      if (window.electronAPI) {
        // In Electron, you would send a message to close the app
        window.close();
      } else {
        // In web version, just logout
        logout();
      }
    }
  };

  return (
    <div className="p-6 bg-gray-50 h-full overflow-y-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">File Management</h1>
        <p className="text-gray-600 mt-1">User account and system management</p>
      </div>

      {/* User Information Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <User className="text-blue-600" size={32} />
            </div>
            <div className="ml-4">
              <h2 className="text-xl font-semibold text-gray-900">Welcome, {user?.username}</h2>
              <p className="text-gray-600 capitalize">Role: {user?.role}</p>
              <p className="text-sm text-gray-500">Last login: Today at 9:30 AM</p>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center">
                <UserCheck className="text-green-600 mr-2" size={20} />
                <div>
                  <p className="text-sm text-gray-600">Account Status</p>
                  <p className="font-semibold text-green-600">Active</p>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center">
                <Shield className="text-blue-600 mr-2" size={20} />
                <div>
                  <p className="text-sm text-gray-600">Security Level</p>
                  <p className="font-semibold text-blue-600">High</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <button
              onClick={() => setShowPasswordModal(true)}
              className="w-full flex items-center p-3 text-left bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
            >
              <Lock className="text-blue-600 mr-3" size={20} />
              <span className="text-blue-700 font-medium">Change Password</span>
            </button>
            
            <button
              onClick={logout}
              className="w-full flex items-center p-3 text-left bg-yellow-50 hover:bg-yellow-100 rounded-lg transition-colors"
            >
              <LogOut className="text-yellow-600 mr-3" size={20} />
              <span className="text-yellow-700 font-medium">Logout</span>
            </button>
            
            <button
              onClick={handleExit}
              className="w-full flex items-center p-3 text-left bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
            >
              <Power className="text-red-600 mr-3" size={20} />
              <span className="text-red-700 font-medium">Exit Application</span>
            </button>
          </div>
        </div>
      </div>

      {/* Recent Activities and Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Recent Activities</h3>
            <Activity className="text-gray-400" size={20} />
          </div>
          <div className="space-y-3">
            {recentActivities.map((activity) => (
              <div key={activity.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <div className={`w-2 h-2 rounded-full mr-3 ${
                    activity.type === 'success' ? 'bg-green-500' :
                    activity.type === 'warning' ? 'bg-yellow-500' : 'bg-blue-500'
                  }`}></div>
                  <span className="text-gray-900">{activity.action}</span>
                </div>
                <div className="flex items-center text-sm text-gray-500">
                  <Clock size={14} className="mr-1" />
                  {activity.time}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
            <Bell className="text-gray-400" size={20} />
          </div>
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div key={notification.id} className="p-3 border-l-4 border-blue-500 bg-blue-50 rounded-r-lg">
                <div className="flex items-start">
                  <AlertCircle className={`mt-0.5 mr-2 ${
                    notification.type === 'success' ? 'text-green-500' :
                    notification.type === 'warning' ? 'text-yellow-500' : 'text-blue-500'
                  }`} size={16} />
                  <div className="flex-1">
                    <p className="text-sm text-gray-900">{notification.message}</p>
                    <p className="text-xs text-gray-500 mt-1">{notification.time}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Password Change Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex items-center mb-4">
              <Key className="text-blue-600 mr-2" size={24} />
              <h2 className="text-xl font-semibold">Change Password</h2>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div className="flex space-x-3 mt-6">
              <button
                onClick={handlePasswordChange}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Change Password
              </button>
              <button
                onClick={() => setShowPasswordModal(false)}
                className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FileDashboard;