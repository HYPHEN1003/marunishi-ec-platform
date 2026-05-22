-- forecasts: 予測結果保存（多相 target 設計）
-- target_type に応じて target_ref(TEXT) と target_uuid(UUID) のどちらか片方を NOT NULL に
-- これにより channel="rakuten"(文字列) と category=<UUID>/product=<UUID> を同一テーブルに格納可能

CREATE TABLE forecasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type TEXT NOT NULL CHECK (target_type IN ('total', 'channel', 'category', 'product')),
  -- channel/total 用（文字列自然キー: "rakuten"/"yahoo"/"qoo10"/"own_ec"/"total"）
  target_ref TEXT,
  -- category/product 用（categories.id または products.id への参照。FKは多相のため設定せず、CHECK制約で型を担保）
  target_uuid UUID,
  mall_type TEXT CHECK (mall_type IS NULL OR mall_type IN ('rakuten', 'yahoo', 'qoo10', 'own_ec')),
  forecast_date DATE NOT NULL,
  predicted_quantity NUMERIC(10, 2) NOT NULL DEFAULT 0,
  confidence_lower_80 NUMERIC(10, 2),
  confidence_upper_80 NUMERIC(10, 2),
  confidence_lower_95 NUMERIC(10, 2),
  confidence_upper_95 NUMERIC(10, 2),
  model_version TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- target_type ごとに target_ref / target_uuid のどちらが NOT NULL になるかを担保
  CHECK (
    (target_type IN ('total', 'channel') AND target_ref IS NOT NULL AND target_uuid IS NULL)
    OR (target_type IN ('category', 'product') AND target_uuid IS NOT NULL AND target_ref IS NULL)
  )
);

CREATE INDEX idx_forecasts_type_ref ON forecasts (target_type, target_ref, forecast_date)
  WHERE target_ref IS NOT NULL;
CREATE INDEX idx_forecasts_type_uuid ON forecasts (target_type, target_uuid, forecast_date)
  WHERE target_uuid IS NOT NULL;
CREATE INDEX idx_forecasts_date ON forecasts (forecast_date DESC);

COMMENT ON TABLE forecasts IS '予測結果（多相target: channel=文字列ID, category/product=UUID）';
COMMENT ON COLUMN forecasts.target_ref IS 'channel/total用の文字列自然キー（"rakuten"等）';
COMMENT ON COLUMN forecasts.target_uuid IS 'category/product用のUUID（categories.id or products.id）';
