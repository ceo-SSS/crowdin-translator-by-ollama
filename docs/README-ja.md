# Ollama を使用した Crowdin 翻訳ツール

ローカルの Ollama モデルを使用して、Crowdin のソース文字列を翻訳する、小さなウェブツール。Node.js で動作し、静的な UI を提供します。

## 前提条件

- Node.js 18 以降
- ローカルで Ollama が実行されている（デフォルト URL: `http://localhost:11434`）
- Crowdin のパーソナルアクセストークンで、`project.source.string` (読み取り) および `project.translation` (読み取り/書き込み) のスコープが設定されている

## インストール

### 1. アップデートツールをダウンロード

空のフォルダを作成し、次のコマンドを使用して `start.js` をそのフォルダにダウンロードしてください:

```bash
mkdir crowdin-translator-by-ollama
cd crowdin-translator-by-ollama
curl -L -o start.js https://raw.githubusercontent.com/ceo-SSS/crowdin-translator-by-ollama/main/start.js
```

### 2. アップデートツールを実行

```bash
node start.js
```

アップデートツールはアプリケーションを同じフォルダにダウンロードし、config.jsonとsecret.keyを保持します。

### 3. Ollama を設定

```bash
# Ollama を起動
ollama serve

# 翻訳モデルをプル（推奨）
ollama pull translategemma:4b
```

### 4. アプリケーションを設定


UI の **設定** パネルからも設定をすべて変更できます。主なフィールドは以下のとおりです:

| フィールド | 説明 | デフォルト |
|---|---|---|
| `crowdinTokenEnc` | AES-256-GCM で暗号化された Crowdin トークン（UI から設定） | — |
| `ollamaUrl` | Ollama サーバー URL | `http://localhost:11434` |
| `model` | Ollama モデル名 | `translategemma:4b` |
| `targetLang` | Crowdin 言語コード | `tr` |

### 5. サーバーを開始

```bash
node start.js
# または Windows の場合:
start.bat
```

### 6. UI を開く

**http://127.0.0.1:3000** を開きます。サーバーは開始時にローカル URL を出力します。LAN URL も表示するには、`HOST=0.0.0.0` を設定してください。

## 使用方法

1. サイドバーからプロジェクトを選択します。
2. プロジェクトが選択されると、モードタブとページネーションが表示されます。
3. 未翻訳、未承認、すべてというモードで、および検索テキストで文字列をフィルタリングします。
4. 表示されている文字列または単一の文字列を翻訳します。結果はレビューキューに送信されます。
5. レビューページから Crowdin に承認された翻訳を書き込みます。

## 更新

新しいコミットをチェックするために、再度アップデートツールを実行します:

```bash
node start.js
```

アップデートツールは、コミット ID を比較し、何も変更がない場合はダウンロードをスキップします。`config.json` と `secret.key` は保持されます。

## 注意事項

- Crowdin は書き込み専用です: 既存の翻訳は上書きされません。他の人がすでに文字列を翻訳している場合は、409 競合が表示されます。
- トークンは暗号化して保存されます。キーは `secret.key` にあります（コミットしないでください）。
- UI の言語は、設定された `targetLang` に従って変更されます。

## ライセンス

MIT
