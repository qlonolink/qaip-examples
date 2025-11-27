# QAIP Slack Bot (Python)

[Slack](https://slack.com/) でメンションすると QAIP API (LLM) が応答するボットです。[Python](https://www.python.org/) で書かれています。

## セットアップ

### Slack アプリの作成

[`manifest.json`](./manifest.json) をインポートして簡単に設定できます。

1. Slack で[新しいアプリを作成](https://api.slack.com/apps?new_app=1)
2. 「From a manifest」を選択
3. ワークスペースを選択
4. JSON タブで [`manifest.json`](./manifest.json) の内容をペーストして App を作成
5. **Basic Information** の **App Level Tokens** において **Generate Token and Scopes** ボタンを押し、**connections:write** スコープを追加して App Level Token を作成
6. **Install App** から App をインストールして、**Bot User OAuth Token** を取得

詳細: [Slack の公式ドキュメント](https://docs.slack.dev/app-manifests/configuring-apps-with-app-manifests/)

### 環境変数の設定

[`.env.example`](./.env.example) を `.env` にコピーし、作成した Slack App の認証情報と QAIP API の認証情報を設定します。

```bash
cp .env.example .env
# .env を編集して認証情報を設定
```

必要な環境変数：
- `SLACK_BOT_TOKEN`: Bot User OAuth Token (xoxb- で始まる)
- `SLACK_APP_TOKEN`: Slack App Token (xapp- で始まる)
- `QAIP_API_KEY`: QAIP API Key。[QAIPダッシュボード](https://developer.qaip.com/dashboard/apikeys)から発行可能です。

その他の環境変数（任意）：
- `LOG_LEVEL`: ログレベル（`DEBUG`, `INFO`, `WARNING`, `ERROR`, `CRITICAL` のいずれか。デフォルト: `INFO`）

## 実行

### Docker で実行

Docker Compose を使って簡単に起動できます：

```bash
docker compose up --build
```

### Docker を使わずに実行

#### 依存関係のインストール

[uv](https://github.com/astral-sh/uv) を使用します。

```bash
uv sync
```

#### 実行

```bash
uv run python -m src.main
```

## 使い方

Slack チャンネルに Slack App を追加し、メンションします。

```
@QAIP QAIPとはなんですか？
```

ボットがスレッドで応答を返します。
スレッド内において追加でメンションすると、スレッドの履歴も利用して回答します。

## テスト

```bash
# テストの実行
uv run pytest

# フォーマットとリントのチェック
uv run ruff check .
uv run ruff format --check .
```
