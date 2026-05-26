# marunishi-ec-platform 統合設計書

- 作成日: 2026-05-19
- 改訂日: 2026-05-21（v2：Codex技術レビュー反映の全面改訂）
- ステータス: レビュー待ち（brainstorming v2 → 実装計画づくりへ）
- 母艦リポジトリ: `violal_competitive_research`（統合時に `marunishi-ec-platform` へ改名）
- 取り込み元: `ec-sales-forecasting-platform`（統合後アーカイブ）

---

## 改訂履歴

- **v1（2026-05-19）** — 初版。「ec-sales は完成形のアプリで、移植すれば動く」前提で記述。
- **v2（2026-05-21・本版）** — Codex レビューと実コード再検証で次の事実が判明し、前提を訂正：
  - ec-sales の **ML 予測機能は実データに非接続**（合成サンプルデータで学習・予測し、出力に `md5(target_id)` 係数と固定セールイベント倍率を後付け乗算）。**競合価格を入れる特徴量の口が存在しない**
  - ec-sales のフロント9画面は **localStorage / demo_storage 依存**で、DB スキーマと **データ契約が根本的に異なる**（CSVアップロードは `orders.product_id`(UUID) へ解決するパイプライン無し）
  - ec-sales の認証は **完全コメントアウト中**、`demo_storage` は **RLS全開放（anon read/write 可）**
  - violal の `SKU-Y*/SKU-R*` プレフィックスによるモール分岐コードは **シードに該当SKUが無く全分岐が空振り**（既存挙動が壊れたまま）
  - DB制約欠落多数：`forecasts.target_id` UUID と現UI/API が送る文字列ID("rakuten"等)が型不一致、`product_mall_mappings` 一意キーの単一テナント化後再定義漏れ、`categories` 整合制約欠落、`competitor_prices` の `benchmark_shops` 参照欠落、等
- **v2 で変わる主要事項**:
  1. 統合の中心を「**実データパイプライン構築**」に再定義（CSV→orders(product_id解決)→daily_sales_summary→ML特徴量）
  2. ML部分を「移植」→「**実データ接続＋競合価格特徴量の新規実装**」に変更
  3. `products` 統合方式を「単一テーブルに集約」→「**商品マスタ＋モール別出品の分離**（ec-sales型を採用）」に変更
  4. 移行順序を「**データ基盤 → 画面 → ML/シナジー**」に組み替え
  5. **セキュリティを必須タスクに格上げ**（ec-sales認証復活、ML API認証、demo_storage廃止）
- **v2 で変わらない事項（v1で承認済みを維持）**: 目的(A:UX一本化 / B:競合価格→予測シナジー)・スコープ外(他社展開なし)・統合方針(violal母艦)・単一テナント・グループ化ナビ・Mac Studio M4 + Cloudflare Tunnel + APIキー認証・リポジトリ名 `marunishi-ec-platform`・poc archive・テンプレ残骸整理。

---

## 1. 背景と目的

EC事業（ブランド品・アパレル）向けに、現在2つの独立アプリが存在する。

- **violal_competitive_research** — 競合価格監視ダッシュボード。自社商品 vs 楽天/Yahoo競合価格を横断検索し、信号機3段階＋値付けアクションを提案。単一テナント。**violalの楽天/Yahoo連携と価格判定エンジンは堅牢に動く（保全すべき本体）**。一方 `competitor_prices` テーブルは定義のみで書き込みコード未実装、`benchmark_shops.rakuten_shop_code` 等 DB ドリフトあり。
- **ec-sales-forecasting-platform** — マルチチャネル販売予測SaaS の**ガワ**（画面10枚＋ML APIの骨格は存在）。**ただし**:
  - フロントは localStorage / `demo_storage`（RLS全開放のJSON blob）で動く**デモ段階**
  - ML API は合成サンプルデータで予測し、結果に `md5(target_id)` 係数 ＋ 固定セールイベント倍率を乗算する**飾り段階**
  - 認証は丸ごとコメントアウト

**統合の目的（v1 から不変）:**

- **A: UX一本化** — 1つのダッシュボード/ナビで競合価格監視＋販売分析＋予測を扱える「EC意思決定プラットフォーム」にする。
- **B: データシナジー** — 競合価格データを需要予測モデルの特徴量に活用し、予測精度と値付け提案を強化する。

**スコープ外（YAGNI・v1 から不変）:**

- 他社展開・マルチテナントSaaS化 → **単一テナント前提**で簡素化
- poc/（Streamlit）の移植 → 不要（archiveのみ）

**v2 で改めて整理した前提:**

- 「**両アプリともダミーデータ・本番未稼働で、失う実データは無い**」は事実だが、これは **「データ移行リスクがゼロ」を意味しない**。ec-sales の9画面が DB と異なるデータ契約（localStorage 上の `product_sku` 文字列ベース vs DB `orders.product_id` UUID）で書かれており、**画面ごとの read/write 契約再構築が必要**。「grep置換で済む」前提は撤回する。
- **「ec-sales を移植すれば動く」は誤り**。中身の配管（実データ接続）は新規構築になる。

---

## 2. 統合方針：violal を母艦（v1 から不変）

violal_competitive_research を土台にし、ec-sales の**画面構造（10画面のUI実装）と ML APIの骨格**を取り込み、**配管（実データパイプライン）は新規構築する**。

**理由（v2 で再整理）:**

- 守るべき本体 = violal の **楽天/Yahoo 連携・価格判定エンジン・本番認証ガード** → 保全。
- ec-sales 側は実DB稼働がなく、失うDB資産が無い。**画面のUI と ML APIのコード骨格**は移植価値があるが、**完成したデータパイプライン・完成したML予測**は存在しないので新規に作る。
- 単一テナント要件と violal の前提が最初から一致。
- ML API は別プロセス＝疎結合で取り込めるが、**「動くML」にするには実データ接続が必須**。
- 両者は同テンプレ由来で UI コンポーネント構造が酷似 → 画面移植は機械的に進む（コードコピー＋データソース差し替え）。

---

## 3. 全体アーキテクチャ（v1 から構造不変）

```
[ブラウザ]
   │
   ▼
[Next.js アプリ（violal母艦 / Vercel）]
   ├─ 競合価格監視（violalから保全）
   ├─ 売上/利益/在庫/予測/要因/AIインサイト（ec-salesからUI移植＋実DB接続新規）
   ├─ Supabase認証（violalのものを使用・移植画面に認証ガード付与）
   ├──▶ [Supabase(PostgreSQL)] 統合スキーマ（読み書き）
   └──HTTPS ＋ APIキー(ML_API_KEY)──▶ [Cloudflare Tunnel]
                                          │
                                          ▼
                            [Mac Studio M4（社内）]
                            ├─ FastAPI ML API（XGBoost/LightGBM/CatBoost(+TimesFM任意)）
                            ├─ launchd 常駐（自動起動/自動再起動）
                            ├─ 学習済みモデルをディスク永続化（各MLライブラリのネイティブ形式）
                            ├─ ★ 学習・予測の入力は Supabase 実データ（v2変更点）
                            └─ 日次cron：競合価格取得→Supabase competitor_prices蓄積

※ Mac Studio停止/ネット断時 → 予測機能はオフライン表示で吸収（アプリは落ちない）
```

---

## 4. データベース統合設計（v2 大幅改訂）

DB: Supabase(PostgreSQL)。ORM不使用（supabase-js直）。単一テナント。

### 4.1 v2 の主要変更：`products` は「商品マスタ + モール別出品」の分離型を採用

v1 では「単一テーブルに集約」としたが、Codex レビューと実コード再検証の結果、**ec-sales 側の分離型スキーマが既に正しい設計**であり、violal のフラット型に寄せるのは退化。**ec-sales 型に寄せる**:

- **`products`（商品マスタ）** — 1商品=1行
  - `id` UUID PK
  - `internal_sku` TEXT UNIQUE（社内SKU。violal の旧 `sku` はこちらに移行・SKU-Y/Rプレフィックス運用は廃止）
  - `name`, `brand`, `jan`, `model`, `category_id → categories`, `attributes` JSONB
  - `my_price`（自社販売価格・v1 の `base_price` と同義として 1 本化）
  - `cost_price`, `is_active`, `is_monitored`, `sales_rank`, `last_checked_at`, モール別監視カラム（`last_suggestion_level_yahoo/_rakuten` 等のドリフト正式化）
  - `created_at`, `updated_at`
- **`product_mall_mappings`（モール別出品情報）** — 1商品×モール=1行
  - `id` UUID PK
  - `product_id → products` (CASCADE)
  - `mall_type` CHECK ∈ {rakuten, yahoo, qoo10, own_ec}
  - `mall_product_id` TEXT（モール内商品ID）, `mall_sku` TEXT
  - **UNIQUE(mall_type, mall_product_id)** ← v2 で明示（tenant_id 除去後の再定義）

### 4.2 テーブル一覧

**🟦 保全（violal由来・実装機能を崩さない）**

- `competitor_prices` — `product_id → products` (CASCADE) ＋ **`benchmark_shop_id → benchmark_shops` を新規追加**（v2: Codex指摘#3d 反映）。`shop_name` 文字列のみだった重複判定を強化。書き込み処理は新規実装（v1 まで未実装）。
- `benchmark_shops` — **`rakuten_shop_code` カラムを正式追加**（ドリフト解消）。
- `search_history` — `user_id → auth.users` / `matched_product_id → products`。検索履歴（ユーザー境界）。

**🟧 統合再設計（v2 で方針変更）**

- `products` ＋ `product_mall_mappings` の **分離型**（§4.1 のとおり）。violalの旧 `sku`(UNIQUE) 単一構造から、ec-sales 型の分離構造へ移行。
- `categories` — ec-sales由来。自己参照ツリー。`tenant_id` 除去。**v2 追加: 同一親内の同名禁止 UNIQUE(parent_id, name)、`level CHECK >= 0` と level整合トリガー**。
- `forecasts` — **v2 で `target_id` を多相参照に再設計**。Codex指摘#3a:「現UI/API は `target_id="rakuten"`(文字列) を送るが元スキーマは UUID」型不一致を解消するため:
  - `target_type` CHECK ∈ {total, channel, category, product}
  - `target_ref` TEXT — channel/total 用（"rakuten"/"yahoo"/"qoo10"/"own_ec"/"total"）
  - `target_uuid` UUID — category/product 用（`categories.id` または `products.id`）
  - チェック制約: target_type に応じて適切な側のみ NOT NULL
  - インデックス: (target_type, target_ref) と (target_type, target_uuid)

**🟩 移植（ec-sales由来・単一テナント化）**

- `orders` — `product_id → products`。受注明細。**v2 追記: `product_sku`/`product_name` 文字列を `orders.product_id` UUID に解決する取込パイプライン（§5）が前提**。
- `daily_sales_summary` — `product_id`/`category_id` 参照。日次集計（ML学習データの主体）。
- `inventory` — `product_id → products`。在庫。
- `sale_events` — セールイベント共通マスタ。
- `product_mall_mappings` — §4.1 で再設計済み。

**⬜ 廃止/不採用**

- `tenants`, `tenant_members` — 単一テナントにつき不要。
- `mall_connections` — モールAPIキーはviolal流の環境変数管理に統一（DB保存しない）。
- **`demo_storage` — v2 で必ず廃止**（RLS `USING(true) WITH CHECK(true)` で anon 全read/write 可、セキュリティ上危険）。

---

## 5. データパイプライン（v2 新規セクション・統合の中心）

**統合プロジェクトの土台。これが無いと画面もMLも動かない**。

### 5.1 売上データの取り込み（CSV → orders）

```
ユーザーがCSVアップロード (/dashboard/upload)
  └─▶ Next.js Route Handler / Server Action（v2新規）
        ├─ パース（既存csv-parser.ts流用 — product_sku, product_name は維持）
        ├─ 商品マスタ解決：
        │    1. internal_sku（= 旧SKU）で products から検索 → ヒットすれば product_id 取得
        │    2. ヒットしなければ name + brand 等で類似度マッチ（曖昧候補をUI提示）
        │    3. ヒットしなければ products に新規作成（is_active=true）
        ├─ orders へ INSERT（product_id 解決済み、quantity, unit_price, ordered_at, mall_type, ...）
        └─ daily_sales_summary を product_id ＋ date ＋ mall_type で UPSERT
```

- v1 で前提とした「localStorage同期(`sync.ts`)」と `demo_storage` は **廃止**。
- 既存の `csv-parser.ts` のパース部分は流用、保存先だけ Supabase に切替。
- 商品マスタ解決の曖昧候補UIが小規模に必要（最初のCSV取込時に商品マスタが空のため）。

### 5.2 競合価格の日次蓄積（楽天/Yahoo → competitor_prices）

```
Mac Studio cron（日次）
  └─▶ violal の rakuten/yahoo provider を流用して競合価格を取得
        └─▶ competitor_prices に INSERT
              (product_id, benchmark_shop_id, mall, price, shipping_fee, effective_price, fetched_at)
```

- v1 で「シナジーには時系列履歴が必要」と書いたが、**現状 violal は書き込みコードが無い**ので、ここを新規実装するのが前提作業。
- `benchmark_shop_id` 紐付けで時系列重複の判定を強化（同一店舗の値動きを追跡）。

### 5.3 ML特徴量生成（実データから・v2 新規実装）

```
ML学習・予測時：
  daily_sales_summary（売上）＋ competitor_prices（競合価格）を product_id ＋ date で結合
    ├─ 売上ベース特徴量：ラグ/ローリング/トレンド（既存 feature_engineering 流用）
    ├─ カレンダー特徴量：曜日/祝日/月末/GW/お盆/年末年始（既存流用）
    ├─ セールイベントフラグ：楽天SS/マラソン/Qoo10メガ割/PayPay祭（既存流用）
    └─ ★競合価格特徴量（v2 新規追加）：
        - 競合最安値 / 自社価格との乖離率 / 競合数 / 価格変動（7日ローリング）
```

---

## 6. ML設計（v2 大幅改訂）

### 6.1 v2 の方針

ec-sales `ml-api/` の **モデルクラス（LightGBM/CatBoost/XGBoost/TimesFM）と特徴量基盤は移植**するが、**入力データ・出力後処理は実態に合わせて作り直す**。

### 6.2 改訂内容

| 項目 | v1（誤り） | v2（実態に合わせる） |
|---|---|---|
| 学習データ | "ec-salesのML APIをそのまま移植" | **Supabase `daily_sales_summary` から実データを読む**（`ensemble.py.train(df)` に実データを渡す）。サンプル合成データ自動生成は dev 限定オプションへ |
| 予測入力 | （v1未明記） | **学習データの最新行から将来 horizon 日分を生成**（実データベース） |
| 特徴量 | カレンダー/ラグ/セール（既存のまま） | **競合価格特徴量を追加**（§5.3）。`feature_engineering.create_features` の `df` に price 列を渡せるよう拡張 |
| 出力後処理 | （v1未指摘） | 現行の `_target_scale(target_id) = 0.7〜1.5 × md5ハッシュ` と固定 `SALE_EVENTS` 倍率乗算は **撤去 or 段階縮小**。固定SALE_EVENTSは特徴量フラグとして残し、係数は学習でモデルに任せる。`_weekly_pattern` のチャネル別曜日係数も同様（特徴量として渡す）。 |
| target | （v1未明記） | `target_type` に応じて `daily_sales_summary` を集計し（total: 全集計／channel: mall_type別／category: category_id別／product: product_id別）、その時系列で学習・予測 |
| モデル永続化 | 起動時ロード | 各MLライブラリのネイティブ形式でディスク保存（LightGBM `Booster.save_model` テキスト形式、XGBoost `save_model` JSON形式、CatBoost `save_model(format='cbm')`）。pickle は使わない（任意コード実行リスク回避）。起動時に `load_model` でロード |
| API認証 | v1記載済み | **実装する**（現コードに無いので新規）。FastAPI 依存性注入で `X-API-Key` ヘッダ検証、Next.js 側 `ml-api.ts` の全 fetch に APIキーヘッダ送信 |
| 多相target保存 | （v1未明記） | 予測結果を `forecasts` に保存する際、§4.2 の多相参照（`target_ref` / `target_uuid`）で書き分け |

### 6.3 v2 の正直な見積もり

- ML 部分は **「移植」ではなく「実データへの接続改修」+「価格特徴量の新規追加」+「ヒューリスティック後処理の整理」**。
- 「動く予測」になるための学習データは、最初は手元のサンプルCSVから始まり、運用と共に蓄積される（コールドスタート問題は TimesFM のゼロショット or 指数平滑フォールバックで吸収）。
- 「予測精度向上」をいきなり目標にせず、第1マイルストーンは「**実データで学習・予測のパイプラインが通る**」「**競合価格特徴量が SHAP に現れる**」とする。

---

## 7. 画面・ナビ統合（v1 から構造不変・データソースは実DBへ）

violal の `/dashboard` 配下に集約、グループ化サイドバー（v1 §5 と同じ）。

```
EC意思決定PF
├ 📊 概要 (/dashboard)                         ← 統合トップを新設
├ ▼ 価格競争力
│   🔍 競合価格監視 (/dashboard/price-monitor)  🟦保全（violal）
├ ▼ 販売分析
│   💰 売上分析 (/dashboard/sales)              🟩UI移植＋実DB接続新規
│   📈 利益率 (/dashboard/profitability)        🟩UI移植＋実DB接続新規
│   📦 在庫分析 (/dashboard/inventory)          🟩UI移植＋実DB接続新規
├ ▼ 予測・AI
│   🔮 需要予測 (/dashboard/forecast)           🟪B反映（実データML）
│   🧩 要因分析 (/dashboard/factors)            🟩UI移植＋実DB接続新規
│   🤖 AIインサイト (/dashboard/insights)        🟩UI移植＋実DB接続新規
├ ▼ データ
│   🏷️ 商品マスタ (/dashboard/products)         🟧統合（商品マスタ+モール出品）
│   ⬆️ データ取込 (/dashboard/upload)           🟩UI移植＋CSV→DB新規（§5.1）
└ ⚙️ 設定 (/dashboard/settings)                🟧統合
```

**v2 強調点:** 「UI移植」と「実DB接続」は別の作業。9画面で `getSalesData()`(localStorage) / `tenant_id:"demo"` ハードコードを Supabase クエリに置き換える **画面別 data contract 再構築**が発生。grep置換では完了しない。

**認証:** violal の本番認証ガードを使用。ec-sales 由来画面（認証コメントアウト中）には **認証ガードを必ず付与**。ec-sales の `auth-bypass.ts` 相当は削除。violal の auth-bypass は本番二重ガード済みのため維持可（ただし dev 限定であることを明示）。

---

## 8. データシナジーB（v2 改訂・成立条件を明示）

§5.2 ＋ §5.3 ＋ §6.2 が揃って初めて成立する。v1 の「ec-salesのMLをそのまま移植してDB経由バッチで繋ぐ」では不成立（特徴量の口が無く後処理がヒューリスティック）。

**B の段階的成功基準（v2 新規）:**

1. **第1段階**: 競合価格が `competitor_prices` に欠損少なく日次蓄積される（実装＋検証）
2. **第2段階**: ML 学習データに価格特徴量が組み込まれ、SHAP 上で価格関連特徴量が表示される（接続成功）
3. **第3段階**: 値付け提案 = 既存判定エンジン(violal `suggestion-engine`) × ML予測 の統合ロジックが動作

「予測精度向上」は第3段階以降の継続的改善目標（学習データ蓄積に依存）。

---

## 9. ML API 配置：Mac Studio M4 常駐（v1 から不変＋認証実装明示）

- **配置:** ec-sales `ml-api/` を移植し、社内 Mac Studio M4 で稼働。
- **常駐:** `launchd` でサービス化。OS起動時自動立ち上げ・クラッシュ自動再起動。
- **公開:** **Cloudflare Tunnel**（固定IP不要・TLS自動・ポート非公開）。
- **認証（v2 で実装必須を明示）:** 共有シークレット必須。環境変数 `ML_API_KEY` / `ML_API_URL`。
  - **FastAPI 側に APIキー検証実装が必要**（現状無い）。`/predict`, `/analyze/factors`, **特に `/model/retrain`**（無認証だと外部から再学習トリガー可能） に必須。
  - **Next.js `ml-api.ts` の全 fetch に `X-API-Key` ヘッダ送信実装が必要**（現状無い）。
- **モデル永続化:** 各MLライブラリのネイティブ保存形式（LightGBM の `save_model`/`load_model`、XGBoost の `save_model` JSON 形式、CatBoost の `cbm` 形式）でディスク保存・起動時ロード。pickle は使わない（任意コード実行リスク回避）。
- **可用性:** launchd 自動起動＋簡単な死活監視まで。UPS/冗長化は今回スコープ外。
- **Apple Silicon 動作確認:** `lightgbm`, `xgboost`, `catboost`, `shap` の wheel が arm64 で利用可能か事前検証（一般に問題ないが念のため）。TimesFM はオプション扱い。
- **疎結合:** `ML_API_URL` 差し替えのみで将来クラウド移行可能。

---

## 10. セキュリティ整理（v2 で必須タスクに格上げ）

| 対象 | 現状 | v2 対応 |
|---|---|---|
| ec-sales `(dashboard)/layout.tsx` | 認証が完全コメントアウト・`user={email:"demo@example.com"}`ハードコード | **コメントアウト解除・Supabase 認証チェック復活**。移植先（violal母艦）の `/dashboard` 配下に認証ガード必須 |
| ec-sales `demo_storage` テーブル | RLS全開放（anon read/write）、`sync.ts` が anon キーで全書込 | **テーブル廃止**。代替なし（実DBに置換） |
| ec-sales ML API 全エンドポイント | APIキー認証なし、`/model/retrain` も無認証 | **APIキー認証実装（必須）**。FastAPI 依存性で `X-API-Key` 検証 |
| Next.js `ml-api.ts` 全 fetch | ヘッダ送信なし | **APIキーヘッダ送信実装** |
| violal `GET /api/competitor-prices` | 無認証（外部から叩け、楽天/Yahoo API 踏み台リスク） | **認証付与 or 内部限定 or 廃止して Server Actions のみに統一** |
| violal Server Action `searchCompetitors` | `auth.getUser()` は呼ぶが結果をガードに使わず未認証でも実行可 | **未認証時の早期 return（401相当）に修正** |
| violal `auth-bypass.ts` | 本番二重ガード済み（`NODE_ENV !== "production" && NEXT_PUBLIC_AUTH_BYPASS==="true"`） | **dev 限定であることを CLAUDE.md とコメントで明示**。統合後も維持可 |
| シークレット管理 | 環境変数前提 | 同左。`.env.local` 直読禁止（CLAUDE.md準拠）、Vercel Env管理 |

---

## 11. リポジトリ構成・移行手順（v2 で順序入れ替え）

### 11.1 リポジトリ・ディレクトリ（v1 から不変）

- `violal_competitive_research` を母艦とし `marunishi-ec-platform` へ改名。`ec-sales-forecasting-platform` はアーカイブ。
- ディレクトリ構成は v1 §8.2 と同じ（src/ ルート、ml-api/、supabase/migrations/、scripts/、poc/ は移植せず）。
- violal のテンプレ残骸（`.claude/recipes/prompts`、プレースホルダーの `README/CLAUDE.md/DESIGN.md`）を整理し、`marunishi-ec-platform` の実態に書き直す。

### 11.2 v2 移行手順（10ステップ／詳細は実装計画で）

```
Step 1. 母艦準備
   - violalリポジトリ整理、marunishi-ec-platform へ改名
   - テンプレ残骸整理、README/CLAUDE.md/DESIGN.md を実態に書き直し

Step 2. 統合スキーマ（ドメインモデル確定）★最優先
   - products + product_mall_mappings 分離型を定義
   - categories（同名禁止UNIQUE、level整合）
   - forecasts（target_type/target_ref/target_uuid 多相設計）
   - competitor_prices（benchmark_shop_id FK追加）、benchmark_shops（rakuten_shop_code追加）
   - tenants/tenant_members/mall_connections/demo_storage 廃止
   - マイグレーション作成、クリーン再構築

Step 3. データパイプライン構築（実データの通り道）★最重要
   - CSV取込 → orders（product_id 解決ロジック + 曖昧候補UI）
   - daily_sales_summary 集計バッチ
   - localStorage/demo_storage 依存コードを Supabase クエリに置換
   - 9画面の data contract を SalesOrder(localStorage) → DB(orders)へ再構築

Step 4. セキュリティ整備
   - ec-sales 認証コメントアウト解除、移植画面に認証ガード付与
   - demo_storage テーブル DROP
   - GET /api/competitor-prices 認証付与
   - Server Action searchCompetitors の認証ガード修正

Step 5. 画面・ナビ統合
   - violal の /dashboard 配下にec-sales画面UIを移植
   - グループ化サイドバー実装
   - 商品マスタ/設定の1画面統合
   - 概要画面（統合トップ）新設

Step 6. 競合価格 日次蓄積バッチ
   - Mac Studio cron で楽天/Yahoo 価格取得 → competitor_prices INSERT
   - benchmark_shop_id 紐付け

Step 7. ML API 改修（実データ接続＋競合価格特徴量）
   - ensemble.py: 学習データを daily_sales_summary に差し替え
   - feature_engineering.py: 競合価格特徴量を追加（最安値/乖離率/競合数/変動）
   - forecast_service.py: md5ハッシュ後処理を撤去、固定SALE_EVENTSは特徴量フラグへ
   - target_type別の集計ロジック
   - モデルのディスク永続化（ネイティブ保存形式）、起動時ロード
   - APIキー認証実装

Step 8. ML API デプロイ（Mac Studio常駐）
   - launchd 設定（自動起動・再起動）
   - Cloudflare Tunnel セットアップ
   - Apple Silicon での依存ライブラリ動作確認
   - Next.js → ML API の接続（ML_API_URL/KEY、ヘッダ送信実装）

Step 9. 値付け提案の統合
   - violal suggestion-engine × ML予測の統合ロジック
   - 例「競合より高い × 需要予測↓ → 値下げ強推奨」

Step 10. 検証
   - 機能ごとの動作確認、E2E
   - 「実データが流れる」「競合価格特徴量がSHAPに出る」「予測結果が forecasts に多相保存される」を成功基準として確認
```

---

## 12. リスクと対応（v2 更新）

| リスク | 対応 |
|---|---|
| 9画面の data contract 再構築量が大きい | 画面ごとに read/write 契約を先に定義し（spec の付録 or 実装計画に）、機械的に置換。同テンプレ由来でコンポーネント構造が酷似する利点を活用。必要に応じ codex 活用。 |
| 商品マスタ解決ロジック（CSV → product_id）の精度 | 第1段階は `internal_sku` 完全一致のみ採用、曖昧候補はUI提示で人手判断。運用しながら自動マッチ精度を上げる。 |
| 学習データ量不足（コールドスタート） | TimesFM のゼロショット予測 or 指数平滑フォールバックで吸収。第1段階の成功基準は「パイプラインが通る」とし、精度は段階目標化。 |
| `forecasts.target_id` 多相参照の複雑さ | spec §4.2 で明示。SQL レベルで CHECK 制約により誤投入を防ぐ。 |
| Apple Silicon での ML 依存ライブラリ | wheel 可用性を事前検証（lightgbm/xgboost/catboost/shap は概ね問題なし）。TimesFM はオプション扱いに後退してよい。 |
| Mac Studio 停止で予測停止 | 既存オフラインフォールバックで吸収（UX対応であり SLA保証ではない点を明示）。launchd 自動再起動＋簡単な死活監視。 |
| ML API 無認証で外部から再学習トリガーされる | Step 7-8 で APIキー認証実装が完了するまで Cloudflare Tunnel 公開しない（順序厳守）。 |
| violal の壊れたコード（SKU-Y/Rプレフィックス分岐、benchmark_shops の rakuten_shop_code ドリフト） | Step 2 のスキーマ確定で正式化＋廃止すべきコードを実装計画で明示。 |

---

## 13. 成功基準（v2 更新）

- **データ基盤**: 実データがCSV→ `orders`(product_id解決済み) → `daily_sales_summary` → ML 入力まで通る。`demo_storage`/localStorage が無くなる。
- **UI**: 1リポジトリ `marunishi-ec-platform`・1Next.jsアプリで、競合価格監視と販売分析/予測がグループ化ナビで一体運用できる。
- **シナジーB**: 競合価格が日次蓄積され、ML 特徴量として組み込まれ、SHAP上で価格関連特徴量が観測できる。値付け提案が「判定エンジン × 予測」で統合される。
- **ML**: Mac Studio で常駐稼働、APIキー認証で Next.js から呼べる、モデルがディスク永続化される、停止時もアプリは落ちない。
- **セキュリティ**: ec-sales由来画面に認証ガード、`demo_storage` 廃止、ML API・`/api/competitor-prices` に認証あり。
- **保全**: violal の楽天/Yahoo連携と価格判定エンジンは構造を崩さず保全。
- **検証**: 主要機能の動作確認・E2E が通る。

---

## 14. 次のステップ

本設計書 v2 のユーザーレビュー後、`writing-plans` で詳細な実装計画（Step 1〜10のタスク分割・順序・各ステップの検証ポイント・並列可能性）を作成する。

実装計画では特に：

- 各 Step の **入力（前提が満たされた状態）/ 出力（成果物）/ 検証方法** を明示
- Step 3（データパイプライン）と Step 4（セキュリティ）は **並列可能**で他の前提となるため最優先
- Step 7（ML改修）は Step 2,3,6 の完了が前提
- 「動く最小単位」を都度確認できるように、Step ごとに E2E スモークを挟む

を方針とする。
