import type { ConversationsRepliesResponse } from "@slack/web-api/dist/types/response/ConversationsRepliesResponse.js";
import { removeMention } from "./utils.js";
import type { QAIPMessage } from "./qaip.js";

/**
 * Slackスレッドの履歴からQAIP用のメッセージ配列を構築
 */
export function buildMessagesFromThread(
  repliesResponse: ConversationsRepliesResponse,
  botUserId: string | undefined
): QAIPMessage[] {
  const messages: QAIPMessage[] = [];

  if (!repliesResponse.messages) {
    return messages;
  }

  for (const msg of repliesResponse.messages) {
    const msgText = msg.text || "";

    // ボットのメッセージは assistant、それ以外は user
    if (msg.user === botUserId) {
      messages.push({
        role: "assistant",
        content: msgText,
      });
    } else {
      // メンションを削除してユーザーメッセージとして追加
      const cleanText = removeMention(msgText);
      if (cleanText) {
        messages.push({
          role: "user",
          content: cleanText,
        });
      }
    }
  }

  return messages;
}
