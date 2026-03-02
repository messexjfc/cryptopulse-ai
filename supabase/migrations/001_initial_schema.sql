-- ============================================================
-- MIGRATION 001: CryptoPulse AI Trading App Schema
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLE 1: analyses (crypto/forex)
-- ============================================================
CREATE TABLE analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Image
  image_url TEXT,

  -- Classification
  trading_type TEXT NOT NULL CHECK (trading_type IN ('spot', 'forex')),
  timeframe TEXT,
  crypto_pair TEXT,

  -- Pattern Detection
  pattern_detected TEXT,
  pattern_description TEXT,

  -- Trading Direction & Strategy
  trading_direction TEXT CHECK (trading_direction IN ('BUY', 'SELL')),
  entry_action TEXT,
  strategy_type TEXT,
  market_condition TEXT,

  -- Price Levels
  entry_price NUMERIC,
  take_profit_1 NUMERIC,
  take_profit_2 NUMERIC,
  take_profit_3 NUMERIC,
  stop_loss NUMERIC,

  -- Time Estimates
  estimated_time_tp1 TEXT,
  estimated_time_tp2 TEXT,
  estimated_time_tp3 TEXT,

  -- Risk Assessment
  risk_reward_ratio TEXT,
  risk_level TEXT CHECK (risk_level IN ('low', 'medium', 'high')),
  volume_confirmation BOOLEAN DEFAULT FALSE,

  -- Structured Data (JSONB)
  technical_indicators JSONB DEFAULT '{}'::jsonb,
  key_levels JSONB DEFAULT '[]'::jsonb,

  -- Scores & Notes
  confidence_score NUMERIC CHECK (confidence_score >= 0 AND confidence_score <= 100),
  analysis_notes TEXT,
  expert_reasoning TEXT,
  potential_risks TEXT
);

CREATE INDEX idx_analyses_user_id ON analyses(user_id);
CREATE INDEX idx_analyses_created_date ON analyses(created_date DESC);
CREATE INDEX idx_analyses_trading_type ON analyses(trading_type);

ALTER TABLE analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own analyses" ON analyses FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own analyses" ON analyses FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own analyses" ON analyses FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own analyses" ON analyses FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- TABLE 2: stock_analyses
-- ============================================================
CREATE TABLE stock_analyses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Image
  image_url TEXT,

  -- Stock Identification
  stock_code TEXT,
  stock_name TEXT,
  sector TEXT,
  current_price NUMERIC,
  price_change NUMERIC,
  price_change_percent NUMERIC,
  timeframe TEXT,

  -- Structured Analysis (JSONB)
  technical_analysis JSONB DEFAULT '{}'::jsonb,
  fundamental_analysis JSONB DEFAULT '{}'::jsonb,
  news_analysis JSONB DEFAULT '[]'::jsonb,
  investment_recommendation JSONB DEFAULT '{}'::jsonb,

  -- Scores & Summary
  confidence_score NUMERIC CHECK (confidence_score >= 0 AND confidence_score <= 100),
  analysis_summary TEXT,
  key_catalysts JSONB DEFAULT '[]'::jsonb,
  risk_factors JSONB DEFAULT '[]'::jsonb
);

CREATE INDEX idx_stock_analyses_user_id ON stock_analyses(user_id);
CREATE INDEX idx_stock_analyses_created_date ON stock_analyses(created_date DESC);
CREATE INDEX idx_stock_analyses_stock_code ON stock_analyses(stock_code);

ALTER TABLE stock_analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own stock analyses" ON stock_analyses FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own stock analyses" ON stock_analyses FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own stock analyses" ON stock_analyses FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own stock analyses" ON stock_analyses FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- TABLE 3: trading_recommendations
-- ============================================================
CREATE TABLE trading_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Classification
  recommendation_type TEXT CHECK (recommendation_type IN ('stock', 'crypto', 'forex')),
  asset_symbol TEXT,
  asset_name TEXT,

  -- Recommendation
  recommendation_action TEXT CHECK (recommendation_action IN ('STRONG_BUY', 'BUY', 'HOLD', 'SELL', 'STRONG_SELL')),
  current_price NUMERIC,
  target_price NUMERIC,
  stop_loss NUMERIC,
  confidence_score NUMERIC CHECK (confidence_score >= 0 AND confidence_score <= 100),

  -- Time & Return
  time_horizon TEXT CHECK (time_horizon IN ('short_term', 'medium_term', 'long_term')),
  expected_return_percent NUMERIC,

  -- Reasoning
  news_catalyst JSONB DEFAULT '[]'::jsonb,
  technical_reason TEXT,
  fundamental_reason TEXT,

  -- DCA
  dca_recommendation JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX idx_trading_recs_user_id ON trading_recommendations(user_id);
CREATE INDEX idx_trading_recs_created_date ON trading_recommendations(created_date DESC);
CREATE INDEX idx_trading_recs_type ON trading_recommendations(recommendation_type);

ALTER TABLE trading_recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own recommendations" ON trading_recommendations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own recommendations" ON trading_recommendations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own recommendations" ON trading_recommendations FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own recommendations" ON trading_recommendations FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- TABLE 4: trade_results
-- NOTE: analysis_id is polymorphic — it can reference analyses,
-- stock_analyses, or trading_recommendations. No FK constraint
-- is applied; integrity is enforced at the application level.
-- ============================================================
CREATE TABLE trade_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Polymorphic link to source record
  analysis_id UUID,

  -- Trade Info
  asset_symbol TEXT,
  result_status TEXT NOT NULL CHECK (result_status IN ('SUCCESS', 'FAILED', 'ONGOING')),
  recommendation_action TEXT,
  entry_price NUMERIC,
  profit_loss_percent NUMERIC,
  holding_period_days INTEGER,
  notes TEXT
);

CREATE INDEX idx_trade_results_user_id ON trade_results(user_id);
CREATE INDEX idx_trade_results_created_date ON trade_results(created_date DESC);
CREATE INDEX idx_trade_results_analysis_id ON trade_results(analysis_id);
CREATE INDEX idx_trade_results_status ON trade_results(result_status);

ALTER TABLE trade_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own trade results" ON trade_results FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own trade results" ON trade_results FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own trade results" ON trade_results FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own trade results" ON trade_results FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- STORAGE: chart-images bucket (public read, authenticated write)
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('chart-images', 'chart-images', true);

-- Users upload to their own folder: {user_id}/filename
CREATE POLICY "Auth users can upload chart images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'chart-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Public read access for chart images
CREATE POLICY "Anyone can view chart images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'chart-images');

-- Users can delete their own images
CREATE POLICY "Users can delete own chart images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'chart-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
