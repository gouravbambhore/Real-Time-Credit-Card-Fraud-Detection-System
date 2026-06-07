import React, { useState, useEffect } from 'react';
import {
  Shield, Activity, BarChart3, Database, Play, Pause,
  TrendingUp, AlertTriangle, CheckCircle, DollarSign,
  Download, Calendar, Brain, FileText
} from 'lucide-react';
import {
  PieChart, Pie, Cell, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import { supabase, Transaction, MLModel } from './lib/supabase';

const COLORS = {
  primary: '#0d9488',
  danger: '#ef4444',
  warning: '#f59e0b',
  success: '#10b981',
  info: '#3b82f6'
};

const merchants = ['Amazon', 'Walmart', 'Target', 'Best Buy', 'Apple Store', 'Netflix', 'Starbucks', 'Shell'];
const locations = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Miami', 'Seattle', 'Boston'];
const categories = ['online', 'grocery', 'gas', 'restaurant', 'electronics'];

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [models, setModels] = useState<MLModel[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [testResult, setTestResult] = useState<any>(null);
  const [testing, setTesting] = useState(false);
  const [predictionModel, setPredictionModel] = useState('ensemble');

  useEffect(() => {
    loadTransactions();
    loadModels();
    const interval = setInterval(() => {
      loadTransactions();
      if (activeTab === 'analysis') {
        loadAnalysisData();
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [activeTab]);

  useEffect(() => {
    let interval: any;
    if (isGenerating) {
      interval = setInterval(() => {
        generateTransaction();
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  const loadTransactions = async () => {
    const { data } = await supabase
      .from('transactions')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(50);

    if (data) {
      setTransactions(data);
    }
    setLoading(false);
  };

  const loadModels = async () => {
    const { data } = await supabase
      .from('ml_models')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) {
      setModels(data);
      if (data.length > 0 && !selectedModel) {
        setSelectedModel(data[0].name);
      }
    }
  };

  const loadAnalysisData = async () => {
    const { data } = await supabase
      .from('transactions')
      .select('*');

    if (!data) return;

    const total = data.length;
    const fraudulent = data.filter(t => t.is_fraud).length;
    const suspicious = data.filter(t => t.status === 'flagged').length;
    const approved = data.filter(t => t.status === 'approved').length;

    const totalAmount = data.reduce((sum, t) => sum + Number(t.amount), 0);
    const fraudAmount = data.filter(t => t.is_fraud).reduce((sum, t) => sum + Number(t.amount), 0);

    const merchantStats: any = {};
    data.forEach(t => {
      if (!merchantStats[t.merchant_name]) {
        merchantStats[t.merchant_name] = { total: 0, fraud: 0 };
      }
      merchantStats[t.merchant_name].total++;
      if (t.is_fraud) merchantStats[t.merchant_name].fraud++;
    });

    const merchantArray = Object.entries(merchantStats)
      .map(([name, stats]: [string, any]) => ({
        name,
        fraud: stats.fraud,
        total: stats.total,
        fraud_rate: ((stats.fraud / stats.total) * 100).toFixed(1)
      }))
      .sort((a, b) => b.fraud - a.fraud)
      .slice(0, 5);

    const riskDist = [
      { name: 'Low', value: data.filter(t => t.risk_score < 30).length },
      { name: 'Medium', value: data.filter(t => t.risk_score >= 30 && t.risk_score < 60).length },
      { name: 'High', value: data.filter(t => t.risk_score >= 60 && t.risk_score < 80).length },
      { name: 'Critical', value: data.filter(t => t.risk_score >= 80).length }
    ];

    setAnalysisData({
      summary: {
        total_transactions: total,
        fraudulent_count: fraudulent,
        suspicious_count: suspicious,
        approved_count: approved,
        fraud_rate: total > 0 ? ((fraudulent / total) * 100).toFixed(2) : '0',
        total_amount: totalAmount.toFixed(2),
        fraud_amount: fraudAmount.toFixed(2)
      },
      merchants: merchantArray,
      risk_distribution: riskDist,
      status_data: [
        { name: 'Approved', value: approved, color: COLORS.success },
        { name: 'Fraudulent', value: fraudulent, color: COLORS.danger },
        { name: 'Suspicious', value: suspicious, color: COLORS.warning }
      ]
    });
  };

  const generateTransaction = async () => {
    const amount = Math.round(Math.random() * 5000 + 100);
    const merchantName = merchants[Math.floor(Math.random() * merchants.length)];
    const merchantCategory = categories[Math.floor(Math.random() * categories.length)];
    const location = locations[Math.floor(Math.random() * locations.length)];
    const userId = 'user_' + Math.floor(Math.random() * 100);
    const cardLast4 = String(Math.floor(Math.random() * 9000 + 1000));

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/predict-fraud`;

      const mlResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transaction: {
            amount,
            merchant_category: merchantCategory,
            location,
            card_last4: cardLast4,
            user_id: userId
          },
          model_type: predictionModel
        })
      });

      const mlResult = await mlResponse.json();
      const prediction = mlResult.prediction;

      const ruleScore = Math.round(Math.random() * 100);
      const mlScore = Math.round(prediction.fraud_probability * 100);
      const combinedScore = Math.round((ruleScore + mlScore) / 2);

      const transaction: Transaction = {
        transaction_id: 'TXN' + Date.now() + Math.random().toString(36).substring(2, 9),
        user_id: userId,
        amount,
        merchant_name: merchantName,
        merchant_category: merchantCategory,
        location,
        card_last4: cardLast4,
        timestamp: new Date().toISOString(),
        risk_score: combinedScore,
        ml_score: mlScore,
        rule_score: ruleScore,
        status: prediction.is_fraud ? 'flagged' : 'approved',
        is_fraud: prediction.is_fraud,
        fraud_probability: prediction.fraud_probability,
        model_version: prediction.model_used,
        rule_flags: prediction.is_fraud ? ['ml_detected'] : [],
        processing_time: Math.round(Math.random() * 50 + 10)
      };

      await supabase.from('transactions').insert(transaction);
      loadTransactions();
    } catch (error) {
      console.error('Error generating transaction:', error);

      const fallbackScore = Math.round(Math.random() * 100);
      const transaction: Transaction = {
        transaction_id: 'TXN' + Date.now() + Math.random().toString(36).substring(2, 9),
        user_id: userId,
        amount,
        merchant_name: merchantName,
        merchant_category: merchantCategory,
        location,
        card_last4: cardLast4,
        timestamp: new Date().toISOString(),
        risk_score: fallbackScore,
        ml_score: 0,
        rule_score: fallbackScore,
        status: fallbackScore > 70 ? 'flagged' : 'approved',
        is_fraud: fallbackScore > 70,
        fraud_probability: fallbackScore / 100,
        model_version: 'fallback',
        rule_flags: [],
        processing_time: 0
      };

      await supabase.from('transactions').insert(transaction);
      loadTransactions();
    }
  };

  const testModel = async () => {
    if (!selectedModel) return;
    setTesting(true);

    const { data } = await supabase
      .from('transactions')
      .select('*')
      .limit(100);

    if (!data) {
      setTesting(false);
      return;
    }

    let tp = 0, fp = 0, tn = 0, fn = 0;

    data.forEach(t => {
      const predicted = t.risk_score >= 60;
      const actual = t.is_fraud;

      if (predicted && actual) tp++;
      else if (predicted && !actual) fp++;
      else if (!predicted && !actual) tn++;
      else fn++;
    });

    const total = tp + fp + tn + fn;
    const accuracy = ((tp + tn) / total * 100).toFixed(2);
    const precision = ((tp / (tp + fp)) * 100).toFixed(2);
    const recall = ((tp / (tp + fn)) * 100).toFixed(2);
    const f1 = (2 * parseFloat(precision) * parseFloat(recall) / (parseFloat(precision) + parseFloat(recall))).toFixed(2);

    setTestResult({
      confusion_matrix: { true_positive: tp, false_positive: fp, true_negative: tn, false_negative: fn },
      metrics: { accuracy, precision, recall, f1_score: f1 },
      tested_count: total
    });
    setTesting(false);
  };

  const exportCSV = async () => {
    const csv = [
      Object.keys(transactions[0] || {}).join(','),
      ...transactions.map(t => Object.values(t).map(v => typeof v === 'string' && v.includes(',') ? `"${v}"` : v).join(','))
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'fraud_transactions.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const dashboardSummary = {
    total: transactions.length,
    fraudulent: transactions.filter(t => t.is_fraud).length,
    suspicious: transactions.filter(t => t.status === 'flagged').length,
    approved: transactions.filter(t => t.status === 'approved').length
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Shield className="w-10 h-10 text-teal-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">FRAUD SHIELD PRO</h1>
                <p className="text-sm text-gray-500">Real-time Fraud Detection System</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Activity className="w-5 h-5 text-green-500 animate-pulse" />
              <span className="text-sm font-medium text-gray-600">Live</span>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-6">
        <div className="bg-white rounded-xl shadow-sm mb-6">
          <div className="flex border-b">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`px-6 py-4 font-semibold transition ${
                activeTab === 'dashboard'
                  ? 'text-teal-600 border-b-2 border-teal-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <TrendingUp className="w-5 h-5 inline mr-2" />
              Dashboard
            </button>
            <button
              onClick={() => { setActiveTab('analysis'); loadAnalysisData(); }}
              className={`px-6 py-4 font-semibold transition ${
                activeTab === 'analysis'
                  ? 'text-teal-600 border-b-2 border-teal-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <BarChart3 className="w-5 h-5 inline mr-2" />
              Analysis
            </button>
            <button
              onClick={() => setActiveTab('transactions')}
              className={`px-6 py-4 font-semibold transition ${
                activeTab === 'transactions'
                  ? 'text-teal-600 border-b-2 border-teal-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Database className="w-5 h-5 inline mr-2" />
              Transactions
            </button>
            <button
              onClick={() => setActiveTab('models')}
              className={`px-6 py-4 font-semibold transition ${
                activeTab === 'models'
                  ? 'text-teal-600 border-b-2 border-teal-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Brain className="w-5 h-5 inline mr-2" />
              ML Models
            </button>
          </div>
        </div>

        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white rounded-2xl p-6 shadow-lg border-l-4 border-blue-500">
                <FileText className="w-8 h-8 text-blue-600 mb-2" />
                <p className="text-sm text-gray-600 font-medium">Total Transactions</p>
                <p className="text-3xl font-bold text-gray-900">{dashboardSummary.total}</p>
              </div>
              <div className="bg-white rounded-2xl p-6 shadow-lg border-l-4 border-red-500">
                <AlertTriangle className="w-8 h-8 text-red-600 mb-2" />
                <p className="text-sm text-gray-600 font-medium">Fraudulent</p>
                <p className="text-3xl font-bold text-red-900">{dashboardSummary.fraudulent}</p>
              </div>
              <div className="bg-white rounded-2xl p-6 shadow-lg border-l-4 border-yellow-500">
                <AlertTriangle className="w-8 h-8 text-yellow-600 mb-2" />
                <p className="text-sm text-gray-600 font-medium">Suspicious</p>
                <p className="text-3xl font-bold text-yellow-900">{dashboardSummary.suspicious}</p>
              </div>
              <div className="bg-white rounded-2xl p-6 shadow-lg border-l-4 border-green-500">
                <CheckCircle className="w-8 h-8 text-green-600 mb-2" />
                <p className="text-sm text-gray-600 font-medium">Approved</p>
                <p className="text-3xl font-bold text-green-900">{dashboardSummary.approved}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Recent Transactions</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">ID</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Merchant</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Risk Score</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {transactions.slice(0, 10).map((t) => (
                      <tr key={t.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">{t.transaction_id.substring(0, 12)}...</td>
                        <td className="px-4 py-3 text-sm font-semibold text-gray-900">${t.amount}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{t.merchant_name}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${
                            t.risk_score >= 70 ? 'bg-red-100 text-red-700' :
                            t.risk_score >= 50 ? 'bg-yellow-100 text-yellow-700' :
                            'bg-green-100 text-green-700'
                          }`}>
                            {t.risk_score}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            t.is_fraud ? 'bg-red-100 text-red-700' :
                            t.status === 'flagged' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-green-100 text-green-700'
                          }`}>
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analysis' && analysisData && (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-900">Credit Card Transaction Analysis</h2>
              <button
                onClick={exportCSV}
                className="flex items-center space-x-2 px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 font-semibold"
              >
                <Download className="w-5 h-5" />
                <span>Export CSV</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 border border-blue-200">
                <p className="text-sm text-blue-600 font-medium mb-1">Total Accounts</p>
                <p className="text-3xl font-bold text-blue-900">{analysisData.summary.total_transactions}</p>
                <p className="text-xs text-blue-600 mt-2">{analysisData.summary.fraud_rate}% fraud rate</p>
              </div>
              <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-2xl p-6 border border-red-200">
                <p className="text-sm text-red-600 font-medium mb-1">Fraudulent</p>
                <p className="text-3xl font-bold text-red-900">{analysisData.summary.fraudulent_count}</p>
                <p className="text-xs text-red-600 mt-2">${analysisData.summary.fraud_amount} lost</p>
              </div>
              <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-2xl p-6 border border-yellow-200">
                <p className="text-sm text-yellow-600 font-medium mb-1">Suspicious</p>
                <p className="text-3xl font-bold text-yellow-900">{analysisData.summary.suspicious_count}</p>
              </div>
              <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-2xl p-6 border border-teal-200">
                <p className="text-sm text-teal-600 font-medium mb-1">Total Amount</p>
                <p className="text-3xl font-bold text-teal-900">${parseFloat(analysisData.summary.total_amount).toLocaleString()}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Fraud Probability Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={analysisData.risk_distribution}>
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Area type="monotone" dataKey="value" stroke={COLORS.danger} fill={COLORS.danger} fillOpacity={0.3} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Transactions by Status</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={analysisData.status_data}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      dataKey="value"
                    >
                      {analysisData.status_data.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Top Merchants by Fraud</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={analysisData.merchants}>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="fraud" fill={COLORS.danger} />
                  <Bar dataKey="total" fill={COLORS.info} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">All Transactions</h2>
              <div className="flex items-center space-x-4">
                <select
                  value={predictionModel}
                  onChange={(e) => setPredictionModel(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-teal-500"
                >
                  <option value="svm">SVM</option>
                  <option value="logreg">Logistic Regression</option>
                  <option value="decision_tree">Decision Tree (Scikit-learn)</option>
                  <option value="trained_logreg">Trained LogReg (Scikit-learn)</option>
                  <option value="ensemble">Ensemble (SVM + LogReg)</option>
                  <option value="ensemble_all">Ensemble (All Models)</option>
                </select>
                <button
                  onClick={() => setIsGenerating(!isGenerating)}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-semibold transition ${
                    isGenerating
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-green-600 hover:bg-green-700 text-white'
                  }`}
                >
                  {isGenerating ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                  <span>{isGenerating ? 'Stop' : 'Start'} Transactions</span>
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Transaction ID</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">User</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Merchant</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Location</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Risk</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {transactions.map((t) => (
                      <tr key={t.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-mono text-gray-900">{t.transaction_id.substring(0, 15)}...</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{t.user_id}</td>
                        <td className="px-4 py-3 text-sm font-semibold text-gray-900">${t.amount}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{t.merchant_name}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{t.location}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${
                            t.risk_score >= 70 ? 'bg-red-100 text-red-700' :
                            t.risk_score >= 50 ? 'bg-yellow-100 text-yellow-700' :
                            'bg-green-100 text-green-700'
                          }`}>
                            {t.risk_score}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                            t.is_fraud ? 'bg-red-100 text-red-700' :
                            t.status === 'flagged' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-green-100 text-green-700'
                          }`}>
                            {t.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-500">
                          {new Date(t.timestamp).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'models' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-center space-x-3 mb-6">
                <Brain className="w-8 h-8 text-purple-600" />
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Test Fraud Detection Models</h3>
                  <p className="text-sm text-gray-500">Compare model performance on historical data</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">Available Models</label>
                  <div className="space-y-3">
                    {models.map((model) => (
                      <div
                        key={model.id}
                        onClick={() => setSelectedModel(model.name)}
                        className={`p-4 rounded-xl border-2 cursor-pointer transition ${
                          selectedModel === model.name
                            ? 'border-purple-500 bg-purple-50'
                            : 'border-gray-200 hover:border-purple-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <p className="font-semibold text-gray-900">{model.name}</p>
                          {model.is_active && (
                            <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                          <div>
                            <p className="text-xs text-gray-500">Accuracy</p>
                            <p className="text-sm font-bold">{model.accuracy}%</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Precision</p>
                            <p className="text-sm font-bold">{model.precision}%</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Recall</p>
                            <p className="text-sm font-bold">{model.recall}%</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">F1</p>
                            <p className="text-sm font-bold">{model.f1_score}%</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <button
                    onClick={testModel}
                    disabled={!selectedModel || testing}
                    className="w-full flex items-center justify-center space-x-2 px-6 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl hover:from-purple-700 hover:to-indigo-700 font-bold transition disabled:opacity-50"
                  >
                    {testing ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        <span>Testing...</span>
                      </>
                    ) : (
                      <>
                        <Brain className="w-5 h-5" />
                        <span>Run Model Test</span>
                      </>
                    )}
                  </button>

                  {testResult && (
                    <div className="mt-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6">
                      <h5 className="font-semibold text-gray-900 mb-4">Test Results</h5>
                      <div className="space-y-3">
                        <div className="bg-white rounded-lg p-3">
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Accuracy</span>
                            <span className="text-lg font-bold text-blue-600">{testResult.metrics.accuracy}%</span>
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-3">
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Precision</span>
                            <span className="text-lg font-bold text-purple-600">{testResult.metrics.precision}%</span>
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-3">
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Recall</span>
                            <span className="text-lg font-bold text-green-600">{testResult.metrics.recall}%</span>
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-3">
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">F1 Score</span>
                            <span className="text-lg font-bold text-orange-600">{testResult.metrics.f1_score}%</span>
                          </div>
                        </div>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        <div className="bg-green-100 rounded-lg p-3 text-center">
                          <p className="text-xs text-green-700 mb-1">True Positive</p>
                          <p className="text-xl font-bold text-green-900">{testResult.confusion_matrix.true_positive}</p>
                        </div>
                        <div className="bg-red-100 rounded-lg p-3 text-center">
                          <p className="text-xs text-red-700 mb-1">False Positive</p>
                          <p className="text-xl font-bold text-red-900">{testResult.confusion_matrix.false_positive}</p>
                        </div>
                        <div className="bg-green-100 rounded-lg p-3 text-center">
                          <p className="text-xs text-green-700 mb-1">True Negative</p>
                          <p className="text-xl font-bold text-green-900">{testResult.confusion_matrix.true_negative}</p>
                        </div>
                        <div className="bg-red-100 rounded-lg p-3 text-center">
                          <p className="text-xs text-red-700 mb-1">False Negative</p>
                          <p className="text-xl font-bold text-red-900">{testResult.confusion_matrix.false_negative}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
