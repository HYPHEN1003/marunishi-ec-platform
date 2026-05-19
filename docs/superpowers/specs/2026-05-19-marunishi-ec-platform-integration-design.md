# marunishi-ec-platform 統合設計書

- 作成日: 2026-05-19
- ステータス: レビュー待ち（brainstorming 完了 → 実装計画づくりへ）
- 母艦リポジトリ: `violal_competitive_research`（統合時に `marunishi-ec-platform` へ改名）
- 取り込み元: `ec-sales-forecasting-platform`（統合後アーカイブ）

---

## 1. 背景と目的

EC事業（ブランド品・アパレル）向けに、現在2つの独立したアプリが存在する。

- **violal_competitive_research** — 競合価格監視ダッシュボード。自社商品 vs 楽天/Yahoo の競合価格を横断検索し、信号機3段階＋値付けアクションを提案。単一テナント（自社専用）。実装は安定寄り。
- **ec-sales-forecasting-platform** — マルチチャネル販売予測SaaS。売上/利益/在庫分析＋ML4モデル需要予測＋AIインサイト。Next.js＋Python(FastAPI) ML API。実装はデモ段階。

両者は同じ HYPHEN Project Starter テンプレート由来で、技術スタック（Next.js 16 / Supabase / shadcn / 認証パターン / 楽天Yahoo連携）とドメイン（ブランド品アパレルEC）が近い。

**統合の目的:**

- **A: UX一本化** — 競合価格監視と販売予測を1つのダッシュボード/ナビで扱える「EC意思決定プラットフォーム」にする。
- **B: データシナジー** — 競合価格データを需要予測モデルの特徴量に活用し、予測精度と値付け提案を強化する。

**スコープ外（YAGNI）:**

- 他社展開・マルチテナントSaaS化（当面なし） → **単一テナント前提**でよい。ec-sales の複雑なマルチテナント設計（tenants/tenant_members/RLSテナント分離）は採用しない。
- poc/（Streamlit版）の移植 → Next.js版があるため不要。アーカイブのみ。

**重要な前提（調査で確認済み）:**

- 両アプリとも**本番未稼働・ダミーデータ**。失ってはいけない実データは存在しない → **データ移行リスクはゼロ**。スキーマはクリーンに再構築できる。

---

## 2. 統合方針：案2「violal を母艦にする」

**violal_competitive_research を土台**にし、ec-sales の販売分析・予測・ML資産を移植する。

**理由（＝ご要望「テーブル構成・RDB・実装機能を崩さない」を実体ベースで最も満たす）:**

- 守るべき本体 = violal の安定した4テーブル＆稼働中の Supabase 認証 → そのまま温存。
- ec-sales は実DBが `demo_storage` 1個のみ＝失う本番DBが実質ない。移植元にしても被害が小さい。
- 単一テナント要件と violal の単一テナント前提が最初から一致（作り直し不要）。
- ML API は Python の別プロセス＝疎結合で安全に取り込める。
- 両者は同テンプレ由来で画面構造が酷似 → フロント移植コストが現実的。

---

## 3. 全体アーキテクチャ

```
[ブラウザ]
   │
   ▼
[Next.js アプリ（violal母艦 / Vercel）]
   ├─ 競合価格監視（既存・保全）
   ├─ 売上/利益/在庫/予測/要因/AIインサイト（ec-salesから移植）
   ├─ Supabase認証（既存流用＋移植画面に認証ガード付与）
   ├──▶ [Supabase(PostgreSQL)] 統合スキーマ（読み書き）
   └──HTTPS＋APIキー(ML_API_KEY)──▶ [Cloudflare Tunnel]
                                          │
                                          ▼
                            [Mac Studio M4（社内）]
                            ├─ FastAPI ML API（XGBoost/LightGBM/CatBoost(+TimesFM任意)）
                            ├─ launchd 常駐（自動起動/自動再起動）
                            ├─ 学習済みモデルをディスク永続化→起動時ロード
                            └─ 日次cron：競合価格取得→Supabase competitor_prices蓄積

※ Mac Studio停止/ネット断時 → ec-sales既存の「ML未接続→オフライン表示」フォールバックで吸収（アプリ全体は落ちない）
```

---

## 4. データベース統合設計

DB: Supabase(PostgreSQL)。ORM不使用（supabase-js直）。単一テナント。

### 4.1 テーブルの扱い

**🟦 保全（violal・構造もリレーションも変更しない）**

- `competitor_prices` — `product_id → products` (CASCADE)。競合価格履歴。
- `benchmark_shops` — ベンチマーク店舗マスタ。**＋ `rakuten_shop_code` カラムを正式追加**（実装が参照しているがマイグレーション不足だったドリフトを解消）。
- `search_history` — `user_id → auth.users` / `matched_product_id → products`。検索履歴（ユーザー境界）。

**🟧 統合再設計**

- `products` — **単一テーブルに1本化**（両アプリに存在したため命名衝突を解消）。
  - 正準キー: `sku`（ec-sales の `internal_sku` を統一）
  - violal由来（保全）: `id, sku, name, jan, model, brand, my_price, cost_price, stock, is_monitored, sales_rank, last_checked_at, created_at, updated_at` ＋モール別監視カラム（`last_suggestion_level_yahoo/_rakuten`, `last_checked_at_yahoo/_rakuten` — ドリフトを正式化）
  - ec-sales由来（吸収）: `category_id → categories`, `attributes (JSONB)`
  - `my_price` と ec-sales の `base_price` は**同義（自社販売価格）として1本化**（`my_price` を採用）。
- `categories` — ec-sales由来。自己参照ツリー。`tenant_id` 除去。violal の旧 `category`(TEXT 単一カラム) は本テーブルに正規化移行し、`products.category_id` で参照する。

**🟩 移植（ec-salesから・`tenant_id` を除去して単一テナント化）**

- `orders` — `product_id → products`。受注明細。
- `daily_sales_summary` — `product_id`/`category_id` 参照。日次集計。
- `inventory` — `product_id → products`。在庫。
- `product_mall_mappings` — `product_id → products`。商品×モールID対応。
- `sale_events` — セールイベント共通マスタ（そのまま）。
- `forecasts` — 予測結果保存（`target_type/target_id`）。

**⬜ 廃止/不採用**

- `tenants`, `tenant_members` — 単一テナントにつき不要。
- `mall_connections` — モールAPIキーはviolal流の**環境変数管理に統一**（DB保存しない）。
- `demo_storage` — デモ専用につき廃止（localStorage同期も廃止）。

### 4.2 シナジーB の配線

`products.id` をハブに `competitor_prices`（競合価格）と `orders` / `daily_sales_summary`（売上実績）が結合可能。日次で結合・集計し、ML特徴量（競合最安値・自社価格との乖離率・競合数・価格変動）として供給する。

---

## 5. 画面・ナビ統合（A: UX一本化）

violal の `/dashboard` 配下に集約し、グループ化サイドバーで1製品として提供。

```
EC意思決定PF
├ 📊 概要 (/dashboard)                         ← 統合トップを新設
├ ▼ 価格競争力
│   🔍 競合価格監視 (/dashboard/price-monitor)  🟦保全
├ ▼ 販売分析
│   💰 売上分析 (/dashboard/sales)              🟩移植
│   📈 利益率 (/dashboard/profitability)        🟩移植
│   📦 在庫分析 (/dashboard/inventory)          🟩移植
├ ▼ 予測・AI
│   🔮 需要予測 (/dashboard/forecast)           🟪B反映
│   🧩 要因分析 (/dashboard/factors)            🟩移植
│   🤖 AIインサイト (/dashboard/insights)        🟩移植
├ ▼ データ
│   🏷️ 商品マスタ (/dashboard/products)         🟧統合(1本化)
│   ⬆️ データ取込 (/dashboard/upload)           🟩移植
└ ⚙️ 設定 (/dashboard/settings)                🟧統合
```

**画面衝突の解消:**

- `/dashboard/products`（両方にあり）→ 1画面に統合。1本化した `products` に対応し、監視状態＋売上/予測指標を1画面で表示。
- `/dashboard/settings`（両方にあり）→ 1画面に統合。
- `/dashboard`（概要）→ 競合価格アラート＋売上サマリ＋予測ハイライトを集約した統合トップを新設。
- `/`（ランディング）→ 社内利用のため violal の既存LPを最小調整で流用。

**認証:** violal の稼働中 Supabase 認証をそのまま使用。ec-sales 由来画面（認証バイパス中だった）に**認証ガードを付与**。ec-sales 側の `auth-bypass.ts` 相当の開発バイパス機構は統合時に削除。

---

## 6. データシナジーB の実装方式：DB経由バッチ特徴量

```
① 日次バッチ（Mac Studio cron）：violalの楽天/Yahoo取得ロジックを流用し競合価格を取得
        └─▶ competitor_prices に蓄積（products.id 紐付け）
② 特徴量生成：products.id ＋ 日付 で daily_sales_summary ＋ competitor_prices を結合
        └─▶ 競合最安値 / 自社価格との乖離率 / 競合数 / 価格変動 を算出
③ ML API（Mac Studio）が②を特徴量として学習・予測 → 予測精度向上
④ 値付け提案：既存の判定エンジン（violal suggestion-engine）× 需要予測（ML）を統合
        例「競合より高い × 需要予測↓ → 値下げを強く推奨」
```

- **前提作業:** violal は現在、競合価格をDB保存していない（`competitor_prices` は定義のみで未使用）。シナジーには時系列履歴が必要なため、「競合価格を日次でDB蓄積する処理」の追加が前提となる（violalの取得ロジック流用＝機能は崩さず活用）。
- **適用範囲:** 予測特徴量＋値付け提案の**両方を強化**。
- リアルタイムAPI連携／特徴量ストアは過剰・不安定のため不採用。

---

## 7. ML API 配置：Mac Studio M4 常駐

- **配置:** ec-sales の `ml-api/`（Python FastAPI）をそのまま移植し、社内 Mac Studio M4 で稼働。
- **常駐:** `launchd` でサービス化。OS起動時に自動立ち上げ、クラッシュ時に自動再起動。
- **公開:** **Cloudflare Tunnel** で安全公開（固定IP不要・TLS自動・ポート非公開のまま。CLAUDE.md の Cloudflare 方針と一致）。
- **認証:** Next.js → ML API は共有シークレット必須。環境変数 `ML_API_KEY`（共有シークレット）/ `ML_API_URL`（Tunnel URL）。ML API側でヘッダ検証。
- **モデル永続化:** 学習済みモデルをディスク保存し起動時ロード（調査で判明した「未学習なら毎回再学習で重い」弱点を解消。機能は崩さず高速化のみ）。
- **可用性:** launchd 自動起動＋簡単な死活監視まで。UPS/冗長化は今回スコープ外（社内利用）。
- **オフライン耐性:** Mac Studio停止/ネット断時は ec-sales 既存の「ML未接続→502＋オフライン表示」フォールバックで吸収。
- **疎結合:** 接続先は `ML_API_URL` の差し替えのみ。将来クラウド移行も容易。

---

## 8. リポジトリ構成・移行手順

### 8.1 リポジトリの扱い

- `violal_competitive_research` を母艦とし、**`marunishi-ec-platform` へ改名**。
- `ec-sales-forecasting-platform` は資産移植後アーカイブ。

### 8.2 ディレクトリ構成（src/ ルート）

```
marunishi-ec-platform/
├─ src/                         Next.js本体（violal由来）
│   ├─ app/(dashboard)/dashboard/
│   │     price-monitor/        🟦保全
│   │     sales/ profitability/ inventory/ forecast/ factors/ insights/ upload/  🟩移植
│   │     products/ settings/   🟧統合(1本化)
│   ├─ app/api/  competitor-prices(🟦保全) ＋ predict/analyze/ai/*(🟩移植・MLプロキシ)
│   ├─ lib/  providers(楽天Yahoo,🟦保全) suggestion-engine(🟦保全)
│   │        ＋ ml-api client / sales-data(🟩移植)   ※sync.ts(localStorage)は廃止
│   └─ ...
├─ ml-api/                      Python FastAPI（ec-salesから移植）→ Mac Studio常駐
├─ supabase/migrations/         統合スキーマ（保全＋移植＋products1本化＋ドリフト解消）
├─ scripts/                     競合価格 日次蓄積バッチ（Mac Studio cron）
└─ （poc/ Streamlit は移植しない＝旧リポジトリにarchiveのみ）
```

- violal のテンプレ残骸（`.claude/recipes/prompts`、プレースホルダーのままの `README/CLAUDE.md/DESIGN.md`）は統合時に整理・実態に合わせて書き直す。

### 8.3 移行手順（高レベル6ステップ／詳細は実装計画で）

1. **母艦準備** — violalリポジトリ整理、`marunishi-ec-platform` へ改名、テンプレ残骸整理。
2. **統合スキーマ** — マイグレーション作成（4テーブル保全＋移植テーブル＋`products`1本化＋ドリフト正式化）。両方ダミーのためデータ移行不要・クリーン再構築。
3. **ML API移植** — `ml-api/` 持込 → Mac Studio常駐（launchd / Cloudflare Tunnel / APIキー / モデル永続化）。
4. **フロント移植** — ec-sales画面/lib を `src/` へ → グループ化ナビ → 認証ガード付与 → `demo_storage`/localStorage依存をSupabaseに置換。
5. **シナジーB** — 競合価格日次蓄積バッチ＋ML特徴量結合＋値付け提案統合。
6. **検証** — 機能ごと動作確認・E2E。

---

## 9. セキュリティ考慮

- ML API は APIキー認証必須。Cloudflare Tunnel でポート非公開のまま TLS 公開。
- 楽天/Yahoo APIキー等のシークレットは環境変数管理（`.env.local` はリポジトリに含めない／Claude Codeで直接読まない＝CLAUDE.md準拠）。
- ec-sales 由来の開発用認証バイパス機構は削除。移植画面に認証ガードを付与。
- violal の `GET /api/competitor-prices`（調査で認証なしと判明）に認可を付与、または内部用途に限定。
- 既存DBドリフト（マイグレーション不足カラム）を正式化し、実DBとスキーマ定義を一致させる。

---

## 10. リスクと対応

| リスク | 対応 |
|---|---|
| ec-sales フロント10画面の移植量が大きい | 同テンプレ由来でコンポーネント構造が酷似 → 移植は機械的。実装計画でステップ分割。必要に応じ codex を活用。 |
| `demo_storage`/localStorage前提コードの置換漏れ | grepで依存箇所を洗い出し、Supabase読み書きへ機械的に置換。検証ステップで担保。 |
| ML が未学習だと毎回再学習で重い | モデルのディスク永続化＋起動時ロードで解消。 |
| 楽天/Yahoo API のレート制限 | 日次バッチ化＋violal既存のバックオフ/キャッシュ機構を流用。 |
| Mac Studio 停止で予測停止 | ec-sales既存のオフラインフォールバックで吸収。launchd自動再起動＋死活監視。 |
| `products` 1本化時のSKU体系差異 | violalのSKUプレフィックス依存ロジックを確認し、移行時にマッピングを明示。 |

---

## 11. 成功基準

- 1つのリポジトリ（`marunishi-ec-platform`）・1つのNext.jsアプリで、競合価格監視と販売分析/予測が**グループ化ナビで一体運用**できる。
- 競合価格が日次でDB蓄積され、需要予測の特徴量および値付け提案に**反映**されている。
- ML API が Mac Studio で常駐稼働し、APIキー認証付きで Next.js から呼べる。Mac Studio停止時もアプリは落ちない。
- violal の競合価格監視3テーブル＆認証は構造を**崩さず保全**されている。
- 単一テナント前提で、不要なマルチテナント機構を持たない。
- 主要機能の動作確認・E2E が通る。

---

## 12. 次のステップ

本設計書のユーザーレビュー後、`writing-plans` で詳細な実装計画（タスク分割・順序・検証ポイント）を作成する。
