import React from 'react';
import { BarChart3 } from 'lucide-react';

const Analysis = () => {
  return (
    <div className="bg-white rounded-xl shadow-lg p-8">
      <div className="flex items-center space-x-3 mb-6">
        <BarChart3 className="w-8 h-8 text-teal-600" />
        <h2 className="text-2xl font-bold text-gray-900">Fraud Analysis Dashboard</h2>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <p className="text-blue-900">
          Advanced fraud analysis features are available here. This section provides detailed
          insights into transaction patterns, fraud detection trends, and risk assessment metrics.
        </p>
      </div>
    </div>
  );
};

export default Analysis;
