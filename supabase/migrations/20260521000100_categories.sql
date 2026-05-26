-- categories: 自己参照ツリーの商品カテゴリマスタ（単一テナント）
-- 同一親内で同名禁止、level整合性を強制

CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  level INTEGER NOT NULL DEFAULT 0 CHECK (level >= 0),
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 同一親内の同名禁止（parent_id IS NULL の場合は全ルートで同名禁止）
-- NULLを区別するための式インデックス
CREATE UNIQUE INDEX uniq_categories_parent_name
  ON categories (COALESCE(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), name)
  WHERE deleted_at IS NULL;

-- 検索インデックス
CREATE INDEX idx_categories_parent ON categories (parent_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_categories_name ON categories (name) WHERE deleted_at IS NULL;

-- level 整合性: parent_id が設定されたら level = parent.level + 1 を強制
CREATE OR REPLACE FUNCTION enforce_category_level()
RETURNS TRIGGER AS $$
DECLARE
  parent_level INTEGER;
BEGIN
  IF NEW.parent_id IS NULL THEN
    NEW.level := 0;
  ELSE
    SELECT level INTO parent_level FROM categories WHERE id = NEW.parent_id;
    IF parent_level IS NULL THEN
      RAISE EXCEPTION 'parent category not found: %', NEW.parent_id;
    END IF;
    NEW.level := parent_level + 1;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_categories_level
  BEFORE INSERT OR UPDATE OF parent_id ON categories
  FOR EACH ROW EXECUTE FUNCTION enforce_category_level();

COMMENT ON TABLE categories IS '商品カテゴリ（自己参照ツリー・単一テナント）';
COMMENT ON COLUMN categories.level IS 'ルートは0、子は親+1（トリガーで強制）';
