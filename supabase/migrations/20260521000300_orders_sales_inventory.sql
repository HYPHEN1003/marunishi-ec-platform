-- orders: 受注明細（ec-sales型を単一テナント化）
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mall_type TEXT NOT NULL CHECK (mall_type IN ('rakuten', 'yahoo', 'qoo10', 'own_ec')),
  mall_order_id TEXT NOT NULL,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(12, 0) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12, 0) NOT NULL DEFAULT 0,
  commission_amount NUMERIC(12, 0) NOT NULL DEFAULT 0,
  cost_amount NUMERIC(12, 0) NOT NULL DEFAULT 0,
  ordered_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'ordered'
    CHECK (status IN ('ordered', 'paid', 'shipped', 'delivered', 'cancelled', 'returned')),
  raw_data JSONB,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (mall_type, mall_order_id)
);

CREATE INDEX idx_orders_date ON orders (ordered_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_orders_product ON orders (product_id, ordered_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_orders_mall ON orders (mall_type, ordered_at DESC) WHERE deleted_at IS NULL;

COMMENT ON TABLE orders IS '受注明細（単一テナント・CSV取込先）';

-- daily_sales_summary: 日次集計（ML学習データの主体）
CREATE TABLE daily_sales_summary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  mall_type TEXT NOT NULL CHECK (mall_type IN ('rakuten', 'yahoo', 'qoo10', 'own_ec')),
  date DATE NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  revenue NUMERIC(12, 0) NOT NULL DEFAULT 0,
  commission NUMERIC(12, 0) NOT NULL DEFAULT 0,
  cost_total NUMERIC(12, 0) NOT NULL DEFAULT 0,
  net_profit NUMERIC(12, 0) NOT NULL DEFAULT 0,
  inventory_level INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (product_id, mall_type, date)
);

CREATE INDEX idx_daily_sales_date ON daily_sales_summary (date DESC);
CREATE INDEX idx_daily_sales_product_date ON daily_sales_summary (product_id, date);
CREATE INDEX idx_daily_sales_category_mall_date ON daily_sales_summary (category_id, mall_type, date);

COMMENT ON TABLE daily_sales_summary IS '日次売上集計（ML学習データの主体）';

-- inventory: 在庫
CREATE TABLE inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  mall_type TEXT NOT NULL CHECK (mall_type IN ('rakuten', 'yahoo', 'qoo10', 'own_ec')),
  quantity INTEGER NOT NULL DEFAULT 0,
  sync_status TEXT NOT NULL DEFAULT 'synced'
    CHECK (sync_status IN ('synced', 'pending', 'error')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (product_id, mall_type)
);

CREATE INDEX idx_inventory_product ON inventory (product_id);

COMMENT ON TABLE inventory IS '在庫（モール別の現在数）';
