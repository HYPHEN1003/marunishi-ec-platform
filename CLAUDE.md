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

### Supabase ローカル開発（Docker必須）
```bash
cd src
npm run db:start           # ローカルSupabase起動
npm run db:stop            # ローカルSupabase停止
npm run db:reset           # DB リセット＆マイグレーション＆シード適用
npm run db:diff            # ローカルDBの差分からマイグレーション生成
npm run db:migration:new   # 空のマイグレーションファイル作成
npm run db:push            # リモートDBにマイグレーション適用
npm run db:types           # DBスキーマからTypeScript型を自動生成
```

</important>

<important if="you are committing, creating branches, creating PR, or deploying">

## 開発習慣ルール
- mainに直接pushしない → feature branchを使う
- Preview URLを必ず確認してからマージ
- 2-3機能ごとにリファクタリングタイムを取る
- 技術的判断は理由をドキュメントに残す

</important>

<important if="you are marking a task as complete or claiming work is done">

## 完了前の検証
- 「動くことを証明」してからタスク完了
- Lighthouse 90+を出荷基準とする
- 「シニアエンジニアがレビューしてOKを出すか？」を自問

## ミスからの学習
- 修正指示を受けたら tasks/lessons.md にパターンを記録
- セッション開始時にlessons.mdを確認

## セッション引き継ぎ（HANDOFF.md）
- **セッション終了前に必ず `HANDOFF.md` を更新する**
  - テンプレート: `docs/templates/HANDOFF.md`
  - 記録内容: どこまでやったか / 何を試したか（失敗含む） / 次に何をすべきか / 検証基準
- **次セッション開始時は最初に `HANDOFF.md` を読む**
  - 「設計意図の消失」「コンテキスト汚染」を防ぐため
  - lessons.md と併せて確認
- HANDOFF.md はプロジェクトルートに配置し、git管理対象とする

</important>

<important if="you are implementing any user-facing page or component">

## UI実装チェック
- 空状態・エラー状態・ローディング状態を必ず実装する

</important>


<important if="you mention adopting a new tool, library, or external service">

## 新規ツール導入の判断フロー
1. **自作禁止リスト 17 項目**に該当するカテゴリか確認
2. 該当する場合は **既定の選択肢（Supabase / Stripe / Sentry 等）を優先提案**
3. 既定外を選ぶ理由が必要な場合は `docs/decisions/` に ADR で記録
4. **引き算の原則**: 「**今週の売上に直結するか?**」を問う
5. 導入が決まったら案件向け ADR またはプロジェクト記録に追加

</important>
