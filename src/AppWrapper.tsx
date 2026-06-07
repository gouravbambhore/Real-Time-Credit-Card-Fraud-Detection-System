import React, { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Login } from './components/Login';
import FraudShieldPro from './App.jsx';
import { Bell, LogOut, User as UserIcon, Shield, AlertCircle } from 'lucide-react';

const AppContent: React.FC = () => {
  const { user, logout, socket, initializing } = useAuth();
  const [alerts, setAlerts] = useState<any[]>([]);
  const [showAlerts, setShowAlerts] = useState(false);

  useEffect(() => {
    if (socket) {
      socket.on('fraud_alert', (alert) => {
        console.log('New fraud alert:', alert);
        setAlerts((prev) => [alert, ...prev.slice(0, 9)]);

        if (Notification.permission === 'granted') {
          new Notification('Fraud Alert', {
            body: alert.message,
            icon: '/favicon.ico'
          });
        }
      });
    }

    return () => {
      if (socket) {
        socket.off('fraud_alert');
      }
    };
  }, [socket]);

  useEffect(() => {
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm border-b sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Shield className="w-8 h-8 text-teal-600" />
                <div>
                  <h1 className="text-xl font-bold text-gray-900">FRAUD SHIELD PRO</h1>
                  <p className="text-xs text-gray-500">{user.role === 'admin' ? 'Admin Dashboard' : 'User Dashboard'}</p>
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="relative">
                <button
                  onClick={() => setShowAlerts(!showAlerts)}
                  className="relative p-2 hover:bg-gray-100 rounded-lg transition"
                >
                  <Bell className="w-6 h-6 text-gray-600" />
                  {alerts.length > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                      {alerts.length}
                    </span>
                  )}
                </button>

                {showAlerts && (
                  <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-xl border max-h-96 overflow-y-auto">
                    <div className="p-4 border-b bg-gray-50">
                      <h3 className="font-semibold text-gray-900">Real-Time Alerts</h3>
                    </div>
                    {alerts.length === 0 ? (
                      <div className="p-8 text-center text-gray-500">
                        <Bell className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                        <p>No alerts yet</p>
                      </div>
                    ) : (
                      <div className="divide-y">
                        {alerts.map((alert, index) => (
                          <div key={index} className="p-4 hover:bg-gray-50">
                            <div className="flex items-start space-x-3">
                              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900">{alert.message}</p>
                                <p className="text-xs text-gray-500 mt-1">
                                  Transaction: {alert.transactionId}
                                </p>
                                <p className="text-xs text-gray-400 mt-1">
                                  {new Date(alert.timestamp).toLocaleString()}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-3 px-4 py-2 bg-gray-100 rounded-lg">
                <UserIcon className="w-5 h-5 text-gray-600" />
                <div>
                  <p className="text-sm font-semibold text-gray-900">{user.fullName}</p>
                  <p className="text-xs text-gray-500 capitalize">{user.role}</p>
                </div>
              </div>

              <button
                onClick={logout}
                className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm font-medium">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6">
        {user.role === 'admin' ? (
          <FraudShieldPro />
        ) : (
          <div className="bg-white rounded-xl p-8 shadow-lg">
            <div className="text-center">
              <Shield className="w-16 h-16 mx-auto mb-4 text-teal-600" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">User Dashboard</h2>
              <p className="text-gray-600 mb-6">View your personal transaction history and alerts</p>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 max-w-2xl mx-auto">
                <p className="text-sm text-blue-900">
                  Your personal transaction monitoring dashboard is coming soon.
                  You can view your transactions and receive real-time fraud alerts.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const AppWrapper: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};
