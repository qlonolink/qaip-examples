import { App } from "@slack/bolt";
import "dotenv/config";
import pino from "pino";
import { removeMention } from "./utils.js";
import { callQAIPCompletions } from "./qaip.js";
import type { QAIPMessage } from "./qaip.js";
import { buildMessagesFromThread } from "./messageBuilder.js";

const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  transport:
    process.env.NODE_ENV !== "production"
      ? {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:standard",
            ignore: "pid,hostname",
          },
        }
      : undefined,
});

const QAIP_API_KEY = process.env.QAIP_API_KEY;
if (!QAIP_API_KEY) {
  logger.error("QAIP_API_KEY is not set");
  throw new Error("QAIP_API_KEY is required");
}

const QAIP_BASE_URL =
  process.env.QAIP_BASE_URL || "https://developer.qaip.com/api/v1";
if (!QAIP_BASE_URL) {
  logger.error("QAIP_BASE_URL is not set");
  throw new Error("QAIP_BASE_URL is required");
}

logger.info({ qaipBaseUrl: QAIP_BASE_URL }, "Configuration loaded");

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  appToken: process.env.SLACK_APP_TOKEN,
  socketMode: true,
});

app.event("app_mention", async ({ event, say, client }) => {
  const text = removeMention(event.text);

  logger.info(
    {
      channel: event.channel,
      user: event.user,
      threadTs: event.thread_ts,
      isNewThread: !event.thread_ts,
      textPreview: text.substring(0, 100),
    },
    "Received app mention"
  );

  try {
    // スレッドの履歴を取得（thread_ts がある場合は親スレッド、ない場合は新規メッセージ）
    const threadTs = event.thread_ts || event.ts;
    let messages: QAIPMessage[] = [];

    logger.debug(
      { channel: event.channel, threadTs },
      "Fetching thread history"
    );

    // スレッドの履歴を取得
    const result = await client.conversations.replies({
      channel: event.channel,
      ts: threadTs,
    });

    logger.debug(
      { messageCount: result.messages?.length || 0 },
      "Thread history fetched"
    );

    // ボットユーザーのIDを取得
    const botUserId = await client.auth.test().then((r) => r.user_id);

    // スレッドの履歴からメッセージを構築
    messages = buildMessagesFromThread(result, botUserId);

    // メッセージ履歴がない場合は現在のメッセージだけを使用
    if (messages.length === 0) {
      logger.debug("No thread history found, using current message only");
      messages = [
        {
          role: "user",
          content: text,
        },
      ];
    } else {
      logger.debug(
        { messageCount: messages.length },
        "Built message history from thread"
      );
    }

    logger.info({ messageCount: messages.length }, "Calling QAIP API");

    const completion = await callQAIPCompletions(
      messages,
      QAIP_API_KEY,
      QAIP_BASE_URL
    );

    const answer =
      completion.choices[0]?.message?.content || "（応答がありませんでした）";

    logger.info(
      {
        answerLength: answer.length,
        hasContent: !!completion.choices[0]?.message?.content,
      },
      "QAIP API response received"
    );

    await say({
      blocks: [
        {
          type: "markdown",
          text: answer,
        },
      ],
      text: answer, // 通知用のフォールバックテキスト
      thread_ts: event.ts,
    });

    logger.info(
      { channel: event.channel, threadTs: event.ts },
      "Response sent to Slack"
    );
  } catch (error) {
    logger.error(
      {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        channel: event.channel,
        user: event.user,
      },
      "Failed to process app mention"
    );

    await say({
      text: `エラーが発生しました: ${
        error instanceof Error ? error.message : "不明なエラー"
      }`,
      thread_ts: event.ts,
    });
  }
});

(async () => {
  try {
    await app.start();
    logger.info(
      {
        socketMode: true,
        nodeEnv: process.env.NODE_ENV || "development",
      },
      "⚡️ QAIP Slack Bot started successfully"
    );

    const shutdown = async (signal: string) => {
      logger.info(
        { signal },
        "Shutdown signal received, closing gracefully..."
      );
      try {
        await app.stop();
        logger.info("QAIP Slack Bot stopped successfully");
        process.exit(0);
      } catch (error) {
        logger.error(
          {
            error: error instanceof Error ? error.message : String(error),
          },
          "Error during shutdown"
        );
        process.exit(1);
      }
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    logger.fatal(
      {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      },
      "Failed to start QAIP Slack Bot"
    );
    process.exit(1);
  }
})();
