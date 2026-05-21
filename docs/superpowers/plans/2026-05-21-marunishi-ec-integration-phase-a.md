# marunishi-ec-platform Integration — Phase A: 基盤整備 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** violal リポジトリを `marunishi-ec-platform` にリネームし、ec-sales型の正規化スキーマ（商品マスタ＋モール別出品分離、forecasts多相target、整合制約付きcategories、ドリフト解消）を確立する。両方ダミーデータなので**クリーン再構築**で進める。

**Architecture:** 母艦は violal。`src/` (Next.js 16) はそのまま、`supabase/migrations/` を新規統合スキーマで書き換える。両アプリの既存テーブル定義は ec-sales `initial_schema.sql` をベースに `tenant_id` を除去・単一テナント化し、violalの保全テーブル(`competitor_prices`/`benchmark_shops`/`search_history`)と統合する。

**Tech Stack:** Next.js 16 / TypeScript / Supabase (PostgreSQL + RLS + Auth) / supabase-js / shadcn-ui / Tailwind 4

**この計画の対象:** spec v2 の Step 1（母艦準備）と Step 2（統合スキーマ）。Phase A 完了時点で「マイグレーション全適用→ビルド成功→既存price-monitor機能が動作」が達成される。

---

## Phase 全体マップ（参考）

```
Phase A: 基盤整備                    ← 本計画
Phase B: データパイプライン           (CSV→orders, localStorage廃止)
Phase C: セキュリティ                 (認証復活, ML API認証, demo_storage廃止)
Phase D: 画面・ナビ統合               (UI移植, グループ化サイドバー)
Phase E: 競合価格 日次蓄積バッチ
Phase F: ML改修＋デプロイ             (実データ接続, 競合価格特徴量, Mac Studio常駐)
Phase G: 値付け統合＋検証
```

各 Phase 完了で「動く単位」が増える。次 Phase の詳細計画は本 Phase 完了後に作成する。

---

## File Structure（Phase A で触るファイル）

```
violal_competitive_research/  (→ marunishi-ec-platform にリネーム)
├─ README.md                          [Modify] テンプレを実態に書き直し
├─ CLAUDE.md                          [Modify] テンプレを実態に書き直し
├─ DESIGN.md                          [Modify] テンプレを実態に書き直し
├─ HANDOFF.md                         [Modify] Phase A 完了状態を記録
├─ src/package.json                   [Modify] "name" を marunishi-ec-platform へ
└─ supabase/
    └─ migrations/
        ├─ 20260417000000_create_price_monitor_tables.sql      [Archive→削除]
        ├─ 20260417100000_replace_with_shoe_products.sql       [削除]
        ├─ 20260417200000_add_product_status_columns.sql       [削除]
        ├─ 20260420_replace_with_violal_products.sql           [削除]
        ├─ 20260423_add_benchmark_shops.sql                    [削除]
        ├─ 20260521000000_baseline_drop_old_tables.sql         [Create] 既存テーブルを全DROP
        ├─ 20260521000100_categories.sql                       [Create] 整合制約付きcategories
        ├─ 20260521000200_products_and_mappings.sql            [Create] 分離型products+mall_mappings
        ├─ 20260521000300_orders_sales_inventory.sql           [Create] 移植4テーブル
        ├─ 20260521000400_sale_events.sql                      [Create] 共通マスタ
        ├─ 20260521000500_forecasts_polymorphic.sql            [Create] 多相target
        ├─ 20260521000600_competitor_search_benchmark.sql      [Create] violal保全3テーブル + benchmark_shop_id FK + rakuten_shop_code
        ├─ 20260521000700_rls_policies.sql                     [Create] 全テーブル RLS
        └─ 20260521000800_updated_at_triggers.sql              [Create] 全該当テーブルにトリガー

src/  (Next.js 内・コード修正)
├─ types/price-monitor.ts             [Modify] 旧 sku→internal_sku, category→category_id
├─ app/(dashboard)/dashboard/products/_components/products-table.tsx  [Modify] SKU-Y/R分岐除去・category表示修正
├─ app/(dashboard)/dashboard/products/page.tsx                        [Modify] 同上
├─ lib/price-monitor/actions.ts                                       [Modify] 同上（参照箇所）
├─ app/api/competitor-prices/route.ts                                 [確認] schema変更の影響確認
└─ types/database.types.ts            [Regenerate] db:types で再生成
```

**設計方針:**
- 既存5本のマイグレーションは「クリーン再構築」のため削除し、Phase A の8本に置き換える
- ファイル分割は責務単位（categories / products+mappings / orders系 / events / forecasts / 保全3テーブル / RLS / triggers）
- マイグレーション順序: `20260521` プレフィックスで本日適用、000000→000800 の順
- Phase A は「スキーマ確立 + 既存コードを新スキーマに適合させる」までで完結。Phase B 以降のデータ取込・画面移植はスコープ外

---

## 前提・準備

- 作業ブランチは `feature/phase-a-foundation`（spec ブランチ `feature/marunishi-ec-integration-spec` とは別）
- ユーザー操作が必要なステップ: GitHub リポジトリリネーム（Task A-4）、Supabase 本番DB の `db:push`（任意・後回し可）
- ローカル Supabase（Docker）で開発・検証する
- 両方ダミーデータのため**データ移行・バックアップ不要**

---

## Task A-0: 作業ブランチ作成

**Files:** なし（git操作のみ）

- [ ] **Step 1: 現在ブランチを確認**

Run:
```bash
git -C /Users/eijimurata/Documents/dev/violal_competitive_research status --short --branch
```
Expected: 現在 `feature/marunishi-ec-integration-spec` ブランチで `?? src/lib/auth-bypass.ts` と `M src/app/(dashboard)/layout.tsx` がある状態

- [ ] **Step 2: main から新ブランチ作成**

Run:
```bash
git -C /Users/eijimurata/Documents/dev/violal_competitive_research checkout main
git -C /Users/eijimurata/Documents/dev/violal_competitive_research pull --ff-only
git -C /Users/eijimurata/Documents/dev/violal_competitive_research checkout -b feature/phase-a-foundation
```
Expected: `Switched to a new branch 'feature/phase-a-foundation'`

注: `src/app/(dashboard)/layout.tsx` の未コミット変更と `src/lib/auth-bypass.ts` の未追跡ファイルは新ブランチに持ち越される（git の通常動作）。Phase A では触らない。

---

## Task A-1: テンプレ残骸の棚卸し（削除候補リスト作成）

**Files:** なし（調査のみ・コミットなし）

- [ ] **Step 1: テンプレ由来ディレクトリの一覧化**

Run:
```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
ls -la "$R/.claude/" "$R/recipes/" "$R/prompts/" "$R/docs/templates/" 2>&1 | head -60
```

- [ ] **Step 2: 各ディレクトリの使用箇所を grep**

Run:
```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
grep -r "recipes/" "$R/src/" 2>/dev/null | head -5
grep -r "prompts/" "$R/src/" 2>/dev/null | head -5
```
Expected: src/ 配下からは参照なし（→ 削除安全）

- [ ] **Step 3: 削除候補をメモ**

下記をプレーンテキストでメモ（後の Task A-2 で実際に削除）:
- `recipes/`（HYPHEN テンプレの再利用機能カタログ・本プロジェクトで未使用）
- `prompts/`（AIプロンプトテンプレ・本プロジェクトで未使用）
- `docs/templates/`（テンプレ集・統合後の docs/ を新たに作るので不要）
- `.claude/recipes/`（同上）

> 注: `.claude/skills/` `.claude/agents/` `.claude/rules/` `.claude/hooks/` は開発支援機構として残す（プロダクト機能に影響なし）。

---

## Task A-2: テンプレ残骸の削除

**Files:**
- Delete: `recipes/`, `prompts/`, `docs/templates/`, `.claude/recipes/`

- [ ] **Step 1: 削除実行**

Run:
```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
rm -rf "$R/recipes" "$R/prompts" "$R/docs/templates" "$R/.claude/recipes"
```

- [ ] **Step 2: 削除確認**

Run:
```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
ls "$R/recipes" "$R/prompts" "$R/docs/templates" "$R/.claude/recipes" 2>&1
```
Expected: 4件すべて `No such file or directory`

- [ ] **Step 3: git status 確認**

Run:
```bash
git -C /Users/eijimurata/Documents/dev/violal_competitive_research status --short | head -20
```
Expected: 削除されたファイルが `D` として表示

- [ ] **Step 4: コミット**

```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
git -C "$R" add -A
git -C "$R" commit -m "chore: テンプレ残骸を削除（recipes/prompts/docs templates）" -m "Phase A-2: マルチプロジェクト統合に向けて未使用のHYPHENテンプレ資産を整理。.claude/skills/agents/rules/hooks は開発支援として残す。" -m "Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task A-3: README/CLAUDE.md/DESIGN.md/HANDOFF.md を実態に書き直し

**Files:**
- Modify: `README.md`, `CLAUDE.md`, `DESIGN.md`, `HANDOFF.md`

- [ ] **Step 1: 現状確認**

Run:
```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
head -20 "$R/README.md" "$R/CLAUDE.md" "$R/DESIGN.md" 2>&1
```
Expected: プレースホルダー(`[PROJECT_NAME]`等)が大量に表示される

- [ ] **Step 2: README.md を書き直し**

`README.md` を以下の内容で完全に置き換え:

```markdown
# marunishi-ec-platform

EC事業（ブランド品・アパレル）向けの **意思決定プラットフォーム**。
競合価格監視と販売予測・分析を1つのダッシュボードで提供する。

- 母艦: 旧 `violal_competitive_research`（競合価格監視・楽天/Yahoo連携・価格判定エンジン）
- 取り込み: 旧 `ec-sales-forecasting-platform`（販売分析UI・ML予測骨格）
- 開発: HYPHEN CO., LTD.（村田英司）

## アーキテクチャ

- フロント: Next.js 16 (App Router) + Supabase Auth + shadcn-ui (Vercel)
- DB: Supabase (PostgreSQL + RLS)
- ML API: Python FastAPI（LightGBM/CatBoost/XGBoost）— 社内 Mac Studio M4 常駐（Cloudflare Tunnel公開）

## ドキュメント

- `docs/superpowers/specs/2026-05-19-marunishi-ec-platform-integration-design.md` — 統合設計書 v2
- `docs/superpowers/plans/` — Phase別実装計画

## 開発

```bash
cd src
npm install
npm run dev          # 開発サーバー
npm run db:start     # ローカルSupabase
npm run db:reset     # マイグレーション全適用
npm run db:types     # TypeScript型生成
npm run build        # プロダクションビルド
npm run test:run     # ユニットテスト
npm run test:e2e     # E2E
```

## ライセンス

Proprietary. © HYPHEN CO., LTD.
```

- [ ] **Step 3: CLAUDE.md を書き直し**

`CLAUDE.md` を以下の内容で完全に置き換え:

```markdown
# marunishi-ec-platform プロジェクト

## プロジェクト概要
EC事業（ブランド品・アパレル）向けの意思決定プラットフォーム。
競合価格監視と販売予測・分析を1つのダッシュボードで提供する単一テナント運用。
- クライアント: 自社（HYPHEN）社内利用
- 開発: HYPHEN CO., LTD.（村田英司）
- コンセプト: 「競合×需要予測×値付け提案の一元化」

## 技術スタック
- Frontend: Next.js 16 (App Router) — `src/`
- UI: Tailwind CSS 4 + shadcn/ui
- Auth: Supabase Auth
- API: Server Actions + Route Handlers（最小限）
- DB: Supabase (PostgreSQL + RLS) / supabase-js（ORM不使用）
- ML API: Python 3.11+ / FastAPI / LightGBM / CatBoost / XGBoost — `ml-api/`（Mac Studio常駐・Phase F以降）
- Deploy: Vercel（フロント） / Mac Studio M4（ML）
- Monitoring: Sentry + PostHog
- Security: Cloudflare（DNS / WAF / Tunnel）
- Test: Vitest + Playwright
- CI: GitHub Actions

## 構成要素
1. Next.js ダッシュボード — 競合価格監視＋販売分析・予測UI
2. FastAPI ML API — 需要予測（Phase F で実データ接続）

## 自作禁止リスト
- Auth → Supabase Auth
- UI → Tailwind + shadcn/ui
- DB → supabase-js
- ML → LightGBM/CatBoost/XGBoost（独自モデル禁止）
- Deploy → Vercel / Cloudflare Tunnel（手動デプロイ禁止）

## 作業プロセスルール
- mainに直接pushしない → feature branch を使う
- 3ステップ以上のタスクは tasks/todo.md に書き出す
- サブエージェント活用でメインコンテキストを保つ
- 動くことを証明してから完了
- セッション終了前に HANDOFF.md 更新

## 絶対ルール
- APIキー・シークレットはコードに含めない
- `.env.local` は Claude Code で直接読まない（Anthropic APIに送信されるため）
- モール APIキーは環境変数管理（DB保存しない）
- 単一テナント前提: `tenant_id` カラムは持たない
- RLS は全テーブルで有効化
- `auth.uid()` は `(SELECT auth.uid())` 形式で使う（パフォーマンス）

## 現在のフェーズ
Phase A: 基盤整備（リネーム + 統合スキーマ確立）

## 開発コマンド

```bash
cd src
npm install
npm run dev
npm run build
npm run lint
npm run test:run
npm run test:e2e
npm run db:start
npm run db:reset
npm run db:types
```
```

- [ ] **Step 4: DESIGN.md を書き直し**

`DESIGN.md` を以下の内容で完全に置き換え:

```markdown
# marunishi-ec-platform デザイン方針

## カラー
- 背景: #F8FAFC（slate-50）
- テキスト: #0F172A（slate-900）
- アクセント: #3B82F6（blue-500 — 信頼・データ）
- CTA: #10B981（emerald-500）
- 警告: #F59E0B（amber-500 — 価格乖離・在庫アラート）
- 危険: #EF4444（red-500 — 欠品リスク・urgent判定）
- 信号機: 🟢good / 🟡watch / 🔴urgent（価格判定エンジン）

## フォント
- 本文: Inter / Noto Sans JP
- 見出し: Inter / Noto Sans JP（ウェイト差で区別）

## グラフカラー（チャネル別）
- 楽天: 赤系（#DC2626）
- Yahoo: 黄系（#F59E0B）
- Qoo10: 紫系（#9333EA）
- 自社EC: 青系（#3B82F6）

## UX原則
- データは3秒以内に見せる
- アクションにつながる数字を優先（金額 > 件数 > 前年比）
- アラートは「何をすべきか」まで示す（「在庫不足」でなく「7日で欠品予測 → 発注推奨30個」）

## ナビゲーション
グループ化サイドバー:
- 概要
- 価格競争力（競合価格監視）
- 販売分析（売上 / 利益率 / 在庫）
- 予測・AI（需要予測 / 要因分析 / AIインサイト）
- データ（商品マスタ / データ取込）
- 設定
```

- [ ] **Step 5: HANDOFF.md を新規作成**

`HANDOFF.md` を以下の内容で作成:

```markdown
# HANDOFF — marunishi-ec-platform

最終更新: 2026-05-21
最終セッション: Phase A 基盤整備（進行中）

## どこまでやったか
- spec v2 作成・コミット（`docs/superpowers/specs/2026-05-19-marunishi-ec-platform-integration-design.md`）
- Phase A 実装計画作成（`docs/superpowers/plans/2026-05-21-marunishi-ec-integration-phase-a.md`）
- ブランチ `feature/phase-a-foundation` で作業中

## 次にやること
Phase A 残タスク:
- Task A-4: GitHub リポジトリリネーム（ユーザー操作必要）
- Task A-5〜A-13: マイグレーション統合 + RLS + トリガー
- Task A-14: violal 既存コードの新スキーマ適合
- Task A-15: ビルド・テスト通過確認
- Task A-16: PR作成

Phase B 以降: spec §11.2 Step 3〜10 を後日詳細計画化

## 検証基準
- `cd src && npm run db:reset` が成功
- `npm run db:types` が成功
- `npm run build` が成功
- 既存 price-monitor 画面が動作

## 既知のメモ
- `src/app/(dashboard)/layout.tsx` の未コミット変更と `src/lib/auth-bypass.ts` の未追跡ファイルは過去セッションから持ち越し。Phase A では触らない。
- 両アプリともダミーデータ・本番未稼働。データ移行リスクなし、クリーン再構築で進める。
```

- [ ] **Step 6: 動作確認（プレースホルダー残存なし）**

Run:
```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
grep -E "\[PROJECT_NAME|\[CLIENT_NAME|\[SERVICE_DESCRIPTION|\[CONCEPT|\[DESIGN_DIRECTION|TBD|TODO" "$R/README.md" "$R/CLAUDE.md" "$R/DESIGN.md" "$R/HANDOFF.md" 2>&1 || echo "(プレースホルダーなし=OK)"
```
Expected: `(プレースホルダーなし=OK)`

- [ ] **Step 7: コミット**

```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
git -C "$R" add README.md CLAUDE.md DESIGN.md HANDOFF.md
git -C "$R" commit -m "docs: README/CLAUDE.md/DESIGN.md/HANDOFF.md を marunishi-ec-platform 実態に書き直し" -m "Phase A-3: テンプレのプレースホルダーを実プロジェクト内容に置換。" -m "Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task A-4: GitHub リポジトリ名変更（ユーザー操作）

**Files:** なし（GitHub UI + git remote）

このタスクはユーザー（あなた）が GitHub 側で操作する必要があります。

- [ ] **Step 1: ユーザーが GitHub UI でリネーム**

GitHub の `HYPHEN1003/violal_competitive_research` リポジトリ設定 → "Rename" → `marunishi-ec-platform` に変更。

> 旧URLは自動リダイレクトされる（GitHubの仕様）。既存のクローン・PR・Issue は影響なし。

- [ ] **Step 2: ローカル remote URL を更新**

ユーザーがローカルターミナルで実行（Claude Code では sandbox/権限の都合で代行不可・あるいは権限プロンプト発生）:

```bash
cd /Users/eijimurata/Documents/dev/violal_competitive_research
git remote set-url origin git@github.com:HYPHEN1003/marunishi-ec-platform.git
git remote -v  # 確認
```
Expected: origin が新URL `marunishi-ec-platform.git` に更新されている

- [ ] **Step 3: ローカルディレクトリ名のリネーム（任意）**

ローカルディレクトリ名は機能的には任意。リネームしたい場合:

```bash
cd /Users/eijimurata/Documents/dev
mv violal_competitive_research marunishi-ec-platform
```

> ⚠ ディレクトリ名を変えると MEMORY.md の `path` 等を更新する必要が出る。Phase A の残タスクは旧パスのまま進めても問題ない（リネームは後でも可）。本計画では**ディレクトリ名は旧名のまま継続**する前提で以降を記述する。

- [ ] **Step 4: 動作確認**

```bash
cd /Users/eijimurata/Documents/dev/violal_competitive_research
git fetch origin
git status
```
Expected: 新 remote と通信できる

---

## Task A-5: src/package.json の name を marunishi-ec-platform へ

**Files:**
- Modify: `src/package.json`

- [ ] **Step 1: 現状の name を確認**

Run:
```bash
grep '"name"' /Users/eijimurata/Documents/dev/violal_competitive_research/src/package.json | head -2
```
Expected: `  "name": "hyphen-project",`

- [ ] **Step 2: name を変更**

`src/package.json` の `"name": "hyphen-project"` を `"name": "marunishi-ec-platform"` に変更（Edit ツールで `"name": "hyphen-project",` を `"name": "marunishi-ec-platform",` に置換）。

- [ ] **Step 3: ビルド確認**

```bash
cd /Users/eijimurata/Documents/dev/violal_competitive_research/src
npm run build 2>&1 | tail -10
```
Expected: ビルド成功（package.json の name は機能に影響しない）

- [ ] **Step 4: コミット**

```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
git -C "$R" add src/package.json
git -C "$R" commit -m "chore(package): name を marunishi-ec-platform に変更" -m "Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task A-6: 旧マイグレーションを削除（クリーン再構築）

**Files:**
- Delete: `supabase/migrations/20260417000000_create_price_monitor_tables.sql`
- Delete: `supabase/migrations/20260417100000_replace_with_shoe_products.sql`
- Delete: `supabase/migrations/20260417200000_add_product_status_columns.sql`
- Delete: `supabase/migrations/20260420_replace_with_violal_products.sql`
- Delete: `supabase/migrations/20260423_add_benchmark_shops.sql`

両方ダミーデータのため、旧マイグレーション群を削除して Phase A の新マイグレーション群に置き換える。

- [ ] **Step 1: 削除前に内容を git log で確認可能なことを確認**

Run:
```bash
git -C /Users/eijimurata/Documents/dev/violal_competitive_research log --oneline -- supabase/migrations/ | head -5
```
Expected: 削除しても git 履歴で復元可能

- [ ] **Step 2: 削除実行**

```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
cd "$R"
rm supabase/migrations/20260417000000_create_price_monitor_tables.sql
rm supabase/migrations/20260417100000_replace_with_shoe_products.sql
rm supabase/migrations/20260417200000_add_product_status_columns.sql
rm supabase/migrations/20260420_replace_with_violal_products.sql
rm supabase/migrations/20260423_add_benchmark_shops.sql
ls supabase/migrations/
```
Expected: ディレクトリが空 or 残るのは新規作成ファイルのみ

- [ ] **Step 3: ローカルSupabase停止**

旧マイグレーションを前提にしたローカルDBが起動していたら停止:

```bash
cd /Users/eijimurata/Documents/dev/violal_competitive_research/src
npm run db:stop 2>&1 | tail -3
```

- [ ] **Step 4: コミット**

```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
git -C "$R" add -A supabase/migrations/
git -C "$R" commit -m "chore(db): 旧マイグレーション5本を削除（クリーン再構築前提）" -m "Phase A-6: 統合スキーマに置き換えるため、両方ダミーデータの前提で旧マイグレーションを除去。git履歴で復元可。" -m "Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task A-7: 新マイグレーション①— categories（整合制約付き）

**Files:**
- Create: `supabase/migrations/20260521000100_categories.sql`

`products` が `category_id` で参照するため、categories を先に作る。

- [ ] **Step 1: マイグレーションファイル作成**

`supabase/migrations/20260521000100_categories.sql` に以下を記述:

```sql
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
```

- [ ] **Step 2: ファイル作成確認**

```bash
ls -la /Users/eijimurata/Documents/dev/violal_competitive_research/supabase/migrations/20260521000100_categories.sql
```

> RLS と updated_at トリガーは Task A-13、A-14 で全テーブルまとめて設定する（重複を避ける）。

---

## Task A-8: 新マイグレーション②— products + product_mall_mappings（分離型）

**Files:**
- Create: `supabase/migrations/20260521000200_products_and_mappings.sql`

- [ ] **Step 1: マイグレーションファイル作成**

`supabase/migrations/20260521000200_products_and_mappings.sql` に以下を記述:

```sql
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
```

- [ ] **Step 2: ファイル作成確認**

```bash
ls -la /Users/eijimurata/Documents/dev/violal_competitive_research/supabase/migrations/20260521000200_products_and_mappings.sql
```

---

## Task A-9: 新マイグレーション③— orders / daily_sales_summary / inventory

**Files:**
- Create: `supabase/migrations/20260521000300_orders_sales_inventory.sql`

- [ ] **Step 1: マイグレーションファイル作成**

`supabase/migrations/20260521000300_orders_sales_inventory.sql` に以下を記述:

```sql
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
```

- [ ] **Step 2: ファイル作成確認**

```bash
ls -la /Users/eijimurata/Documents/dev/violal_competitive_research/supabase/migrations/20260521000300_orders_sales_inventory.sql
```

---

## Task A-10: 新マイグレーション④— sale_events

**Files:**
- Create: `supabase/migrations/20260521000400_sale_events.sql`

- [ ] **Step 1: マイグレーションファイル作成**

`supabase/migrations/20260521000400_sale_events.sql` に以下を記述:

```sql
-- sale_events: セールイベント共通マスタ
CREATE TABLE sale_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mall_type TEXT NOT NULL CHECK (mall_type IN ('rakuten', 'yahoo', 'qoo10', 'all')),
  event_name TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  event_type TEXT NOT NULL
    CHECK (event_type IN ('super_sale', 'marathon', 'mega_wari', 'paypay', '5_10_day', 'other')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

CREATE INDEX idx_sale_events_dates ON sale_events (start_date, end_date);
CREATE INDEX idx_sale_events_mall ON sale_events (mall_type, start_date);

COMMENT ON TABLE sale_events IS 'セールイベント共通マスタ（楽天SS/マラソン/Qoo10/PayPay等）';
```

- [ ] **Step 2: ファイル作成確認**

```bash
ls -la /Users/eijimurata/Documents/dev/violal_competitive_research/supabase/migrations/20260521000400_sale_events.sql
```

---

## Task A-11: 新マイグレーション⑤— forecasts（多相 target 設計）

**Files:**
- Create: `supabase/migrations/20260521000500_forecasts_polymorphic.sql`

Codex 指摘の「target_id UUID vs UI送信文字列ID」型不整合を解消する多相設計。

- [ ] **Step 1: マイグレーションファイル作成**

`supabase/migrations/20260521000500_forecasts_polymorphic.sql` に以下を記述:

```sql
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
```

- [ ] **Step 2: ファイル作成確認**

```bash
ls -la /Users/eijimurata/Documents/dev/violal_competitive_research/supabase/migrations/20260521000500_forecasts_polymorphic.sql
```

---

## Task A-12: 新マイグレーション⑥— violal保全3テーブル + ドリフト解消

**Files:**
- Create: `supabase/migrations/20260521000600_competitor_search_benchmark.sql`

violal の `competitor_prices`/`search_history`/`benchmark_shops` を再定義（クリーン再構築のため新規作成として書く）。`competitor_prices` に `benchmark_shop_id` FK、`benchmark_shops` に `rakuten_shop_code` を最初から含める。

- [ ] **Step 1: マイグレーションファイル作成**

`supabase/migrations/20260521000600_competitor_search_benchmark.sql` に以下を記述:

```sql
-- benchmark_shops: ベンチマーク店舗マスタ（violalから保全・rakuten_shop_codeを正式追加）
CREATE TABLE benchmark_shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  yahoo_seller_id TEXT UNIQUE,
  rakuten_shop_code TEXT UNIQUE,  -- ドリフト解消（実装が参照しているが旧スキーマに未定義だった）
  base_url TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- 少なくとも片方のモールIDが必要
  CHECK (yahoo_seller_id IS NOT NULL OR rakuten_shop_code IS NOT NULL)
);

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
```

- [ ] **Step 2: ファイル作成確認**

```bash
ls -la /Users/eijimurata/Documents/dev/violal_competitive_research/supabase/migrations/20260521000600_competitor_search_benchmark.sql
```

---

## Task A-13: 新マイグレーション⑦— RLS ポリシー（全テーブル）

**Files:**
- Create: `supabase/migrations/20260521000700_rls_policies.sql`

単一テナント＝社内利用。「authenticated は全件 read/modify 可」のシンプルな設計。`search_history` のみユーザー境界。`auth.uid()` は CLAUDE.md ルールに従い `(SELECT auth.uid())` 形式で。

- [ ] **Step 1: マイグレーションファイル作成**

`supabase/migrations/20260521000700_rls_policies.sql` に以下を記述:

```sql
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
```

- [ ] **Step 2: ファイル作成確認**

```bash
ls -la /Users/eijimurata/Documents/dev/violal_competitive_research/supabase/migrations/20260521000700_rls_policies.sql
```

---

## Task A-14: 新マイグレーション⑧— updated_at トリガー

**Files:**
- Create: `supabase/migrations/20260521000800_updated_at_triggers.sql`

- [ ] **Step 1: マイグレーションファイル作成**

`supabase/migrations/20260521000800_updated_at_triggers.sql` に以下を記述:

```sql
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
```

- [ ] **Step 2: ファイル作成確認**

```bash
ls -la /Users/eijimurata/Documents/dev/violal_competitive_research/supabase/migrations/20260521000800_updated_at_triggers.sql
```

---

## Task A-15: マイグレーション適用・スキーマ検証

**Files:** なし（DB操作のみ）

- [ ] **Step 1: ローカルSupabase起動**

```bash
cd /Users/eijimurata/Documents/dev/violal_competitive_research/src
npm run db:start 2>&1 | tail -5
```
Expected: Started supabase local development setup.

- [ ] **Step 2: db:reset でマイグレーション全適用（クリーン）**

```bash
cd /Users/eijimurata/Documents/dev/violal_competitive_research/src
npm run db:reset 2>&1 | tail -30
```
Expected: 全マイグレーション(8本)が `Applied` と表示、エラーなし

- [ ] **Step 3: テーブル一覧で確認**

```bash
# Supabase Studio で確認 or psql で:
docker exec -i supabase_db_violal_competitive_research psql -U postgres -d postgres -c "\dt public.*" 2>&1 | head -20
```
Expected: `categories / products / product_mall_mappings / orders / daily_sales_summary / inventory / sale_events / forecasts / benchmark_shops / competitor_prices / search_history` の11テーブル

注: コンテナ名は環境によって違うので `docker ps | grep supabase_db` で確認。

- [ ] **Step 4: 多相 forecasts の CHECK 制約テスト**

```bash
docker exec -i supabase_db_violal_competitive_research psql -U postgres -d postgres <<'SQL'
-- channel: target_ref OK
INSERT INTO forecasts (target_type, target_ref, forecast_date, predicted_quantity)
VALUES ('channel', 'rakuten', CURRENT_DATE, 100);
-- channel: target_uuid を入れたらエラー（NG）
INSERT INTO forecasts (target_type, target_uuid, forecast_date, predicted_quantity)
VALUES ('channel', gen_random_uuid(), CURRENT_DATE, 100);
SQL
```
Expected: 1つ目INSERTは成功、2つ目は `new row for relation "forecasts" violates check constraint` でエラー

- [ ] **Step 5: categories level トリガーテスト**

```bash
docker exec -i supabase_db_violal_competitive_research psql -U postgres -d postgres <<'SQL'
INSERT INTO categories (name) VALUES ('家電') RETURNING id, level;
-- 出力されたidを使って子を作る（手動）
SQL
```
Expected: ルート category の level=0、子を作ると level=1 に自動セット

- [ ] **Step 6: RLS有効化の確認**

```bash
docker exec -i supabase_db_violal_competitive_research psql -U postgres -d postgres -c "SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname='public' ORDER BY tablename;"
```
Expected: 全11テーブルで `rowsecurity = t`

- [ ] **Step 7: コミット（マイグレーション全8本）**

```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
git -C "$R" add supabase/migrations/
git -C "$R" commit -m "feat(db): 統合スキーマv2を確立（クリーン再構築・8マイグレーション）" -m "Phase A-7〜14: categories(整合制約)/products+product_mall_mappings(分離型)/orders/daily_sales_summary/inventory/sale_events/forecasts(多相target)/benchmark_shops(rakuten_shop_code追加)/competitor_prices(benchmark_shop_id FK追加)/search_history を新規作成。RLS全テーブル有効・updated_atトリガー・ソフトデリート対応。" -m "Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task A-16: TypeScript 型生成

**Files:**
- Create/Modify: `src/types/database.types.ts`（生成物）

- [ ] **Step 1: 型生成コマンド実行**

```bash
cd /Users/eijimurata/Documents/dev/violal_competitive_research/src
npm run db:types 2>&1 | tail -5
```
Expected: `src/types/database.types.ts` が生成され、全11テーブルの型が含まれる

- [ ] **Step 2: 生成内容の主要部分を確認**

```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
grep -E "products:|product_mall_mappings:|forecasts:|competitor_prices:" "$R/src/types/database.types.ts" | head -10
```
Expected: 各テーブル名が型定義に含まれる

- [ ] **Step 3: コミット**

```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
git -C "$R" add src/types/database.types.ts
git -C "$R" commit -m "chore(types): 統合スキーマからTypeScript型を再生成" -m "Phase A-16: 新マイグレーション(8本)適用後の型定義。" -m "Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task A-17: 既存 violal コードの新スキーマ適合

**Files:**
- Modify: `src/types/price-monitor.ts`
- Modify: `src/app/(dashboard)/dashboard/products/_components/products-table.tsx`
- Modify: `src/app/(dashboard)/dashboard/products/page.tsx`
- Modify: `src/lib/price-monitor/actions.ts`（または該当ファイル）

新スキーマでは: `sku` → `internal_sku`、`category` (TEXT) → `category_id` + 別途categories JOIN、`SKU-Y/R` プレフィックス分岐コードは廃止（シードに無く全空振り）。

- [ ] **Step 1: 影響箇所を grep で網羅**

```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research/src
grep -rn "SKU-Y\|SKU-R\|\.sku\b\|p\.category\|product\.category " "$R/src" 2>/dev/null | head -30
```

- [ ] **Step 2: `src/types/price-monitor.ts` の Product 型を新スキーマに合わせる**

旧:
```typescript
export interface Product {
  id: string;
  sku: string;
  name: string;
  jan: string | null;
  model: string | null;
  category: string | null;
  // ...
}
```
↓ 新:
```typescript
export interface Product {
  id: string;
  internal_sku: string;
  name: string;
  brand: string | null;
  jan: string | null;
  model: string | null;
  category_id: string | null;
  attributes: Record<string, unknown>;
  my_price: number;
  cost_price: number;
  stock: number;
  is_active: boolean;
  is_monitored: boolean;
  sales_rank: number | null;
  last_suggestion_level_yahoo: string | null;
  last_suggestion_level_rakuten: string | null;
  last_checked_at_yahoo: string | null;
  last_checked_at_rakuten: string | null;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

// カテゴリ名を表示する場合の補助型（categories JOIN 用）
export interface ProductWithCategory extends Product {
  category_name: string | null;
}
```

- [ ] **Step 3: `products-table.tsx` の修正**

`src/app/(dashboard)/dashboard/products/_components/products-table.tsx` 内:
- `p.sku` → `p.internal_sku`
- `p.category` (表示部) → `p.category_name`（categories JOIN前提）
- SKU-Y/R 分岐コード（`sku.startsWith("SKU-Y")` 等）を全削除
- 検索 haystack 配列の `p.category` を `p.category_name ?? ""` に変更

- [ ] **Step 4: `products/page.tsx` の修正**

`src/app/(dashboard)/dashboard/products/page.tsx` 内:
- `loadProducts` / `loadProductsByLevel` の Supabase クエリで `products` を `select("..., category:categories(name)")` 形式に変更し、`category_name` を取得
- `otherCount`/`primaryLevel` の SKU-Y/R 分岐ロジックを削除
- 監視レベル集計は `last_suggestion_level_yahoo`/`_rakuten` を直接読む形に統一

- [ ] **Step 5: `lib/price-monitor/actions.ts` の修正**

- `searchCompetitors` / `loadProducts` 系の SELECT 句を新スキーマに合わせる
- `sku` 参照を `internal_sku` に変更
- category 文字列直接参照（検索強化部）を `category_id` 経由の categories JOIN に置き換え

> 💡 この Task は機械的置換だが影響範囲が広い。**codex への委譲を推奨**します（CLAUDE.md「サブエージェント活用」、ユーザーが「codex 随時OK」と承認済み）。

- [ ] **Step 6: 型チェック**

```bash
cd /Users/eijimurata/Documents/dev/violal_competitive_research/src
npx tsc --noEmit 2>&1 | tail -20
```
Expected: 0 errors

- [ ] **Step 7: lint**

```bash
cd /Users/eijimurata/Documents/dev/violal_competitive_research/src
npm run lint 2>&1 | tail -10
```
Expected: no lint errors

- [ ] **Step 8: ビルド**

```bash
cd /Users/eijimurata/Documents/dev/violal_competitive_research/src
npm run build 2>&1 | tail -10
```
Expected: ビルド成功

- [ ] **Step 9: 既存ユニットテスト**

```bash
cd /Users/eijimurata/Documents/dev/violal_competitive_research/src
npm run test:run 2>&1 | tail -15
```
Expected: 既存テストが通る（新スキーマで動く）。落ちる場合は該当テストを新スキーマに合わせて修正。

- [ ] **Step 10: コミット**

```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
git -C "$R" add src/types/ src/app/ src/lib/
git -C "$R" commit -m "refactor(price-monitor): 既存コードを新スキーマ(分離型products)に適合" -m "Phase A-17: sku→internal_sku、category(TEXT)→category_id+JOIN、SKU-Y/Rプレフィックス分岐(空振り)を除去。型生成と既存テストを通過。" -m "Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task A-18: HANDOFF.md 更新 + Phase A 完了サマリ

**Files:**
- Modify: `HANDOFF.md`

- [ ] **Step 1: HANDOFF.md を Phase A 完了状態に更新**

`HANDOFF.md` の「どこまでやったか」「次にやること」「検証基準」セクションを以下に書き換え:

```markdown
最終更新: 2026-05-21
最終セッション: Phase A 完了

## どこまでやったか
- ✅ spec v2 作成・コミット
- ✅ Phase A 実装計画作成
- ✅ ブランチ `feature/phase-a-foundation` で以下を完了:
  - テンプレ残骸削除（recipes/prompts/docs templates）
  - README/CLAUDE.md/DESIGN.md/HANDOFF.md を実態に書き直し
  - package.json name を marunishi-ec-platform へ
  - GitHub リポジトリリネーム
  - 旧マイグレーション5本削除（クリーン再構築）
  - 新マイグレーション8本追加（categories/products+pmm/orders系/sale_events/forecasts多相/benchmark_shops+ドリフト解消/RLS/トリガー）
  - TypeScript型再生成
  - 既存 violal コードを新スキーマに適合（sku→internal_sku、category→category_id、SKU-Y/R分岐除去）
  - ビルド・lint・テスト通過

## 次にやること
Phase B: データパイプライン構築（spec §11.2 Step 3）の詳細計画作成
- CSV取込 → orders（product_id 解決ロジック）
- daily_sales_summary 集計
- localStorage/demo_storage 依存コードを Supabase へ置換
- 9画面の data contract 再構築

## 検証基準（Phase A 完了）
- ✅ `npm run db:reset` 成功
- ✅ `npm run db:types` 成功
- ✅ `npm run build` 成功
- ✅ `npm run lint` 成功
- ✅ `npm run test:run` 既存テスト通過
- ✅ 既存 price-monitor 画面が動作（要手動確認: `npm run dev` で /dashboard/price-monitor）

## 既知のメモ
- `src/app/(dashboard)/layout.tsx` の未コミット変更と `src/lib/auth-bypass.ts` の未追跡ファイルは過去セッションから持ち越し（Phase A では触らない）→ Phase C のセキュリティ整備で対応予定
- 単一テナント前提でクリーン再構築完了。ECデータが本番投入されたらマイグレーションは追加方式に切り替える
```

- [ ] **Step 2: コミット**

```bash
R=/Users/eijimurata/Documents/dev/violal_competitive_research
git -C "$R" add HANDOFF.md
git -C "$R" commit -m "docs(handoff): Phase A 完了状態を記録" -m "Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>"
```

---

## Task A-19: Phase A 全体最終検証 + PR 作成

**Files:** なし

- [ ] **Step 1: 全体ビルド・テスト最終確認**

```bash
cd /Users/eijimurata/Documents/dev/violal_competitive_research/src
npm run db:reset 2>&1 | tail -5
npm run db:types 2>&1 | tail -3
npm run lint 2>&1 | tail -3
npm run build 2>&1 | tail -3
npm run test:run 2>&1 | tail -5
```
Expected: 全コマンド成功

- [ ] **Step 2: dev サーバーで price-monitor 画面の動作確認**

```bash
cd /Users/eijimurata/Documents/dev/violal_competitive_research/src
npm run dev
# 別ターミナルで:
# open http://localhost:3000/dashboard/price-monitor
# ログイン後、価格検索が動作することを目視確認
```

ユーザー操作: ブラウザで `/dashboard/price-monitor` を開き、検索が動作することを確認。

- [ ] **Step 3: コミット履歴の確認**

```bash
git -C /Users/eijimurata/Documents/dev/violal_competitive_research log --oneline main..feature/phase-a-foundation
```
Expected: Phase A の各タスクで作ったコミットがすべて表示される

- [ ] **Step 4: feature ブランチを push**

```bash
git -C /Users/eijimurata/Documents/dev/violal_competitive_research push -u origin feature/phase-a-foundation
```

- [ ] **Step 5: PR 作成**

```bash
gh -R HYPHEN1003/marunishi-ec-platform pr create \
  --base main \
  --head feature/phase-a-foundation \
  --title "Phase A: 基盤整備（リネーム + 統合スキーマv2）" \
  --body "$(cat <<'EOF'
## 概要
spec v2（`docs/superpowers/specs/2026-05-19-marunishi-ec-platform-integration-design.md`）の Step 1+2 を実装。

## 主な変更
- リポジトリ名/プロジェクト名を `marunishi-ec-platform` に
- テンプレ残骸（recipes/prompts/docs templates）を削除
- README/CLAUDE.md/DESIGN.md/HANDOFF.md を実態に書き直し
- 旧マイグレーション5本を削除し、新マイグレーション8本でクリーン再構築:
  - categories（整合制約・levelトリガー）
  - products + product_mall_mappings（分離型）
  - orders / daily_sales_summary / inventory
  - sale_events
  - forecasts（多相target設計）
  - benchmark_shops + competitor_prices + search_history（ドリフト解消含む）
  - RLS全テーブル有効化
  - updated_atトリガー
- TypeScript型再生成
- 既存 violal コードを新スキーマに適合（SKU-Y/Rプレフィックス分岐除去、internal_sku化、category_id化）

## 検証
- ✅ `npm run db:reset` 成功
- ✅ `npm run db:types` 成功
- ✅ `npm run build` 成功
- ✅ `npm run lint` 成功
- ✅ `npm run test:run` 通過
- ✅ price-monitor 画面が動作

## Out of Scope (Phase B 以降で対応)
- Phase B: データパイプライン構築（CSV→orders、localStorage廃止）
- Phase C: セキュリティ整備
- Phase D: 画面・ナビ統合
- Phase E: 競合価格日次バッチ
- Phase F: ML改修＋Mac Studio常駐
- Phase G: 値付け統合＋検証

🤖 Generated with [Claude Code](https://claude.com/claude-code)
EOF
)"
```

注: ユーザーが GitHub リネーム済み前提。リネーム前なら旧名 `HYPHEN1003/violal_competitive_research` を指定する。

---

## Self-Review（Phase A 計画）

### 1. Spec 対応カバレッジ

spec §11.2 の Step 1 と Step 2 を Phase A で全部カバーしている:
- Step 1（母艦準備）: A-1〜A-5（テンプレ削除/README書き直し/package.json/GitHubリネーム）
- Step 2（統合スキーマ）: A-6〜A-16（旧削除/新8本/型生成）
- 加えて A-17 で「新スキーマに既存コードを適合させる」橋渡し（Step 1/2 を実用可能にするために必要）
- A-18, A-19 で HANDOFF と PR 作成（CLAUDE.md ルール準拠）

### 2. プレースホルダースキャン
- 全 SQL は実際の DDL を完備
- 全 Bash コマンドは実行可能形
- TBD/TODO/「適宜」「後で」等の手抜きはなし
- ✅ クリア

### 3. 型・名称一貫性
- `internal_sku`（products）/ `mall_product_id`（product_mall_mappings）など、複数箇所での参照を確認
- `target_ref`/`target_uuid`（forecasts）の多相設計は §A-11 と §A-15 step 4 で一貫
- `benchmark_shop_id`（competitor_prices）↔ `benchmark_shops.id` の FK は一致
- `(SELECT auth.uid())` 形式を search_history で適用（CLAUDE.md ルール準拠）
- ✅ 一貫性確認済み

### 4. 曖昧さ
- Task A-4（GitHub リネーム）は明確に「ユーザー操作」と明示
- Task A-17 のコード修正は「機械的だが範囲広い」ため codex 委譲を推奨と明記
- ✅ 曖昧さなし

### 5. 実行可能性
- 各ステップに exact path / exact command / expected output
- DB マイグレーションは TDD的にはテストし難いため「適用 → スキーマ確認 → 制約テスト → 型生成 → ビルド」の連鎖で検証
- ✅ 実行可能

---

## 実行手段の選択

Phase A 計画が完成しました。実行方法を選んでください:

### 1. Subagent-Driven（推奨）
- タスクごとに新規サブエージェントを起動し、メインコンテキストを汚さず進める
- タスク間で私がレビュー、必要なら修正指示
- 高速イテレーション
- REQUIRED SUB-SKILL: `superpowers:subagent-driven-development`

### 2. Inline Execution
- この会話セッション内でタスクを順次実行
- バッチでまとめて実行し、チェックポイントで確認
- REQUIRED SUB-SKILL: `superpowers:executing-plans`

**どちらで進めますか？** （非エンジニア視点では「Subagent-Driven」が安全＝1タスクごとに区切って確認しながら進めるため、巻き戻しやすい）
