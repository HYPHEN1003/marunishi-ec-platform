-- products: 商品マスタ（ec-sales型分離設計を単一テナント化）
-- violalの旧 sku / category(TEXT) / モール別監視カラムを統合・正式化
-- SKU-Y/Rプレフィックス運用は廃止

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  internal_sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  brand TEXT,
  jan TEXT,
  model TEXT,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  attributes JSONB NOT NULL DEFAULT '{}',
  my_price NUMERIC(12, 0) NOT NULL DEFAULT 0,
  cost_price NUMERIC(12, 0) NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  is_monitored BOOLEAN NOT NULL DEFAULT true,
  sales_rank INTEGER,
  -- モール別の最終監視状態（旧 violal のドリフトを正式化）
  last_suggestion_level_yahoo TEXT,
  last_suggestion_level_rakuten TEXT,
  last_checked_at_yahoo TIMESTAMPTZ,
  last_checked_at_rakuten TIMESTAMPTZ,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_internal_sku ON products (internal_sku) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_jan ON products (jan) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_category ON products (category_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_brand ON products (brand) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_is_monitored ON products (is_monitored) WHERE deleted_at IS NULL AND is_active = true;

COMMENT ON TABLE products IS '商品マスタ（単一テナント・ec-sales型分離設計）';
COMMENT ON COLUMN products.internal_sku IS '社内SKU（violalの旧skuを移行・正準キー）';
COMMENT ON COLUMN products.my_price IS '自社販売価格（旧 base_price と同義）';

-- product_mall_mappings: 商品×モールの出品情報
CREATE TABLE product_mall_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  mall_type TEXT NOT NULL CHECK (mall_type IN ('rakuten', 'yahoo', 'qoo10', 'own_ec')),
  mall_product_id TEXT NOT NULL,
  mall_sku TEXT,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (mall_type, mall_product_id)
);

CREATE INDEX idx_pmm_product ON product_mall_mappings (product_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_pmm_mall ON product_mall_mappings (mall_type, mall_product_id) WHERE deleted_at IS NULL;

COMMENT ON TABLE product_mall_mappings IS '商品×モールの出品ID対応（単一テナント）';
