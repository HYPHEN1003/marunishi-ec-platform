-- 全テーブルに RLS を有効化（DBルール準拠：例外なし）
ALTER TABLE categories               ENABLE ROW LEVEL SECURITY;
ALTER TABLE products                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_mall_mappings    ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_sales_summary      ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory                ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_events              ENABLE ROW LEVEL SECURITY;
ALTER TABLE forecasts                ENABLE ROW LEVEL SECURITY;
ALTER TABLE benchmark_shops          ENABLE ROW LEVEL SECURITY;
ALTER TABLE competitor_prices        ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_history           ENABLE ROW LEVEL SECURITY;

-- categories: authenticated は read/modify、service_role は全権
CREATE POLICY categories_auth_select ON categories
  FOR SELECT TO authenticated USING (true);
CREATE POLICY categories_auth_modify ON categories
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY categories_service ON categories
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- products
CREATE POLICY products_auth_select ON products
  FOR SELECT TO authenticated USING (true);
CREATE POLICY products_auth_modify ON products
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY products_service ON products
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- product_mall_mappings
CREATE POLICY pmm_auth_select ON product_mall_mappings
  FOR SELECT TO authenticated USING (true);
CREATE POLICY pmm_auth_modify ON product_mall_mappings
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY pmm_service ON product_mall_mappings
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- orders
CREATE POLICY orders_auth_select ON orders
  FOR SELECT TO authenticated USING (true);
CREATE POLICY orders_auth_modify ON orders
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY orders_service ON orders
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- daily_sales_summary
CREATE POLICY daily_sales_auth_select ON daily_sales_summary
  FOR SELECT TO authenticated USING (true);
CREATE POLICY daily_sales_auth_modify ON daily_sales_summary
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY daily_sales_service ON daily_sales_summary
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- inventory
CREATE POLICY inventory_auth_select ON inventory
  FOR SELECT TO authenticated USING (true);
CREATE POLICY inventory_auth_modify ON inventory
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY inventory_service ON inventory
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- sale_events: 共通マスタ（authenticatedは read のみ、書き込みは service_role）
CREATE POLICY sale_events_auth_select ON sale_events
  FOR SELECT TO authenticated USING (true);
CREATE POLICY sale_events_service ON sale_events
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- forecasts
CREATE POLICY forecasts_auth_select ON forecasts
  FOR SELECT TO authenticated USING (true);
CREATE POLICY forecasts_auth_modify ON forecasts
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY forecasts_service ON forecasts
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- benchmark_shops: 認証済みは read、書込は service_role
CREATE POLICY benchmark_shops_auth_select ON benchmark_shops
  FOR SELECT TO authenticated USING (true);
CREATE POLICY benchmark_shops_service ON benchmark_shops
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- competitor_prices: authenticated read、書込は service_role（バッチ専用）
CREATE POLICY competitor_prices_auth_select ON competitor_prices
  FOR SELECT TO authenticated USING (true);
CREATE POLICY competitor_prices_service ON competitor_prices
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- search_history: ユーザー境界（自分の履歴のみread/insert可）
-- CLAUDE.md ルール: auth.uid() は (SELECT auth.uid()) 形式
CREATE POLICY search_history_self_select ON search_history
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY search_history_self_insert ON search_history
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY search_history_service ON search_history
  FOR ALL TO service_role USING (true) WITH CHECK (true);
