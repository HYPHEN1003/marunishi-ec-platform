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
