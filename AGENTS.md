# AGENTS.md

Puppeteer を使ったウェブサイトクローラーです。指定した URL を起点に同一ドメイン内のページを再帰的にクロールし、URL とページタイトルを CSV として書き出します。

## コマンド

```bash
npm start             # クローラーを実行（node crawler-with-progress.js）
npm install           # 依存パッケージをインストール
```

ESLint・Prettier・テストランナーは設定されていません。

## モジュールシステム

`package.json` に `"type": "module"` は設定されていません。すべての `.js` ファイルは **CommonJS** です。`import`/`export` ではなく `require`/`module.exports` を使用してください。

## プロジェクト構造

```
website-crawler/
├── crawler-with-progress.js   # メインスクリプト（唯一のエントリーポイント）
├── csv/                       # クロール結果CSV の出力先（自動生成）
├── package.json
└── README.md
```

## 主な設定項目（`crawler-with-progress.js` 先頭の定数）

| 定数 | 説明 | デフォルト |
|------|------|-----------|
| `START_URL` | クロール開始URL | ※要変更 |
| `ALLOWED_PATH` | クロール対象パス（空文字＝全体） | `''` |
| `EXCLUDED_PATHS` | 除外パス一覧（部分一致） | `[]` |
| `MAX_DEPTH` | 最大クロール深さ | `10` |
| `CONCURRENT_MODE` | 並列クロールのON/OFF | `true` |
| `BATCH_SIZE` | 並列処理数 | `5` |
| `MAX_PAGES` | クロール上限ページ数（0＝無制限） | `0` |
| `DELAY_MIN` | リクエスト間の最小待機時間（ms） | `1000` |
| `DELAY_MAX` | リクエスト間の最大待機時間（ms） | `3000` |
| `USER_AGENT` | クローラーのUser-Agent文字列 | `WebCrawler/1.0` |
| `PAGE_TIMEOUT` | ページ読み込みタイムアウト（ms） | `20000` |
| `BASIC_AUTH_USER` | Basic認証のユーザー名（不要なら空文字） | `''` |
| `BASIC_AUTH_PASS` | Basic認証のパスワード（不要なら空文字） | `''` |

## 出力

- 保存先: `csv/` ディレクトリ（存在しない場合は自動作成）
- ファイル名: `YYYYMMDD_ドメイン名.csv`
- 文字コード: UTF-8 BOM付き（Excel で開いても日本語が文字化けしない）
- カラム: `url`, `title`

## 主な依存ライブラリ

| パッケージ | 用途 |
|-----------|------|
| `puppeteer` | ブラウザ操作・ページクロール |
| `json2csv` | CSV 出力 |

## コーディング規約

- `require`/`module.exports` を使用（CommonJS）
- `var` は使用しない。`let`/`const` を使用してください。
- `==`/`!=` は使用しない。`===`/`!==` を使用してください。
- 不要な catch 引数は `_` で受け取る（例: `.catch(() => '')` または `catch (_) {}`）
