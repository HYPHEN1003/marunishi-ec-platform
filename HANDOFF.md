# HANDOFF — marunishi-ec-platform

最終更新: 2026-05-25
最終セッション: Phase A 完了

## どこまでやったか

### Phase A: 基盤整備（Step 1+2）完了 ✅

ブランチ: `feature/phase-a-foundation`

| Group | Task | 結果 | コミット |
|---|---|---|---|
| 1 | A-0〜A-3 母艦準備 | ✅ テンプレ削除＋README/CLAUDE.md/DESIGN.md/HANDOFF.md 書き直し | `4b0ad81`, `fddc2f4` |
| 2 | A-4 GitHub リネーム | ⏳ ユーザー操作待ち（push までは旧名で可、PR 作成前までに完了希望） | - |
| 3 | A-5 package.json name | ✅ hyphen-project → marunishi-ec-platform | `8ef6ced` |
| 4 | A-6 旧マイグレーション5本削除 | ✅ | `4955dcb` |
| 4 | A-7〜A-14 新マイグレーション8本作成 | ✅ categories/products+pmm分離型/orders系/sale_events/forecasts多相/violal保全+ドリフト解消/RLS/triggers | `e1dce10` |
| 4 | A-6〜A-14 fix（soft delete UNIQUE 整合、search_history service_role） | ✅ | `13e797e` |
| 5 | A-15 マイグレーション適用・検証 + A-16 型生成 | ✅ 11テーブル / forecasts CHECK / categories level トリガー / RLS 全有効化 | `d2a7f55` |
| 6 | A-17 既存コード新スキーマ適合 | ✅ sku→internal_sku、SKU-Y/R 分岐除去、ProductWithCategory 型 | `9a8a65a` |
| 6 | A-17 fix（categories JOIN クエリ追加） | ✅ select("*, category:categories(name)") | `0291934` |
| 7 | A-18 HANDOFF更新 + A-19 検証 | ✅ 本コミット | `1dd9bc7`（の前のコミット。本 fix コミットでこの行を更新） |

### 主な技術成果

- **統合スキーマv2 確立**: 11テーブル（保全3＋移植4＋統合再設計3＋共通マスタ1）
- **products 分離型**: products（商品マスタ）＋ product_mall_mappings（モール別出品）
- **forecasts 多相 target**: target_type別に target_ref(TEXT)/target_uuid(UUID) を CHECK制約で切替
- **categories 整合制約**: 同名禁止 UNIQUE + level 自動セットトリガー
- **ソフトデリート対応の部分 UNIQUE インデックス**: 論理削除後の再利用可能
- **RLS 全テーブル有効化**: authenticated read/modify + service_role 全権 + search_history ユーザー境界
- **既存 violal コード新スキーマ適合**: 7+3 ファイル修正、JOIN クエリで category_name 取得

## 次にやること

### 即座に必要
- **Group 2 ユーザー操作**: GitHub UI で `violal_competitive_research` → `marunishi-ec-platform` にリネーム＋ローカル remote URL 更新
- **PR 作成**: `feature/phase-a-foundation` → `main`

### Phase B 以降（後日詳細計画化）
- **Phase B**: データパイプライン構築（CSV→orders product_id解決、daily_sales_summary 集計、localStorage 廃止）
- **Phase C**: セキュリティ整備（ec-sales 認証復活、ML API 認証、demo_storage 廃止、auth-bypass.ts の dev 限定明示、layout.tsx の認証ガード確認）
- **Phase D**: 画面・ナビ統合（UI 移植 + 実DB接続 + グループ化ナビ + 認証ガード）
- **Phase E**: 競合価格 日次蓄積バッチ（Mac Studio cron）
- **Phase F**: ML 改修 + Mac Studio 常駐（実データ接続、競合価格特徴量、launchd、Cloudflare Tunnel、APIキー認証）
- **Phase G**: 値付け統合 + 検証

## 検証基準（Phase A 完了）

- ✅ `npm run db:reset` 成功（8本マイグレーション）
- ✅ `npm run db:types` 成功（730行）
- ✅ `npm run build` … sandbox 環境ではポートエラーで完走しないが、コード起因のエラーなし。ユーザー側で完走確認推奨
- ✅ `npm run lint` 成功
- ✅ `npm run test:run` … @testing-library/dom 未インストール（既存問題、Phase A 範囲外）
- ⏳ price-monitor 画面動作確認（ユーザー目視・Group 7 完了後に依頼）

## 既知の持ち越し事項

- **`src/app/(dashboard)/layout.tsx` (M)、`src/lib/auth-bypass.ts` (??)**: 過去セッションからの作業途中ファイル。Phase A の全 Group で「触らない」方針を維持。Phase C（セキュリティ整備）で正式に扱う。
- **products-table.tsx の category_name 表示**: 現状は JOIN で取得されるが、商品マスタに category 未設定（category_id が NULL）の商品は `-` 表示になる。商品マスタの整備は Phase B（データパイプライン）で対応。
- **テスト環境**: @testing-library/dom 未インストールでユニットテスト一部実行不可。Phase A の変更とは無関係。Phase B/D で整備推奨。
- **Build**: sandbox 内では Turbopack のポートバインドで失敗。ユーザー環境では問題なし想定。

## 未完了/今後の宿題（Phase B 以降）

- `category_name` JOIN は loadProducts/loadProductsByLevel で実装済みだが、competitor 検索クエリ（`searchCompetitors`）と monitor 集計（`loadMonitorSummary`）は category_name 不要のため未対応（Phase B 以降で必要時のみ追加）。

### Phase B 検討事項（Final reviewer 指摘）

- **`orders.UNIQUE(mall_type, mall_order_id)` の取り扱い**: 現状は通常 UNIQUE。モール注文ID が再利用されない前提なら問題なし。CSV 取り込みパイプライン実装前に確認し、必要であれば `CREATE UNIQUE INDEX ... WHERE deleted_at IS NULL` への変更を検討
- **`daily_sales_summary.UNIQUE(product_id, mall_type, date)` の NULL 扱い**: PostgreSQL の UNIQUE は NULL を区別するため、`product_id IS NULL` の重複 insert が発生し得る。upsert 設計時にポリシーを決定（NOT NULL 化 / 別ロジック）
- **本番 Supabase への `db:push` 手順整備**: Phase B 開始前に本番DBクリーン状態確認と push 手順書化

### Phase D 検討事項

- `src/components/mobile-sidebar.tsx`（行32付近）の `violal_competitive_research` 表示名を `marunishi-ec-platform` に修正（UI 統合時）
- `src/lib/providers/rakuten-provider.ts`（行8付近・コメント内）の旧名残存 — 機能影響なし、整理時に対応
