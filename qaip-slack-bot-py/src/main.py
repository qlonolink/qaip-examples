import os
import logging
import asyncio
from slack_bolt.async_app import AsyncApp
from slack_bolt.adapter.socket_mode.async_handler import AsyncSocketModeHandler
from dotenv import load_dotenv
from qaip import AsyncQaip, DefaultAioHttpClient
from src.utils import remove_mention
from src.message_builder import build_messages_from_thread
from qaip.types.completion_response import CompletionResponse

# 環境変数の読み込み
load_dotenv()

# ログ設定
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(
    level=LOG_LEVEL, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# 環境変数の検証
QAIP_API_KEY = os.getenv("QAIP_API_KEY")
if not QAIP_API_KEY:
    logger.error("QAIP_API_KEY is not set")
    raise ValueError("QAIP_API_KEY is required")

QAIP_BASE_URL = os.getenv("QAIP_BASE_URL", "https://developer.qaip.com/api/v1")

SLACK_BOT_TOKEN = os.getenv("SLACK_BOT_TOKEN")
SLACK_APP_TOKEN = os.getenv("SLACK_APP_TOKEN")

if not SLACK_BOT_TOKEN or not SLACK_APP_TOKEN:
    logger.error("SLACK_BOT_TOKEN or SLACK_APP_TOKEN is not set")
    raise ValueError("SLACK_BOT_TOKEN and SLACK_APP_TOKEN are required")

# Appの初期化
app = AsyncApp(token=SLACK_BOT_TOKEN)

# QAIPクライアントの初期化
qaip = AsyncQaip(
    api_key=QAIP_API_KEY,
    base_url=QAIP_BASE_URL,
    http_client=DefaultAioHttpClient(),
)


@app.event("app_mention")
async def handle_app_mention(event, say, client):
    channel, user, thread_ts = event["channel"], event["user"], event.get("thread_ts")
    text = remove_mention(event["text"])

    logger.info(f"Received app mention from {user} in {channel}")

    try:
        # スレッドのタイムスタンプを決定（既存のスレッドか、現在のメッセージをスレッド開始とする）
        ts_to_fetch = thread_ts if thread_ts else event["ts"]

        logger.debug(f"Fetching thread history for ts={ts_to_fetch}")

        # スレッド履歴の取得
        result = await client.conversations_replies(channel=channel, ts=ts_to_fetch)

        # ボットユーザーIDの取得
        auth_test = await client.auth_test()
        bot_user_id = auth_test["user_id"]

        # メッセージの構築
        messages = build_messages_from_thread(result, bot_user_id)

        # 履歴がない場合（取得直後なので稀だが）、現在のメッセージのみを使用
        if not messages:
            logger.debug("No thread history found, using current message only")
            messages = [{"role": "user", "content": text}]
        else:
            logger.debug(f"Built {len(messages)} messages from thread")

        logger.info("Calling QAIP API")

        completion: CompletionResponse = await qaip.completion(messages=messages)

        answer = "（応答がありませんでした）"
        if completion.choices and completion.choices[0].message:
            content = completion.choices[0].message.content
            if content:
                answer = content

        logger.info(f"QAIP API response received (length: {len(answer)})")

        await say(
            blocks=[{"type": "markdown", "text": answer}],
            text=answer,  # フォールバックテキスト
            thread_ts=event["ts"],  # スレッドにリプライ
        )

        logger.info("Response sent to Slack")

    except Exception as e:
        logger.error(f"Failed to process app mention: {e}", exc_info=True)
        await say(text=f"エラーが発生しました: {str(e)}", thread_ts=event["ts"])


async def main():
    handler = AsyncSocketModeHandler(app, SLACK_APP_TOKEN)
    logger.info("⚡️ QAIP Slack Bot started successfully")
    await handler.start_async()


if __name__ == "__main__":
    asyncio.run(main())
