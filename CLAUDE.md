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
