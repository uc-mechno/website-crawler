# Website Crawler プロジェクト用 コンテキストファイル

## ■ プロジェクト概要

指定したURLを起点に同一ドメイン内のページをクロールし、URLとタイトルをCSV形式で保存するNode.jsツールです。

---

## ■ 技術スタック

- **Node.js**（CommonJS: `require`/`module.exports`）
- **Puppeteer**（ブラウザベースクロール）
- **json2csv**（CSV出力）
- 実行コマンド：`npm start`（`node crawler-with-progress.js`）

---

## ■ ディレクトリ構成

```
/
├── crawler-with-progress.js  # メインスクリプト（唯一のエントリーポイント）
├── package.json
├── package-lock.json
├── README.md
├── AGENTS.md
├── .github/
│   └── copilot-instructions.md
└── csv/                      # クロール結果CSVの出力先（自動生成）
```

---

## ■ メインスクリプトの設定項目

`crawler-with-progress.js` 冒頭の設定部分で以下を変更する：

| 定数 | 説明 | デフォルト |
|------|------|-----------|
| `START_URL` | クロール開始URL | ※要変更 |
| `ALLOWED_PATH` | クロール対象のパス（空文字＝全体） | `''` |
| `EXCLUDED_PATHS` | 除外するパスの一覧（部分一致） | `[]` |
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

---

## ■ CSV出力仕様

- 出力先：`csv/` ディレクトリ（存在しない場合は自動作成）
- ファイル名：`YYYYMMDD_ドメイン_パス.csv`
- 文字コード：UTF-8 BOM付き（Excelで開いても日本語が文字化けしない）
- フィールド：`url`, `title`

---

## ■ コーディング規約

- `require`/`module.exports` を使用（CommonJS）。`import`/`export` は使用しない
- `var` は使用しない。`let`/`const` を使用すること
- `==`/`!=` は使用しない。`===`/`!==` を使用すること
- 不要な catch 引数は `_` で受け取る（例: `.catch(() => '')` または `catch (_) {}`）

---

## ■ 実装原則

- メインスクリプトはルートの `crawler-with-progress.js` のみ
- CSV出力は必ず `csv/` ディレクトリへ
- 設定変更は冒頭の定数部分のみで完結させる
- 不要な外部依存を増やさない

---

## ■ ドキュメント自動更新ルール

`crawler-with-progress.js` を変更した際、以下のいずれかに該当する場合は **`README.md` と本ファイル（`copilot-instructions.md`）の両方を必ず更新すること**。

### 更新が必要な変更の判断基準

| 変更内容 | 更新対象の具体例 |
|----------|----------------|
| 関数のシグネチャ（引数・戻り値）が変わった | 主要関数の引数追加・削除・型変更 |
| CSV のファイル名形式・列構成が変わった | ファイル名パターン、`fields` の追加・削除・順序変更 |
| 設定定数の追加・削除・既定値変更があった | `START_URL`, `MAX_DEPTH`, `BATCH_SIZE` 等の定数変化 |
| 処理フロー（逐次/並列・ディレイ・リトライ等）が変わった | `CONCURRENT_MODE` の仕様変更、リトライロジックの追加等 |
| ディレクトリ構成が変わった | 新ディレクトリの追加、出力先の変更等 |

### 更新手順

1. `crawler-with-progress.js` の変更内容を確認する
2. 上記判断基準に照らして更新要否を判定する
3. 該当する場合は `README.md` の該当セクション（設定項目表・特徴・使いかた等）を実態に合わせて修正する
4. 同じく本ファイル（`copilot-instructions.md`）の該当セクション（メインスクリプトの設定項目・CSV出力仕様・ディレクトリ構成等）を修正する
5. 両ファイルの内容が `crawler-with-progress.js` の実装と一致していることを確認する
