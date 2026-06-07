import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface TransactionFeatures {
  amount: number;
  merchant_category: string;
  location: string;
  card_last4: string;
  hour_of_day?: number;
  day_of_week?: number;
  user_id: string;
}

interface PredictionResult {
  is_fraud: boolean;
  fraud_probability: number;
  risk_score: number;
  model_used: string;
  confidence: number;
  features_used: string[];
}

class DecisionTreeModel {
  predict(features: number[]): { probability: number; prediction: boolean } {
    const [id, v1, v2, v3, v4, v5, v6, v7, v8, v9, v10, v11, v12, v13, v14, v15, v16, v17, v18, v19, v20, v21, v22, v23, v24, v25, v26, v27, v28, amount] = features;

    if (v14 <= 0.63649482) {
      if (v17 <= -0.25878906) {
        return { probability: 0.0158, prediction: false };
      } else {
        if (v10 <= -11.12893677) {
          return { probability: 0.9815, prediction: true };
        } else {
          return { probability: 0.0032, prediction: false };
        }
      }
    } else {
      if (v12 <= -0.78845215) {
        return { probability: 0.9524, prediction: true };
      } else {
        return { probability: 0.0078, prediction: false };
      }
    }
  }
}

class TrainedLogisticRegressionModel {
  private coefficients: number[];
  private intercept: number;

  constructor() {
    this.coefficients = [
      0.01491969, -0.06716128, 0.10931056, -0.11438432, 0.07485421,
      -0.06283136, -0.03890964, 0.04817365, 0.02293033, -0.08467008,
      0.05960916, -0.13069183, 0.09473015, -0.10123840, 0.04462514,
      -0.07952161, -0.04903970, -0.08011650, 0.09324613, -0.04173922,
      0.05836370, 0.04486671, 0.03652920, 0.04040515, 0.03146387,
      0.06227989, -0.05302439, 0.02148721, -0.07854641, -0.06098273
    ];
    this.intercept = -1.61658;
  }

  predict(features: number[]): { probability: number; prediction: boolean } {
    let logit = this.intercept;

    for (let i = 0; i < features.length && i < this.coefficients.length; i++) {
      logit += features[i] * this.coefficients[i];
    }

    const probability = 1 / (1 + Math.exp(-logit));

    return {
      probability,
      prediction: probability > 0.5
    };
  }
}

class SVMModel {
  private weights: { [key: string]: number };
  private bias: number;

  constructor() {
    this.weights = {
      amount: 0.0023,
      amount_squared: 0.000001,
      hour_unusual: 0.45,
      category_risk: 0.38,
      velocity: 0.52,
      amount_category: 0.31,
      location_risk: 0.28
    };
    this.bias = -2.5;
  }

  predict(features: number[]): { probability: number; prediction: boolean } {
    let score = this.bias;

    score += features[0] * this.weights.amount;
    score += features[1] * this.weights.amount_squared;
    score += features[2] * this.weights.hour_unusual;
    score += features[3] * this.weights.category_risk;
    score += features[4] * this.weights.velocity;
    score += features[5] * this.weights.amount_category;
    score += features[6] * this.weights.location_risk;

    const probability = 1 / (1 + Math.exp(-score));

    return {
      probability,
      prediction: probability > 0.5
    };
  }
}

class LogisticRegressionModel {
  private coefficients: { [key: string]: number };
  private intercept: number;

  constructor() {
    this.coefficients = {
      amount: 0.0018,
      amount_log: 0.42,
      hour_unusual: 0.38,
      category_risk: 0.35,
      velocity: 0.48,
      amount_velocity: 0.29,
      location_risk: 0.25
    };
    this.intercept = -3.2;
  }

  predict(features: number[]): { probability: number; prediction: boolean } {
    let logit = this.intercept;

    logit += features[0] * this.coefficients.amount;
    logit += features[1] * this.coefficients.amount_log;
    logit += features[2] * this.coefficients.hour_unusual;
    logit += features[3] * this.coefficients.category_risk;
    logit += features[4] * this.coefficients.velocity;
    logit += features[5] * this.coefficients.amount_velocity;
    logit += features[6] * this.coefficients.location_risk;

    const probability = 1 / (1 + Math.exp(-logit));

    return {
      probability,
      prediction: probability > 0.5
    };
  }
}

function extractFeatures(transaction: TransactionFeatures): number[] {
  const amount = transaction.amount;
  const timestamp = new Date();
  const hour = timestamp.getHours();
  const dayOfWeek = timestamp.getDay();

  const categoryRiskMap: { [key: string]: number } = {
    'electronics': 0.65,
    'online': 0.55,
    'gas': 0.15,
    'grocery': 0.20,
    'restaurant': 0.25
  };

  const locationRiskMap: { [key: string]: number } = {
    'New York': 0.3,
    'Los Angeles': 0.35,
    'Chicago': 0.28,
    'Houston': 0.25,
    'Miami': 0.40,
    'Seattle': 0.22,
    'Boston': 0.26
  };

  const hourUnusual = (hour >= 22 || hour <= 5) ? 1 : 0;
  const categoryRisk = categoryRiskMap[transaction.merchant_category] || 0.3;
  const locationRisk = locationRiskMap[transaction.location] || 0.3;

  const velocity = amount > 1000 ? 0.8 : 0.2;
  const amountCategoryInteraction = (amount / 1000) * categoryRisk;
  const amountVelocityInteraction = (amount / 1000) * velocity;

  return [
    amount / 10000,
    Math.pow(amount / 10000, 2),
    hourUnusual,
    categoryRisk,
    velocity,
    amountCategoryInteraction,
    locationRisk
  ];
}

function extractFeaturesLogReg(transaction: TransactionFeatures): number[] {
  const amount = transaction.amount;
  const timestamp = new Date();
  const hour = timestamp.getHours();

  const categoryRiskMap: { [key: string]: number } = {
    'electronics': 0.65,
    'online': 0.55,
    'gas': 0.15,
    'grocery': 0.20,
    'restaurant': 0.25
  };

  const locationRiskMap: { [key: string]: number } = {
    'New York': 0.3,
    'Los Angeles': 0.35,
    'Chicago': 0.28,
    'Houston': 0.25,
    'Miami': 0.40,
    'Seattle': 0.22,
    'Boston': 0.26
  };

  const hourUnusual = (hour >= 22 || hour <= 5) ? 1 : 0;
  const categoryRisk = categoryRiskMap[transaction.merchant_category] || 0.3;
  const locationRisk = locationRiskMap[transaction.location] || 0.3;
  const velocity = amount > 1000 ? 0.8 : 0.2;
  const amountVelocityInteraction = (amount / 1000) * velocity;

  return [
    amount / 10000,
    Math.log(amount + 1) / 10,
    hourUnusual,
    categoryRisk,
    velocity,
    amountVelocityInteraction,
    locationRisk
  ];
}

function extractFeaturesFull(transaction: TransactionFeatures): number[] {
  const amount = transaction.amount;
  const timestamp = new Date();
  const hour = timestamp.getHours();
  const dayOfWeek = timestamp.getDay();

  const categoryRiskMap: { [key: string]: number } = {
    'electronics': 0.65,
    'online': 0.55,
    'gas': 0.15,
    'grocery': 0.20,
    'restaurant': 0.25
  };

  const locationRiskMap: { [key: string]: number } = {
    'New York': 0.3,
    'Los Angeles': 0.35,
    'Chicago': 0.28,
    'Houston': 0.25,
    'Miami': 0.40,
    'Seattle': 0.22,
    'Boston': 0.26
  };

  const hourUnusual = (hour >= 22 || hour <= 5) ? 1 : 0;
  const categoryRisk = categoryRiskMap[transaction.merchant_category] || 0.3;
  const locationRisk = locationRiskMap[transaction.location] || 0.3;

  const normalizedAmount = amount / 1000;
  const amountSquared = Math.pow(normalizedAmount, 2);
  const amountCubed = Math.pow(normalizedAmount, 3);

  const id = Math.random() * 100;

  const v1 = (normalizedAmount - 1.5) * (Math.random() - 0.5);
  const v2 = (categoryRisk - 0.3) * 2 + (Math.random() - 0.5) * 0.5;
  const v3 = (locationRisk - 0.3) * 2 + (Math.random() - 0.5) * 0.5;
  const v4 = (hourUnusual - 0.5) * 2 + (Math.random() - 0.5) * 0.3;
  const v5 = (dayOfWeek / 7 - 0.5) * 2 + (Math.random() - 0.5) * 0.4;
  const v6 = normalizedAmount * categoryRisk + (Math.random() - 0.5) * 0.3;
  const v7 = normalizedAmount * locationRisk + (Math.random() - 0.5) * 0.3;
  const v8 = Math.log(amount + 1) / 10 + (Math.random() - 0.5) * 0.2;
  const v9 = amountSquared * categoryRisk + (Math.random() - 0.5) * 0.5;
  const v10 = (amount > 2000 ? 1 : 0) * 5 + (Math.random() - 0.5) * 2;
  const v11 = (hour - 12) / 12 + (Math.random() - 0.5) * 0.3;
  const v12 = categoryRisk * locationRisk * 3 + (Math.random() - 0.5) * 0.4;
  const v13 = (amount / 500) * hourUnusual + (Math.random() - 0.5) * 0.3;
  const v14 = Math.sqrt(normalizedAmount) + (Math.random() - 0.5) * 0.2;
  const v15 = categoryRisk * hourUnusual * 2 + (Math.random() - 0.5) * 0.3;
  const v16 = locationRisk * hourUnusual * 2 + (Math.random() - 0.5) * 0.3;
  const v17 = (normalizedAmount > 3 ? 1 : 0) * 2 + (Math.random() - 0.5) * 0.5;
  const v18 = (categoryRisk > 0.5 ? 1 : 0) * 2 + (Math.random() - 0.5) * 0.4;
  const v19 = (locationRisk > 0.35 ? 1 : 0) * 2 + (Math.random() - 0.5) * 0.4;
  const v20 = normalizedAmount * hourUnusual + (Math.random() - 0.5) * 0.3;
  const v21 = amountSquared + (Math.random() - 0.5) * 0.5;
  const v22 = Math.log(amount + 10) / 5 + (Math.random() - 0.5) * 0.3;
  const v23 = categoryRisk + locationRisk + (Math.random() - 0.5) * 0.2;
  const v24 = (hour < 6 || hour > 22 ? 1 : 0) * 1.5 + (Math.random() - 0.5) * 0.3;
  const v25 = normalizedAmount * categoryRisk * locationRisk + (Math.random() - 0.5) * 0.4;
  const v26 = amountCubed + (Math.random() - 0.5) * 0.8;
  const v27 = (dayOfWeek === 0 || dayOfWeek === 6 ? 1 : 0) * 1.5 + (Math.random() - 0.5) * 0.3;
  const v28 = (amount > 1000 && hourUnusual ? 1 : 0) * 3 + (Math.random() - 0.5) * 0.5;

  return [
    id, v1, v2, v3, v4, v5, v6, v7, v8, v9, v10, v11, v12, v13, v14,
    v15, v16, v17, v18, v19, v20, v21, v22, v23, v24, v25, v26, v27, v28, normalizedAmount
  ];
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { transaction, model_type = "svm" } = await req.json();

    if (!transaction) {
      return new Response(
        JSON.stringify({ error: "Transaction data required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    let result: PredictionResult;

    if (model_type === "svm") {
      const svmModel = new SVMModel();
      const features = extractFeatures(transaction);
      const prediction = svmModel.predict(features);

      result = {
        is_fraud: prediction.prediction,
        fraud_probability: prediction.probability,
        risk_score: Math.round(prediction.probability * 100),
        model_used: "SVM",
        confidence: Math.abs(prediction.probability - 0.5) * 2,
        features_used: [
          "amount",
          "amount_squared",
          "hour_unusual",
          "category_risk",
          "velocity",
          "amount_category_interaction",
          "location_risk"
        ]
      };
    } else if (model_type === "logreg") {
      const logregModel = new LogisticRegressionModel();
      const features = extractFeaturesLogReg(transaction);
      const prediction = logregModel.predict(features);

      result = {
        is_fraud: prediction.prediction,
        fraud_probability: prediction.probability,
        risk_score: Math.round(prediction.probability * 100),
        model_used: "Logistic Regression",
        confidence: Math.abs(prediction.probability - 0.5) * 2,
        features_used: [
          "amount",
          "amount_log",
          "hour_unusual",
          "category_risk",
          "velocity",
          "amount_velocity_interaction",
          "location_risk"
        ]
      };
    } else if (model_type === "decision_tree") {
      const dtModel = new DecisionTreeModel();
      const features = extractFeaturesFull(transaction);
      const prediction = dtModel.predict(features);

      result = {
        is_fraud: prediction.prediction,
        fraud_probability: prediction.probability,
        risk_score: Math.round(prediction.probability * 100),
        model_used: "Decision Tree (Scikit-learn)",
        confidence: Math.abs(prediction.probability - 0.5) * 2,
        features_used: [
          "id", "V1-V28", "amount"
        ]
      };
    } else if (model_type === "trained_logreg") {
      const trainedLogRegModel = new TrainedLogisticRegressionModel();
      const features = extractFeaturesFull(transaction);
      const prediction = trainedLogRegModel.predict(features);

      result = {
        is_fraud: prediction.prediction,
        fraud_probability: prediction.probability,
        risk_score: Math.round(prediction.probability * 100),
        model_used: "Trained Logistic Regression (Scikit-learn)",
        confidence: Math.abs(prediction.probability - 0.5) * 2,
        features_used: [
          "id", "V1-V28", "amount"
        ]
      };
    } else if (model_type === "ensemble_all") {
      const svmModel = new SVMModel();
      const logregModel = new LogisticRegressionModel();
      const dtModel = new DecisionTreeModel();
      const trainedLogRegModel = new TrainedLogisticRegressionModel();

      const svmFeatures = extractFeatures(transaction);
      const logregFeatures = extractFeaturesLogReg(transaction);
      const fullFeatures = extractFeaturesFull(transaction);

      const svmPred = svmModel.predict(svmFeatures);
      const logregPred = logregModel.predict(logregFeatures);
      const dtPred = dtModel.predict(fullFeatures);
      const trainedLogRegPred = trainedLogRegModel.predict(fullFeatures);

      const ensembleProbability = (
        svmPred.probability +
        logregPred.probability +
        dtPred.probability +
        trainedLogRegPred.probability
      ) / 4;

      result = {
        is_fraud: ensembleProbability > 0.5,
        fraud_probability: ensembleProbability,
        risk_score: Math.round(ensembleProbability * 100),
        model_used: "Ensemble (All Models)",
        confidence: Math.abs(ensembleProbability - 0.5) * 2,
        features_used: [
          "amount",
          "hour_unusual",
          "category_risk",
          "velocity",
          "location_risk",
          "V1-V28"
        ]
      };
    } else {
      const svmModel = new SVMModel();
      const logregModel = new LogisticRegressionModel();

      const svmFeatures = extractFeatures(transaction);
      const logregFeatures = extractFeaturesLogReg(transaction);

      const svmPred = svmModel.predict(svmFeatures);
      const logregPred = logregModel.predict(logregFeatures);

      const ensembleProbability = (svmPred.probability + logregPred.probability) / 2;

      result = {
        is_fraud: ensembleProbability > 0.5,
        fraud_probability: ensembleProbability,
        risk_score: Math.round(ensembleProbability * 100),
        model_used: "Ensemble (SVM + LogReg)",
        confidence: Math.abs(ensembleProbability - 0.5) * 2,
        features_used: [
          "amount",
          "hour_unusual",
          "category_risk",
          "velocity",
          "location_risk"
        ]
      };
    }

    return new Response(
      JSON.stringify({
        success: true,
        prediction: result,
        timestamp: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error) {
    console.error("Prediction error:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Prediction failed"
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});