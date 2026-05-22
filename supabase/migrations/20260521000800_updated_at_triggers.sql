-- 共通: updated_at 自動更新関数（既存があれば置換）
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- updated_at カラムを持つ全テーブルにトリガー
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_pmm_updated_at
  BEFORE UPDATE ON product_mall_mappings FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_daily_sales_updated_at
  BEFORE UPDATE ON daily_sales_summary FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_inventory_updated_at
  BEFORE UPDATE ON inventory FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_sale_events_updated_at
  BEFORE UPDATE ON sale_events FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_benchmark_shops_updated_at
  BEFORE UPDATE ON benchmark_shops FOR EACH ROW EXECUTE FUNCTION update_updated_at();
