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
