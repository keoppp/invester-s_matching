# 商談台帳 — 投資家×ベンチャー マッチング運用システム

日本ベンチャー支援協会の投資家⇄ベンチャー マッチング業務を支援するWebシステムです。

## 構成

```
app/
├── (admin)/     管理コンソール（認証必須）→ /dashboard, /inbox, /proposals, /ledger, /sessions, /verification, /ventures, /investors
├── (venture)/   ベンチャー公開サイト（ログイン不要）→ /, /apply
└── (investor)/  投資家登録サイト（ログイン不要）→ /investor
```

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 環境変数の設定

`.env.local` を作成して以下を設定します：

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 3. Supabase セットアップ

Supabase プロジェクトを作成後、マイグレーションを実行：

```bash
# Supabase CLI を使用する場合
npx supabase db push --file supabase/migrations/001_initial.sql

# または Supabase ダッシュボードの SQL エディタで
# supabase/migrations/001_initial.sql の内容を実行
```

**Storage バケットの作成：**
Supabase ダッシュボード → Storage → 「venture-docs」バケットを作成（Public）

**管理者ユーザーの作成：**
Supabase ダッシュボード → Authentication → Users → 「Add User」でメールアドレスを登録

### 4. 開発サーバーの起動

```bash
npm run dev
```

| URL | 説明 |
|-----|------|
| http://localhost:3000/ | ベンチャー公開サイト（投資家ロスター＋申込） |
| http://localhost:3000/apply | 申込フォーム |
| http://localhost:3000/investor | 投資家プロフィール・日程登録 |
| http://localhost:3000/login | 管理者ログイン |
| http://localhost:3000/dashboard | 管理コンソール（要認証） |

## テスト

```bash
# ユニットテスト
npm run test

# ウォッチモード
npm run test:watch

# E2E テスト（Playwright）
npm run test:e2e
```

## デプロイ

Vercel + Supabase での運用を推奨します。

```bash
# Vercel CLI
npx vercel --prod
```

環境変数は Vercel ダッシュボードで設定してください。

## 開発フェーズ

| フェーズ | 内容 | 状態 |
|---------|------|------|
| Phase 0 | MVP：管理コンソール＋週間台帳＋手動マッチング | ✅ 実装済み |
| Phase 1 | 自動提案ループ＋リマインド自動化 | 🚧 未実装 |
| Phase 2 | Googleカレンダー/LINE/Zoom 連携 | 🚧 未実装 |
| Phase 3 | AI活用＋分析レポート | 🚧 未実装 |

## 技術スタック

- **フロントエンド**: Next.js 16 (App Router), TypeScript, Tailwind CSS v4
- **バックエンド/DB**: Supabase (PostgreSQL, Auth, Storage, RLS)
- **バリデーション**: Zod v4, React Hook Form
- **テスト**: Vitest, Playwright
- **ホスティング**: Vercel + Supabase
