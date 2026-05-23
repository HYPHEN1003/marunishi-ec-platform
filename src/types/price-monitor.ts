import type { Database } from "./database.types";

// products テーブルの型（database.types.ts から derive）
export type Product = Database["public"]["Tables"]["products"]["Row"];
export type ProductInsert = Database["public"]["Tables"]["products"]["Insert"];
export type ProductUpdate = Database["public"]["Tables"]["products"]["Update"];

// カテゴリ名を表示する場合の補助型（categories JOIN 用）
export type ProductWithCategory = Product & {
  category_name: string | null;
};

export interface SearchQuery {
  name?: string;
  jan?: string;
  model?: string;
  brand?: string;
}

export interface CompetitorItem {
  mall: string;
  item_name: string;
  shop_name: string;
  price: number;
  shipping_fee: number | null;   // 0=送料無料, 正値=既知の送料, null=不明/条件付
  shipping_name: string | null;  // Yahoo/楽天の公式ラベル（"送料無料"/"条件付"/"送料別" 等）
  effective_price: number;
  url: string;
  seller_id?: string;            // Yahoo: "galleria-onlineshop" 等のセラーID（benchmark判定用）
  jan_code?: string;             // Yahoo APIから取れた JAN（自動収集用）
}

export interface SearchResult {
  items: CompetitorItem[];
  errors: MallError[];
}

export interface MallError {
  mall: string;
  message: string;
}

// 信号機モチーフの3段階: 対応推奨（赤）/ 経過観察（黄）/ 良好（緑）
export type SuggestionLevel =
  | "urgent"   // ratio >= 10% - 対応推奨（赤）
  | "watch"    // 0 < ratio < 10% - 経過観察（黄）
  | "good"     // ratio <= 0% - 良好（緑）
  | "no_data"; // 競合データなし

export interface SuggestionAction {
  type: "coupon" | "price_change" | "point" | "hold";
  label: string;
  detail: string;
  warning?: string;
}

export interface Suggestion {
  myProduct: Product;
  minViablePrice: number;
  competitorCount: number;
  lowestCompetitor: CompetitorItem | null;
  level: SuggestionLevel;
  title: string;
  summary: string;
  diffAmount: number | null;
  diffRatio: number | null;
  actions: SuggestionAction[];
}

export interface BenchmarkShop {
  id: string;
  name: string;
  yahoo_seller_id: string;
  rakuten_shop_code: string | null;
  base_url: string;
  priority: number;
}

export interface BenchmarkResult {
  shop: BenchmarkShop;
  mall: "Yahoo" | "楽天";        // どちらのモールから取得したか
  found: boolean;
  item_name?: string;
  price?: number;
  shipping_fee?: number | null;
  shipping_name?: string | null;
  effective_price?: number;
  url?: string;
  jan_code?: string;
  diff_amount?: number;
  diff_ratio?: number;
}

// 自社（violal）の各モール出品から取得した実価格
export interface SelfMallPrice {
  mall: "Yahoo" | "楽天";
  found: boolean;
  item_name?: string;
  price?: number;
  shipping_fee?: number | null;
  shipping_name?: string | null;
  effective_price?: number;
  url?: string;
}

export interface SearchHistoryEntry {
  id: string;
  query_name: string | null;
  query_jan: string | null;
  result_count: number;
  lowest_price: number | null;
  lowest_mall: string | null;
  lowest_shop: string | null;
  matched_product_id: string | null;
  suggestion_level: string | null;
  searched_at: string;
}
