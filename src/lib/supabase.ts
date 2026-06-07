import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Transaction {
  id?: string;
  transaction_id: string;
  user_id: string;
  amount: number;
  merchant_name: string;
  merchant_category: string;
  location: string;
  card_last4: string;
  timestamp: string;
  risk_score: number;
  ml_score: number;
  rule_score: number;
  status: string;
  is_fraud: boolean;
  fraud_probability: number;
  model_version: string;
  rule_flags: any;
  processing_time: number;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  investigator_notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface MLModel {
  id: string;
  name: string;
  version: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1_score: number;
  is_active: boolean;
  trained_at: string;
  metadata: Record<string, any>;
  created_at: string;
}
