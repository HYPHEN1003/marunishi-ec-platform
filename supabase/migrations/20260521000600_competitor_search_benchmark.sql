-- benchmark_shops: ベンチマーク店舗マスタ（violalから保全・rakuten_shop_codeを正式追加）
CREATE TABLE benchmark_shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  yahoo_seller_id TEXT,
  rakuten_shop_code TEXT,  -- ドリフト解消（実装が参照しているが旧スキーマに未定義だった）
  base_url TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- 少なくとも片方のモールIDが必要
  CHECK (yahoo_seller_id IS NOT NULL OR rakuten_shop_code IS NOT NULL)
);

CREATE UNIQUE INDEX uniq_benchmark_shops_yahoo ON benchmark_shops (yahoo_seller_id) WHERE deleted_at IS NULL AND yahoo_seller_id IS NOT NULL;
CREATE UNIQUE INDEX uniq_benchmark_shops_rakuten ON benchmark_shops (rakuten_shop_code) WHERE deleted_at IS NULL AND rakuten_shop_code IS NOT NULL;
CREATE INDEX idx_benchmark_shops_active ON benchmark_shops (priority DESC, is_active) WHERE deleted_at IS NULL;

COMMENT ON TABLE benchmark_shops IS 'ベンチマーク店舗マスタ（楽天/Yahoo seller ID）';

-- competitor_prices: 競合価格履歴（violalから保全・benchmark_shop_id FK追加）
CREATE TABLE competitor_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  benchmark_shop_id UUID REFERENCES benchmark_shops(id) ON DELETE SET NULL,
  mall TEXT NOT NULL,  -- 楽天/Yahoo/Qoo10等（CHECKは外す: ベンチマーク以外も入る可能性）
  item_name TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  price NUMERIC(12, 0) NOT NULL,
  shipping_fee NUMERIC(12, 0) NOT NULL DEFAULT 0,
  effective_price NUMERIC(12, 0) NOT NULL,
  url TEXT,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_cp_product_id ON competitor_prices (product_id);
CREATE INDEX idx_cp_fetched_at ON competitor_prices (fetched_at);
CREATE INDEX idx_cp_product_fetched ON competitor_prices (product_id, fetched_at DESC);
CREATE INDEX idx_cp_benchmark ON competitor_prices (benchmark_shop_id, fetched_at DESC)
  WHERE benchmark_shop_id IS NOT NULL;

COMMENT ON TABLE competitor_prices IS '競合価格履歴（日次バッチで蓄積・MLの特徴量源）';

-- search_history: 検索履歴（violalから保全・ユーザー境界）
CREATE TABLE search_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  query_name TEXT,
  query_jan TEXT,
  result_count INTEGER NOT NULL DEFAULT 0,
  lowest_price NUMERIC(12, 0),
  lowest_mall TEXT,
  lowest_shop TEXT,
  matched_product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  suggestion_level TEXT,
  searched_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sh_user_searched ON search_history (user_id, searched_at DESC);

COMMENT ON TABLE search_history IS '価格検索履歴（ユーザー境界・分析用）';
