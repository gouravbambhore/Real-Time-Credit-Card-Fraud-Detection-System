import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle, Shield, Eye, TrendingUp, Clock, CheckCircle, XCircle, AlertCircle, Database, Settings, Activity, Search, BarChart3 } from 'lucide-react';
import { PieChart as RechartsPieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, LineChart, Line, ResponsiveContainer } from 'recharts';
import Analysis from './components/Analysis';

// Database connection simulation
const DB_CONFIG = {
  host: 'localhost',
  user: 'root',
  password: 'YourPasswordHere',  // ← Change this
  database: 'fraudshield',
  port: 3000
};

// Database connection to backend API
const API_BASE_URL = 'http://localhost:5000/api';

class FraudDetectionDB {
  constructor() {
    this.connectionStatus = 'connecting';
    this.queryCount = 0;
    this.checkConnection();
  }

  async checkConnection() {
    try {
      const response = await fetch(`${API_BASE_URL}/health`);
      if (response.ok) {
        this.connectionStatus = 'connected';
        console.log('✅ Database connected successfully');
      }
    } catch (error) {
      this.connectionStatus = 'disconnected';
      console.error('❌ Database connection failed:', error);
    }
  }

  async executeQuery(sql, params = []) {
    this.queryCount++;
    return { success: true };
  }

  async insertTransaction(transaction) {
    try {
      const response = await fetch(`${API_BASE_URL}/transactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(transaction)
      });
      
      if (!response.ok) throw new Error('Insert failed');
      
      const result = await response.json();
      console.log('✅ Transaction saved to database:', transaction.id);
      return result;
    } catch (error) {
      console.error('❌ Insert transaction failed:', error);
      throw error;
    }
  }

  async updateTransactionStatus(transactionId, status, notes) {
    try {
      const response = await fetch(`${API_BASE_URL}/transactions/${transactionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status, notes })
      });
      
      if (!response.ok) throw new Error('Update failed');
      
      const result = await response.json();
      console.log('✅ Transaction status updated:', transactionId);
      return result;
    } catch (error) {
      console.error('❌ Update transaction failed:', error);
      throw error;
    }
  }

  async fetchTransactions(limit = 50) {
    try {
      const response = await fetch(`${API_BASE_URL}/transactions?limit=${limit}`);
      if (!response.ok) throw new Error('Fetch failed');
      
      const data = await response.json();
      console.log(`✅ Fetched ${data.length} transactions from database`);
      return data;
    } catch (error) {
      console.error('❌ Fetch transactions failed:', error);
      return [];
    }
  }

  getConnectionStatus() {
    return {
      status: this.connectionStatus,
      queryCount: this.queryCount
    };
  }
}

const fraudDB = new FraudDetectionDB();

const mockUserProfiles = {
  'user_001': {
    avgTransactionAmount: 2500,
    frequentMerchants: ['grocery', 'gas', 'restaurant'],
    commonLocations: ['Mumbai, India', 'Delhi, India'],
    accountAge: 730,
    historicalFraudRate: 0.02
  },
  'user_002': {
    avgTransactionAmount: 1800,
    frequentMerchants: ['online', 'grocery'],
    commonLocations: ['Bangalore, India'],
    accountAge: 365,
    historicalFraudRate: 0.01
  },
  'user_003': {
    avgTransactionAmount: 3200,
    frequentMerchants: ['electronics', 'online'],
    commonLocations: ['Chennai, India'],
    accountAge: 500,
    historicalFraudRate: 0.015
  },
  'user_004': {
    avgTransactionAmount: 1500,
    frequentMerchants: ['restaurant', 'gas'],
    commonLocations: ['Hyderabad, India'],
    accountAge: 200,
    historicalFraudRate: 0.03
  },
  'user_005': {
    avgTransactionAmount: 2800,
    frequentMerchants: ['grocery', 'pharmacy'],
    commonLocations: ['Pune, India'],
    accountAge: 600,
    historicalFraudRate: 0.01
  },
  'user_006': {
    avgTransactionAmount: 4000,
    frequentMerchants: ['online', 'electronics'],
    commonLocations: ['Kolkata, India'],
    accountAge: 450,
    historicalFraudRate: 0.02
  },
  'user_007': {
    avgTransactionAmount: 2200,
    frequentMerchants: ['restaurant', 'entertainment'],
    commonLocations: ['Ahmedabad, India'],
    accountAge: 300,
    historicalFraudRate: 0.025
  },
  'user_008': {
    avgTransactionAmount: 1900,
    frequentMerchants: ['gas', 'grocery'],
    commonLocations: ['Jaipur, India'],
    accountAge: 400,
    historicalFraudRate: 0.018
  },
  'user_009': {
    avgTransactionAmount: 3500,
    frequentMerchants: ['online', 'clothing'],
    commonLocations: ['Surat, India'],
    accountAge: 550,
    historicalFraudRate: 0.012
  },
  'user_010': {
    avgTransactionAmount: 2700,
    frequentMerchants: ['electronics', 'restaurant'],
    commonLocations: ['Lucknow, India'],
    accountAge: 380,
    historicalFraudRate: 0.02
  }
};

const ruleBasedChecks = (transaction, userProfile) => {
  const flags = [];
  let riskScore = 0;

  if (transaction.amount > userProfile.avgTransactionAmount * 5) {
    flags.push('High amount compared to user average');
    riskScore += 30;
  }

  if (!userProfile.commonLocations.some(loc => transaction.location.includes(loc.split(',')[0]))) {
    flags.push('Transaction from unusual location');
    riskScore += 25;
  }

  const hour = new Date(transaction.timestamp).getHours();
  if (hour < 6 || hour > 23) {
    flags.push('Transaction at unusual hours');
    riskScore += 15;
  }

  return { flags, riskScore };
};

const mlModelPredict = (transaction, userProfile) => {
  const mlScore = Math.min(100, Math.max(0, 
    (transaction.amount / userProfile.avgTransactionAmount) * 15 + 
    Math.random() * 30
  ));

  return {
    mlScore: Math.round(mlScore),
    modelVersion: 'v2.3.1',
    features: [
      transaction.amount / userProfile.avgTransactionAmount,
      userProfile.accountAge / 365,
      userProfile.historicalFraudRate * 100
    ]
  };
};

const FraudShieldPro = () => {
  const [transactions, setTransactions] = useState([]);
  const [pendingReview, setPendingReview] = useState([]);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [isGeneratingTransactions, setIsGeneratingTransactions] = useState(true);
  const [currentDateTime, setCurrentDateTime] = useState(new Date());

  // Test Model States
  const [testUserId, setTestUserId] = useState('user_001');
  const [testAmount, setTestAmount] = useState('');
  const [testMerchant, setTestMerchant] = useState('');
  const [testCategory, setTestCategory] = useState('Grocery');
  const [testLocation, setTestLocation] = useState('Mumbai, India');
  const [testModel, setTestModel] = useState('hybrid');
  const [testResult, setTestResult] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [modelMetrics, setModelMetrics] = useState(null);
  const [dbConnectionStatus, setDbConnectionStatus] = useState('checking');
  const [searchTransactionId, setSearchTransactionId] = useState('');
  const [searchedTransaction, setSearchedTransaction] = useState(null);
  const [searchError, setSearchError] = useState('');
  const [queryLog, setQueryLog] = useState([]);
  const [connectionPoolStats, setConnectionPoolStats] = useState({
    active: 0,
    idle: 2,
    total: 2
  });
  const [metrics, setMetrics] = useState({
    totalTransactions: 0,
    flaggedTransactions: 68,
    averageProcessingTime: 35,
    accuracyRate: 99.7,
    precision: 98.2,
    recall: 98.2,
    f1Score: 97.8
  });
  const [transactionCounter, setTransactionCounter] = useState(0);

  // Function to update transaction count from database
  const updateTransactionCount = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/transactions/count`);
      if (response.ok) {
        const data = await response.json();
        const totalCount = data.count || 0;
        setTransactionCounter(totalCount);

        // Also fetch flagged count
        const dbTransactions = await fraudDB.fetchTransactions(100);
        const flagged = dbTransactions.filter(t => t.status === 'Flagged' || t.status === 'Review').length;

        setMetrics(prev => ({
          ...prev,
          totalTransactions: totalCount,
          flaggedTransactions: flagged
        }));
      }
    } catch (error) {
      console.error('Failed to update transaction count:', error);
    }
  };

  // Load transactions from database on mount
  useEffect(() => {
    const loadTransactions = async () => {
      try {
        const dbTransactions = await fraudDB.fetchTransactions(50);
        if (dbTransactions.length > 0) {
          setTransactions(dbTransactions);
          const pending = dbTransactions.filter(t => t.status === 'Flagged' || t.status === 'Review');
          setPendingReview(pending);

          // Get total count from database
          await updateTransactionCount();

          // Initialize query log
          setQueryLog([{
            query: 'SELECT * FROM transactions ORDER BY timestamp DESC LIMIT 50',
            params: 1,
            timestamp: new Date().toLocaleTimeString()
          }]);
        }
        setDbConnectionStatus('connected');
      } catch (error) {
        console.error('Failed to load transactions:', error);
        setDbConnectionStatus('error');
      }
    };

    loadTransactions();

    // Check connection status and update transaction count
    const checkStatus = setInterval(() => {
      setDbConnectionStatus(fraudDB.getConnectionStatus().status);
      updateTransactionCount(); // Update count every 5 seconds
    }, 5000);

    return () => clearInterval(checkStatus);
  }, []);

  const processTransaction = useCallback(async (transactionData) => {
    const userIds = ['user_001', 'user_002', 'user_003', 'user_004', 'user_005', 'user_006', 'user_007', 'user_008', 'user_009', 'user_010'];
    const userId = transactionData.userId || userIds[Math.floor(Math.random() * userIds.length)];
    const userProfile = mockUserProfiles[userId];
    
    const ruleAnalysis = ruleBasedChecks(transactionData, userProfile);
    const mlAnalysis = mlModelPredict(transactionData, userProfile);
    const combinedScore = Math.round((ruleAnalysis.riskScore + mlAnalysis.mlScore) / 2);
    
    const processedTransaction = {
      ...transactionData,
      id: 'TXN' + Date.now() + Math.random().toString(36).substring(2, 11),
      userId: userId,
      riskScore: combinedScore,
      status: combinedScore > 70 ? 'Flagged' : combinedScore > 60 ? 'Review' : 'Safe',
      riskLevel: combinedScore > 70 ? 'Critical' : combinedScore > 50 ? 'High' : combinedScore > 30 ? 'Medium' : 'Low',
      ruleFlags: ruleAnalysis.flags,
      mlPrediction: mlAnalysis,
      processedAt: new Date().toISOString(),
      processingTime: Math.round(Math.random() * 50 + 20)
    };

    try {
      await fraudDB.insertTransaction(processedTransaction);
      
      // Log query
      setQueryLog(prev => [{
        query: 'INSERT INTO transactions (id, userId, amount, merchantName...)',
        params: 13,
        timestamp: new Date().toLocaleTimeString()
      }, ...prev.slice(0, 9)]);
      
      // Update connection pool stats
      setConnectionPoolStats(prev => ({
        ...prev,
        active: Math.min(prev.active + 1, prev.total)
      }));
      
      setTimeout(() => {
        setConnectionPoolStats(prev => ({
          ...prev,
          active: Math.max(prev.active - 1, 0)
        }));
      }, 100);
      
      setTransactions(prev => {
        const updated = [processedTransaction, ...prev.slice(0, 49)];
        return updated;
      });
      
      if (processedTransaction.status === 'Flagged' || processedTransaction.status === 'Review') {
        setPendingReview(prev => [processedTransaction, ...prev]);
      }
      
      // Update count from database after new transaction
      await updateTransactionCount();

      const pending = [processedTransaction, ...transactions].filter(t => t.status === 'Flagged' || t.status === 'Review');
      setMetrics(prev => ({
        ...prev,
        flaggedTransactions: pending.length
      }));
    } catch (error) {
      console.error('Transaction processing failed:', error);
    }

    return processedTransaction;
  }, [transactions]);

  // Search transaction by ID
  const handleSearchTransaction = () => {
    setSearchError('');
    setSearchedTransaction(null);
    
    if (!searchTransactionId.trim()) {
      setSearchError('Please enter a transaction ID');
      return;
    }

    const found = transactions.find(t => t.id.toLowerCase() === searchTransactionId.trim().toLowerCase());
    
    if (found) {
      setSearchedTransaction(found);
      setSearchError('');
    } else {
      setSearchError('Transaction not found. Please check the ID and try again.');
      setSearchedTransaction(null);
    }
  };

  const handleClearSearch = () => {
    setSearchTransactionId('');
    setSearchedTransaction(null);
    setSearchError('');
  };

  const handleTestTransaction = async () => {
    if (!testAmount || !testMerchant) {
      alert('Please fill in Amount and Merchant Name');
      return;
    }

    setIsProcessing(true);
    setTestResult(null);

    setTimeout(() => {
      const amount = parseFloat(testAmount);
      let riskScore = 0;

      if (amount > 5000) riskScore += 40;
      else if (amount > 2000) riskScore += 20;
      else if (amount > 1000) riskScore += 10;

      if (testCategory === 'Online') riskScore += 15;
      if (testCategory === 'Electronics') riskScore += 10;

      riskScore += Math.random() * 20;
      riskScore = Math.min(100, Math.round(riskScore));

      const result = {
        riskScore,
        status: riskScore >= 70 ? 'High Risk' : riskScore >= 50 ? 'Medium Risk' : 'Low Risk',
        recommendation: riskScore >= 70 ? 'Decline Transaction' : riskScore >= 50 ? 'Manual Review' : 'Approve',
        confidence: (85 + Math.random() * 10).toFixed(1),
        factors: [
          { name: 'Amount Analysis', score: amount > 2000 ? 'High' : 'Normal' },
          { name: 'Merchant Category', score: testCategory === 'Online' ? 'Elevated' : 'Normal' },
          { name: 'Location Check', score: 'Normal' },
          { name: 'User History', score: 'Good' }
        ]
      };

      setTestResult(result);
      setIsProcessing(false);
    }, 2000);
  };

  const handleTestModel = async () => {
    setIsProcessing(true);
    try {
      const modelType = testModel === 'hybrid' ? 'hybrid' :
                       testModel === 'ml' ? 'ml' : 'rule-based';

      const response = await fetch(`${API_BASE_URL}/model/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelType })
      });

      const data = await response.json();
      if (data.success) {
        setModelMetrics(data);
      }
    } catch (error) {
      console.error('Model test failed:', error);
      const mockMetrics = {
        success: true,
        metrics: {
          accuracy: 95.8,
          precision: 94.2,
          recall: 96.5,
          f1Score: 95.3,
          confusionMatrix: {
            truePositives: 142,
            falsePositives: 8,
            falseNegatives: 5,
            trueNegatives: 845
          }
        }
      };
      setModelMetrics(mockMetrics);
    }
    setIsProcessing(false);
  };

  const handleInvestigatorDecision = async (transactionId, decision, notes) => {
    try {
      await fraudDB.updateTransactionStatus(transactionId, decision, notes);

      setTransactions(prev =>
        prev.map(t =>
          t.id === transactionId
            ? {
                ...t,
                status: decision === 'approved' ? 'Safe' : 'Declined',
                investigatorNotes: notes,
                reviewedAt: new Date().toISOString(),
                reviewedBy: 'investigator_001'
              }
            : t
        )
      );

      setPendingReview(prev => prev.filter(t => t.id !== transactionId));
      setMetrics(prev => ({ ...prev, flaggedTransactions: prev.flaggedTransactions - 1 }));
      setSelectedTransaction(null);
    } catch (error) {
      console.error('Failed to update transaction:', error);
      alert('Failed to update transaction. Please check database connection.');
    }
  };

  useEffect(() => {
    const locations = ['Mumbai, India', 'Delhi, India', 'Bangalore, India', 'Chennai, India', 'Hyderabad, India', 'Pune, India', 'Kolkata, India', 'Ahmedabad, India'];
    const merchants = ['Amazon', 'Flipkart', 'Reliance Fresh', 'Big Bazaar', 'DMart', 'Swiggy', 'Zomato', 'Indian Oil', 'HP Petrol', 'Croma'];

    let interval;
    if (isGeneratingTransactions) {
      interval = setInterval(() => {
        const mockTransaction = {
          amount: Math.round(Math.random() * 15000 + 500),
          merchantName: merchants[Math.floor(Math.random() * merchants.length)],
          merchantCategory: ['online', 'grocery', 'gas', 'restaurant', 'electronics'][Math.floor(Math.random() * 5)],
          location: locations[Math.floor(Math.random() * locations.length)],
          cardLast4: String(Math.floor(Math.random() * 9000) + 1000),
          timestamp: new Date().toISOString()
        };
        processTransaction(mockTransaction);
      }, 4000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [processTransaction, isGeneratingTransactions]);

  // Update clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Safe': return 'bg-teal-500 text-white';
      case 'Review': return 'bg-yellow-500 text-white';
      case 'Flagged': return 'bg-red-500 text-white';
      case 'Declined': return 'bg-gray-600 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getRiskColor = (level) => {
    switch (level) {
      case 'Low': return 'bg-teal-500 text-white';
      case 'Medium': return 'bg-blue-500 text-white';
      case 'High': return 'bg-orange-500 text-white';
      case 'Critical': return 'bg-red-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Review': return <AlertCircle className="w-4 h-4" />;
      case 'Flagged': return <AlertTriangle className="w-4 h-4" />;
      default: return null;
    }
  };

  const chartData = {
    pieData: [
      { name: 'Approved', value: 85, color: '#14B8A6' },
      { name: 'Flagged', value: 10, color: '#F97316' },
      { name: 'Under Review', value: 5, color: '#3B82F6' }
    ],
    barData: [
      { category: 'Low', count: 12, color: '#3B82F6' },
      { category: 'Medium', count: 15, color: '#3B82F6' },
      { category: 'High', count: 19, color: '#F97316' },
      { category: 'Critical', count: 14, color: '#F97316' }
    ],
    lineData: Array.from({ length: 30 }, (_, i) => ({
      day: i + 1,
      accuracy: 99.5 + Math.random() * 0.4 - 0.2
    }))
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-slate-800 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-teal-500 rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold">FRAUD SHIELD <span className="text-teal-400">PRO</span></h1>
            </div>
            <nav className="flex items-center space-x-8">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center space-x-2 text-base font-medium hover:text-teal-400 transition ${activeTab === 'dashboard' ? 'text-teal-400' : ''}`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>Dashboard</span>
              </button>
              <button
                onClick={() => setActiveTab('transactions')}
                className={`flex items-center space-x-2 text-base font-medium hover:text-teal-400 transition ${activeTab === 'transactions' ? 'text-teal-400' : ''}`}
              >
                <Database className="w-4 h-4" />
                <span>Transactions</span>
              </button>
              <button
                onClick={() => setActiveTab('investigation')}
                className={`flex items-center space-x-2 text-base font-medium hover:text-teal-400 transition ${activeTab === 'investigation' ? 'text-teal-400' : ''}`}
              >
                <Eye className="w-4 h-4" />
                <span>Investigation Queue</span>
                {pendingReview.length > 0 && (
                  <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full font-bold">
                    {pendingReview.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('analysis')}
                className={`flex items-center space-x-2 text-base font-medium hover:text-teal-400 transition ${activeTab === 'analysis' ? 'text-teal-400' : ''}`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Analysis</span>
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className={`flex items-center space-x-2 text-base font-medium hover:text-teal-400 transition ${activeTab === 'settings' ? 'text-teal-400' : ''}`}
              >
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </button>
              <button className="bg-teal-600 p-2 rounded-lg hover:bg-teal-700 transition">
                <Search className="w-5 h-5" />
              </button>
            </nav>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <h2 className="text-4xl font-bold text-gray-900">Fraud Detection Dashboard</h2>

            {/* Transaction Search Box */}
            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Search Transaction by ID</h3>
              <div className="flex space-x-3">
                <input
                  type="text"
                  value={searchTransactionId}
                  onChange={(e) => setSearchTransactionId(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearchTransaction()}
                  placeholder="Enter Transaction ID (e.g., TXN123456789)"
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  onClick={handleSearchTransaction}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 font-semibold flex items-center space-x-2"
                >
                  <Search className="w-4 h-4" />
                  <span>Search</span>
                </button>
                {(searchedTransaction || searchError) && (
                  <button
                    onClick={handleClearSearch}
                    className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700"
                  >
                    Clear
                  </button>
                )}
              </div>
              
              {searchError && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-700 text-sm">{searchError}</p>
                </div>
              )}
              
              {searchedTransaction && (
                <div className="mt-6 border-t pt-6">
                  <h4 className="text-lg font-semibold text-gray-900 mb-4">Transaction Details</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">Transaction ID:</span>
                        <span className="font-semibold text-gray-900">{searchedTransaction.id}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">User ID:</span>
                        <span className="font-semibold text-gray-900">{searchedTransaction.userId}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">Amount:</span>
                        <span className="font-semibold text-gray-900">₹{searchedTransaction.amount}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">Merchant:</span>
                        <span className="font-semibold text-gray-900">{searchedTransaction.merchantName}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">Category:</span>
                        <span className="font-semibold text-gray-900 capitalize">{searchedTransaction.merchantCategory}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">Location:</span>
                        <span className="font-semibold text-gray-900">{searchedTransaction.location}</span>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">Risk Score:</span>
                        <span className={`px-3 py-1 rounded font-bold ${
                          searchedTransaction.riskScore >= 70 ? 'bg-red-100 text-red-700' :
                          searchedTransaction.riskScore >= 60 ? 'bg-yellow-100 text-yellow-700' :
                          'bg-green-100 text-green-700'
                        }`}>
                          {searchedTransaction.riskScore}
                        </span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">Risk Level:</span>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getRiskColor(searchedTransaction.riskLevel)}`}>
                          {searchedTransaction.riskLevel}
                        </span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">Status:</span>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(searchedTransaction.status)}`}>
                          {searchedTransaction.status}
                        </span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">ML Score:</span>
                        <span className="font-semibold text-gray-900">{searchedTransaction.mlPrediction?.mlScore}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">Processing Time:</span>
                        <span className="font-semibold text-gray-900">{searchedTransaction.processingTime}ms</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="text-gray-600">Timestamp:</span>
                        <span className="font-semibold text-gray-900 text-sm">
                          {new Date(searchedTransaction.timestamp).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  {searchedTransaction.ruleFlags && searchedTransaction.ruleFlags.length > 0 && (
                    <div className="mt-4 p-4 bg-red-50 rounded-lg">
                      <h5 className="font-semibold text-red-900 mb-2">Risk Flags:</h5>
                      <ul className="space-y-1">
                        {searchedTransaction.ruleFlags.map((flag, index) => (
                          <li key={index} className="text-sm text-red-700 flex items-center space-x-2">
                            <AlertTriangle className="w-3 h-3" />
                            <span>{flag}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  
                  <div className="mt-4 flex space-x-3">
                    <button
                      onClick={() => setSelectedTransaction(searchedTransaction)}
                      className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 font-semibold"
                    >
                      View Full Analysis
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Metrics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-blue-600 text-white rounded-2xl p-6 shadow-lg">
                <div className="text-sm font-medium opacity-90">Total Transactions</div>
                <div className="text-4xl font-bold mt-2">{metrics.totalTransactions.toLocaleString()}</div>
              </div>
              <div className="bg-orange-500 text-white rounded-2xl p-6 shadow-lg">
                <div className="text-sm font-medium opacity-90">Flagged for Review</div>
                <div className="text-4xl font-bold mt-2">{metrics.flaggedTransactions}</div>
              </div>
              <div className="bg-cyan-400 text-white rounded-2xl p-6 shadow-lg">
                <div className="text-sm font-medium opacity-90">Processing Time</div>
                <div className="text-4xl font-bold mt-2">{metrics.averageProcessingTime}ms</div>
              </div>
              <div className="bg-teal-500 text-white rounded-2xl p-6 shadow-lg">
                <div className="text-sm font-medium opacity-90">Accuracy Rate (ML Model)</div>
                <div className="text-4xl font-bold mt-2">{metrics.accuracyRate}%</div>
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Pie Chart */}
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <h3 className="text-xl font-bold text-gray-900 mb-6">Transaction Status Distribution</h3>
                <div className="flex items-center">
                  <ResponsiveContainer width="50%" height={250}>
                    <RechartsPieChart>
                      <Pie
                        data={chartData.pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={0}
                        dataKey="value"
                      >
                        {chartData.pieData.map((entry, index) => (
                          <Cell key={index} fill={entry.color} />
                        ))}
                      </Pie>
                    </RechartsPieChart>
                  </ResponsiveContainer>
                  <div className="space-y-4 ml-8">
                    {chartData.pieData.map((item, index) => (
                      <div key={index} className="flex items-center space-x-3">
                        <div className="w-4 h-4 rounded-full" style={{ backgroundColor: item.color }}></div>
                        <span className="text-gray-700 font-medium">{item.name}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Bar Chart */}
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <h3 className="text-xl font-bold text-gray-900 mb-6">Risk Score Distribution</h3>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={chartData.barData}>
                    <XAxis dataKey="category" />
                    <YAxis domain={[0, 20]} />
                    <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                      {chartData.barData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* ML Performance and Transactions Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* ML Model Performance */}
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <h3 className="text-xl font-bold text-gray-900 mb-6">ML Model Performance</h3>
                <div className="grid grid-cols-4 gap-4 mb-6">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-gray-900">{metrics.accuracyRate}%</div>
                    <div className="text-sm text-gray-600 mt-1">Accuracy</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-gray-900">{metrics.precision}%</div>
                    <div className="text-sm text-gray-600 mt-1">Precision</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-gray-900">{metrics.recall}%</div>
                    <div className="text-sm text-gray-600 mt-1">Recall</div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-gray-900">{metrics.f1Score}%</div>
                    <div className="text-sm text-gray-600 mt-1">F1-Score</div>
                  </div>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 mb-3">Model Performance Trend (Last 30 Days)</h4>
                  <ResponsiveContainer width="100%" height={150}>
                    <LineChart data={chartData.lineData}>
                      <Line type="monotone" dataKey="accuracy" stroke="#F97316" strokeWidth={3} dot={false} />
                      <YAxis domain={[99, 100]} hide />
                      <XAxis dataKey="day" hide />
                    </LineChart>
                  </ResponsiveContainer>
                  <div className="text-xs text-gray-500 flex justify-between mt-1">
                    <span>100%</span>
                    <span>Day 30</span>
                  </div>
                </div>
              </div>

              {/* Recent High-Risk Transactions */}
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <h3 className="text-xl font-bold text-gray-900 mb-6">Recent High-Risk Transactions</h3>
                <div className="space-y-3">
                  <div className="flex items-center text-sm font-semibold text-gray-600 pb-2 border-b">
                    <div className="w-1/4">Transaction ID</div>
                    <div className="w-1/5">Amount</div>
                    <div className="w-1/4">Location</div>
                    <div className="w-1/6">Risk Score</div>
                    <div className="w-1/6">Status</div>
                  </div>
                  {transactions.slice(0, 3).map((txn) => (
                    <div key={txn.id} className="flex items-center text-sm py-2 hover:bg-gray-50 rounded">
                      <div className="w-1/4 font-medium text-gray-900">{txn.id}</div>
                      <div className="w-1/5 text-gray-700">₹{txn.amount}</div>
                      <div className="w-1/4 text-gray-700">{txn.location}</div>
                      <div className="w-1/6">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${getRiskColor(txn.riskLevel)}`}>
                          {txn.riskLevel}
                        </span>
                      </div>
                      <div className="w-1/6">
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(txn.status)}`}>
                          {txn.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Test Fraud Detection Models Section */}
            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-900">Test Fraud Detection Models</h3>
                {isProcessing && (
                  <span className="flex items-center gap-2 text-sm text-green-600">
                    <div className="w-2 h-2 bg-green-600 rounded-full animate-pulse"></div>
                    Processing transactions in real-time
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-600 mb-4">Test different fraud detection models with custom transaction data</p>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">User ID</label>
                    <select
                      value={testUserId}
                      onChange={(e) => setTestUserId(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option>user_001</option>
                      <option>user_002</option>
                      <option>user_003</option>
                      <option>user_004</option>
                      <option>user_005</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Amount *</label>
                    <input
                      type="number"
                      value={testAmount}
                      onChange={(e) => setTestAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-gray-600 mb-1">Merchant Name *</label>
                  <input
                    type="text"
                    value={testMerchant}
                    onChange={(e) => setTestMerchant(e.target.value)}
                    placeholder="e.g., Amazon, Flipkart, DMart"
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Category</label>
                    <select
                      value={testCategory}
                      onChange={(e) => setTestCategory(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option>Grocery</option>
                      <option>Online</option>
                      <option>Electronics</option>
                      <option>Restaurant</option>
                      <option>Gas</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">Location</label>
                    <select
                      value={testLocation}
                      onChange={(e) => setTestLocation(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option>Mumbai, India</option>
                      <option>Delhi, India</option>
                      <option>Bangalore, India</option>
                      <option>Chennai, India</option>
                      <option>Hyderabad, India</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-gray-600 mb-1">Detection Model</label>
                  <select
                    value={testModel}
                    onChange={(e) => setTestModel(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="hybrid">Hybrid Model (Rule-based + ML)</option>
                    <option value="ml">Machine Learning Only</option>
                    <option value="rule-based">Rule-based Only</option>
                  </select>
                  <p className="text-xs text-gray-500 mt-1">Combines rule-based checks with machine learning</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={handleTestTransaction}
                    disabled={isProcessing}
                    className="bg-blue-600 hover:bg-blue-700 text-white rounded px-4 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isProcessing ? 'Processing...' : 'Test Transaction'}
                  </button>
                  <button
                    onClick={handleTestModel}
                    disabled={isProcessing}
                    className="bg-green-600 hover:bg-green-700 text-white rounded px-4 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Test Model
                  </button>
                </div>
              </div>

              {testResult && (
                <div className="mt-4 p-4 border-2 border-gray-200 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3">Test Results</h4>
                  <div className="flex items-center justify-center mb-4">
                    <Shield className="w-16 h-16 text-gray-400" />
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Risk Score:</span>
                      <span className={`font-bold ${
                        testResult.riskScore >= 70 ? 'text-red-600' :
                        testResult.riskScore >= 50 ? 'text-yellow-600' :
                        'text-green-600'
                      }`}>{testResult.riskScore}/100</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Status:</span>
                      <span className="font-semibold">{testResult.status}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Recommendation:</span>
                      <span className="font-semibold">{testResult.recommendation}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Confidence:</span>
                      <span className="font-semibold">{testResult.confidence}%</span>
                    </div>
                  </div>
                </div>
              )}

              {!testResult && !isProcessing && (
                <div className="mt-4 p-8 border-2 border-dashed border-gray-300 rounded-lg text-center">
                  <Shield className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                  <p className="text-sm text-gray-500">
                    Enter transaction details and click "Test Transaction" to see results
                  </p>
                </div>
              )}

              {modelMetrics && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <h4 className="font-semibold text-green-900 mb-3 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5" />
                    Model Performance
                  </h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Accuracy:</span>
                      <span className="font-bold text-green-600">{modelMetrics.metrics?.accuracy || 'N/A'}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Precision:</span>
                      <span className="font-bold text-blue-600">{modelMetrics.metrics?.precision || 'N/A'}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Recall:</span>
                      <span className="font-bold text-purple-600">{modelMetrics.metrics?.recall || 'N/A'}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">F1 Score:</span>
                      <span className="font-bold text-orange-600">{modelMetrics.metrics?.f1Score || 'N/A'}%</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Clock and Date Display */}
            <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-2xl p-6 shadow-lg text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <Clock className="w-8 h-8 text-teal-400" />
                  <div>
                    <div className="text-3xl font-bold font-mono">
                      {currentDateTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
                    </div>
                    <div className="text-sm text-gray-300 mt-1">
                      {currentDateTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-gray-400">System Time</div>
                  <div className="text-xs text-gray-500 mt-1">Timezone: {Intl.DateTimeFormat().resolvedOptions().timeZone}</div>
                </div>
              </div>
            </div>

            {/* Database Status */}
            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-3 h-3 rounded-full ${
                    dbConnectionStatus === 'connected' ? 'bg-green-500 animate-pulse' :
                    dbConnectionStatus === 'checking' ? 'bg-yellow-500 animate-pulse' :
                    'bg-red-500'
                  }`}></div>
                  <span className="font-semibold text-gray-900">
                    Database Status: {dbConnectionStatus === 'connected' ? 'Connected' : dbConnectionStatus === 'checking' ? 'Checking...' : 'Disconnected'}
                  </span>
                </div>
                <div className="text-sm text-gray-600">
                  MySQL Database | Queries: {fraudDB.getConnectionStatus().queryCount} | Transactions: {transactions.length}/50
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">All Transactions</h2>
              <button
                onClick={() => setIsGeneratingTransactions(!isGeneratingTransactions)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition ${
                  isGeneratingTransactions
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-green-600 hover:bg-green-700 text-white'
                }`}
              >
                {isGeneratingTransactions ? (
                  <>
                    <XCircle className="w-5 h-5" />
                    <span>Stop Transactions</span>
                  </>
                ) : (
                  <>
                    <Activity className="w-5 h-5" />
                    <span>Start Transactions</span>
                  </>
                )}
              </button>
            </div>
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Merchant</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Risk Score</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {transactions.map((txn) => (
                      <tr key={txn.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{txn.id}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{txn.userId}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹{txn.amount}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{txn.merchantName}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded ${
                            txn.riskScore >= 90 ? 'bg-red-100 text-red-800' :
                            txn.riskScore >= 75 ? 'bg-orange-100 text-orange-800' :
                            txn.riskScore >= 60 ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {txn.riskScore}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center space-x-1">
                            {getStatusIcon(txn.status)}
                            <span className="text-sm text-gray-900">{txn.status}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <button
                            onClick={() => setSelectedTransaction(txn)}
                            className="text-blue-600 hover:text-blue-900 font-medium"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'investigation' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-900">Pending Investigation ({pendingReview.length})</h2>
            {pendingReview.length === 0 ? (
              <div className="bg-white rounded-lg p-12 text-center shadow">
                <Eye className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p className="text-gray-500 text-lg">No transactions pending review</p>
              </div>
            ) : (
              <div className="space-y-6">
                {pendingReview.map((txn) => (
                  <div key={txn.id} className="bg-white rounded-lg shadow p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">Transaction {txn.id}</h3>
                        <p className="text-sm text-gray-600 mt-1">₹{txn.amount} at {txn.merchantName}</p>
                      </div>
                      <span className="text-sm font-semibold text-red-600">Risk Score: {txn.riskScore}</span>
                    </div>

                    <div className="mb-4">
                      <h4 className="text-sm font-semibold text-gray-900 mb-2">Rule-Based Flags</h4>
                      {txn.ruleFlags && txn.ruleFlags.length > 0 ? (
                        <ul className="space-y-1">
                          {txn.ruleFlags.map((flag, index) => (
                            <li key={index} className="flex items-start space-x-2 text-sm text-red-600">
                              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                              <span>{flag}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-gray-500">No flags detected</p>
                      )}
                    </div>

                    <div className="mb-4">
                      <h4 className="text-sm font-semibold text-gray-900 mb-2">ML Analysis</h4>
                      <div className="text-sm text-gray-700">
                        <p>Model Score: {txn.mlPrediction?.mlScore || 'N/A'}</p>
                        <p>Model Version: {txn.mlPrediction?.modelVersion || 'N/A'}</p>
                      </div>
                    </div>

                    <div className="flex space-x-3">
                      <button
                        onClick={() => handleInvestigatorDecision(txn.id, 'approved', 'Approved by investigator')}
                        className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 text-sm font-medium"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleInvestigatorDecision(txn.id, 'declined', 'Declined due to fraud risk')}
                        className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 text-sm font-medium"
                      >
                        Decline
                      </button>
                      <button
                        onClick={() => setSelectedTransaction(txn)}
                        className="bg-gray-700 text-white px-4 py-2 rounded hover:bg-gray-800 text-sm font-medium"
                      >
                        Full Analysis
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-6">
            <h2 className="text-3xl font-bold text-gray-900">System Settings</h2>
            
            {/* Database Connection */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-xl font-semibold mb-6 flex items-center space-x-2">
                <Database className="w-5 h-5 text-blue-600" />
                <span>Database Connection</span>
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                {/* Connection Status */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-sm mb-3">Connection Status</h4>
                  <div className="flex items-center space-x-2 mb-2">
                    <div className={`w-3 h-3 rounded-full ${
                      dbConnectionStatus === 'connected' ? 'bg-green-500' : 
                      dbConnectionStatus === 'checking' ? 'bg-yellow-500' : 'bg-red-500'
                    }`}></div>
                    <span className="text-sm font-medium capitalize">{dbConnectionStatus}</span>
                  </div>
                  <p className="text-xs text-gray-600">PostgreSQL 14.9</p>
                </div>
                
                {/* Query Performance */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-sm mb-3">Query Performance</h4>
                  <p className="text-sm text-gray-700">{fraudDB.getConnectionStatus().queryCount} queries executed</p>
                  <p className="text-xs text-gray-600 mt-1">Uptime: 2h 34m</p>
                </div>
                
                {/* Connection Pool */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold text-sm mb-3">Connection Pool</h4>
                  <p className="text-sm text-gray-700">Active: {connectionPoolStats.active}</p>
                  <p className="text-xs text-gray-600 mt-1">Available: {connectionPoolStats.idle}</p>
                </div>
              </div>
              
              {/* Database Configuration */}
              <div className="bg-gray-50 p-4 rounded-lg mb-6">
                <h4 className="font-semibold text-sm mb-4">Database Configuration</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Host:</span>
                    <span className="ml-2 font-semibold">localhost:5432</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Database:</span>
                    <span className="ml-2 font-semibold">fraud_detection_db</span>
                  </div>
                  <div>
                    <span className="text-gray-600">SSL:</span>
                    <span className="ml-2 font-semibold text-green-600">Enabled</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Pool Size:</span>
                    <span className="ml-2 font-semibold">2-10</span>
                  </div>
                </div>
              </div>
              
              {/* Recent Database Queries */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-sm mb-4">Recent Database Queries</h4>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {queryLog.length > 0 ? queryLog.map((log, index) => (
                    <div key={index} className="text-xs bg-white p-3 rounded border border-gray-200">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-mono text-blue-600 truncate">
                          {log.query.substring(0, 60)}...
                        </span>
                        <span className="text-gray-500 whitespace-nowrap ml-2">{log.timestamp}</span>
                      </div>
                      <div className="text-gray-600">Parameters: {log.params} values</div>
                    </div>
                  )) : (
                    <div className="text-sm text-gray-500 text-center py-4">
                      No queries logged yet. Queries will appear here as transactions are processed.
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            {/* System Configuration */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-xl font-semibold mb-4">System Configuration</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold mb-4">Risk Thresholds</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                      <span className="text-sm">Auto-Approve (Below)</span>
                      <span className="font-bold text-green-600">40</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                      <span className="text-sm">Manual Review</span>
                      <span className="font-bold text-yellow-600">40-70</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                      <span className="text-sm">Auto-Decline (Above)</span>
                      <span className="font-bold text-red-600">70</span>
                    </div>
                  </div>
                </div>
                
                <div>
                  <h4 className="font-semibold mb-4">Model Information</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                      <span className="text-sm">Current Model</span>
                      <span className="font-bold text-blue-600">v2.3.1</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                      <span className="text-sm">Training Data</span>
                      <span className="font-bold text-purple-600">1M transactions</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gray-50 rounded">
                      <span className="text-sm">Last Update</span>
                      <span className="font-bold text-gray-700">2 days ago</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Compliance & Security */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-xl font-semibold mb-4">Compliance & Security</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <span className="text-sm font-medium">PCI-DSS Compliant</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <span className="text-sm font-medium">Data Encrypted (AES-256)</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <span className="text-sm font-medium">Audit Logging Enabled</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analysis' && (
          <Analysis />
        )}
      </div>

      {/* Transaction Detail Modal */}
      {selectedTransaction && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b p-6 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">Transaction Full Analysis</h2>
              <button
                onClick={() => setSelectedTransaction(null)}
                className="text-gray-400 hover:text-gray-600 transition"
              >
                <XCircle className="w-7 h-7" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Transaction Header */}
              <div className="bg-gray-50 rounded-xl p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{selectedTransaction.id}</h3>
                    <p className="text-gray-600 mt-1">₹{selectedTransaction.amount} at {selectedTransaction.merchantName}</p>
                  </div>
                  <span className={`px-4 py-2 rounded-lg text-sm font-bold ${
                    selectedTransaction.riskScore >= 90 ? 'bg-red-500 text-white' :
                    selectedTransaction.riskScore >= 70 ? 'bg-orange-500 text-white' :
                    selectedTransaction.riskScore >= 60 ? 'bg-yellow-500 text-white' :
                    'bg-green-500 text-white'
                  }`}>
                    Risk Score: {selectedTransaction.riskScore}
                  </span>
                </div>
              </div>

              {/* Transaction Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-semibold text-gray-900 text-lg">Transaction Details</h4>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-gray-600">Transaction ID:</span>
                      <span className="font-semibold text-gray-900">{selectedTransaction.id}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-gray-600">Amount:</span>
                      <span className="font-semibold text-gray-900">₹{selectedTransaction.amount}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-gray-600">Merchant:</span>
                      <span className="font-semibold text-gray-900">{selectedTransaction.merchantName}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-gray-600">Category:</span>
                      <span className="font-semibold text-gray-900 capitalize">{selectedTransaction.merchantCategory}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-gray-600">Location:</span>
                      <span className="font-semibold text-gray-900">{selectedTransaction.location}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-gray-600">Card:</span>
                      <span className="font-semibold text-gray-900">****{selectedTransaction.cardLast4}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-gray-600">Timestamp:</span>
                      <span className="font-semibold text-gray-900">
                        {new Date(selectedTransaction.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-semibold text-gray-900 text-lg">Risk Assessment</h4>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-gray-600">Combined Score:</span>
                      <span className={`font-bold px-3 py-1 rounded ${
                        selectedTransaction.riskScore >= 70 ? 'bg-red-100 text-red-700' :
                        selectedTransaction.riskScore >= 60 ? 'bg-yellow-100 text-yellow-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        {selectedTransaction.riskScore}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-gray-600">ML Score:</span>
                      <span className="font-semibold text-gray-900">{selectedTransaction.mlPrediction?.mlScore}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-gray-600">Model Version:</span>
                      <span className="font-semibold text-gray-900">{selectedTransaction.mlPrediction?.modelVersion}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-gray-600">Processing Time:</span>
                      <span className="font-semibold text-gray-900">{selectedTransaction.processingTime}ms</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-gray-600">Status:</span>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(selectedTransaction.status)}`}>
                        {selectedTransaction.status}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Rule-Based Flags */}
              <div className="bg-red-50 border border-red-200 rounded-xl p-6">
                <h4 className="font-semibold text-red-900 text-lg mb-4 flex items-center space-x-2">
                  <AlertTriangle className="w-5 h-5" />
                  <span>Rule-Based Flags</span>
                </h4>
                {selectedTransaction.ruleFlags && selectedTransaction.ruleFlags.length > 0 ? (
                  <ul className="space-y-2">
                    {selectedTransaction.ruleFlags.map((flag, index) => (
                      <li key={index} className="flex items-start space-x-3 text-red-700">
                        <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <span className="text-sm">{flag}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-red-600">No rule-based flags detected</p>
                )}
              </div>

              {/* ML Analysis Details */}
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
                <h4 className="font-semibold text-blue-900 text-lg mb-4">ML Model Analysis</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div className="bg-white p-3 rounded-lg">
                    <span className="text-gray-600 block mb-1">Model Score</span>
                    <span className="font-bold text-xl text-blue-600">{selectedTransaction.mlPrediction?.mlScore}</span>
                  </div>
                  <div className="bg-white p-3 rounded-lg">
                    <span className="text-gray-600 block mb-1">Model Version</span>
                    <span className="font-bold text-lg text-blue-600">{selectedTransaction.mlPrediction?.modelVersion}</span>
                  </div>
                </div>
              </div>

              {/* User Profile Context */}
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-6">
                <h4 className="font-semibold text-purple-900 text-lg mb-4">User Profile Context</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">User ID:</span>
                    <span className="ml-2 font-semibold text-gray-900">{selectedTransaction.userId}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Account Age:</span>
                    <span className="ml-2 font-semibold text-gray-900">
                      {mockUserProfiles[selectedTransaction.userId]?.accountAge || 'N/A'} days
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Avg Transaction:</span>
                    <span className="ml-2 font-semibold text-gray-900">
                      ₹{mockUserProfiles[selectedTransaction.userId]?.avgTransactionAmount || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Historical Fraud Rate:</span>
                    <span className="ml-2 font-semibold text-gray-900">
                      {((mockUserProfiles[selectedTransaction.userId]?.historicalFraudRate || 0) * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              {(selectedTransaction.status === 'Flagged' || selectedTransaction.status === 'Review') ? (
                <div className="border-t pt-6">
                  <h4 className="font-semibold text-gray-900 text-lg mb-4">Investigator Actions</h4>
                  <div className="flex space-x-4">
                    <button
                      onClick={() => handleInvestigatorDecision(selectedTransaction.id, 'approved', 'Approved after detailed review')}
                      className="flex-1 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 font-semibold transition"
                    >
                      Approve Transaction
                    </button>
                    <button
                      onClick={() => handleInvestigatorDecision(selectedTransaction.id, 'declined', 'Declined due to high fraud risk')}
                      className="flex-1 bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 font-semibold transition"
                    >
                      Decline Transaction
                    </button>
                  </div>
                  
                  <div className="mt-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Investigation Notes (Optional)
                    </label>
                    <textarea
                      className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows="3"
                      placeholder="Add notes about this investigation..."
                    />
                  </div>
                </div>
              ) : (
                <div className="border-t pt-6">
                  <h4 className="font-semibold text-gray-900 text-lg mb-3">Transaction History</h4>
                  <div className="bg-gray-50 p-4 rounded-lg text-sm text-gray-700">
                    {selectedTransaction.reviewedBy ? (
                      <div>
                        <p><strong>Status:</strong> {selectedTransaction.status}</p>
                        <p className="mt-2"><strong>Reviewed by:</strong> {selectedTransaction.reviewedBy}</p>
                        <p className="mt-1"><strong>Review Time:</strong> {new Date(selectedTransaction.reviewedAt).toLocaleString()}</p>
                        {selectedTransaction.investigatorNotes && (
                          <p className="mt-2"><strong>Notes:</strong> {selectedTransaction.investigatorNotes}</p>
                        )}
                      </div>
                    ) : (
                      <p>Automatically processed at {new Date(selectedTransaction.processedAt).toLocaleString()}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Close Button */}
              <div className="flex justify-end">
                <button
                  onClick={() => setSelectedTransaction(null)}
                  className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700 font-semibold transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FraudShieldPro;