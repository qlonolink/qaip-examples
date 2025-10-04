import { describe, it, expect } from "vitest";
import { buildMessagesFromThread } from "./messageBuilder.js";
import type { ConversationsRepliesResponse } from "@slack/web-api/dist/types/response/ConversationsRepliesResponse.js";

describe("buildMessagesFromThread", () => {
  const botUserId = "B12345678";

  it("should build messages from thread replies", () => {
    const repliesResponse: ConversationsRepliesResponse = {
      ok: true,
      messages: [
        {
          type: "message",
          user: "U11111111",
          text: "<@B12345678> こんにちは",
          ts: "1234567890.123456",
        },
        {
          type: "message",
          user: botUserId,
          text: "こんにちは！何かお手伝いできますか？",
          ts: "1234567890.123457",
        },
        {
          type: "message",
          user: "U11111111",
          text: "<@B12345678> 天気を教えて",
          ts: "1234567890.123458",
        },
      ],
    };

    const result = buildMessagesFromThread(repliesResponse, botUserId);

    expect(result).toEqual([
      { role: "user", content: "こんにちは" },
      { role: "assistant", content: "こんにちは！何かお手伝いできますか？" },
      { role: "user", content: "天気を教えて" },
    ]);
  });

  it("should return empty array when no messages", () => {
    const repliesResponse: ConversationsRepliesResponse = {
      ok: true,
      messages: undefined,
    };

    const result = buildMessagesFromThread(repliesResponse, botUserId);

    expect(result).toEqual([]);
  });

  it("should skip messages with empty text after mention removal", () => {
    const repliesResponse: ConversationsRepliesResponse = {
      ok: true,
      messages: [
        {
          type: "message",
          user: "U11111111",
          text: "<@B12345678>",
          ts: "1234567890.123456",
        },
        {
          type: "message",
          user: "U11111111",
          text: "<@B12345678> 実際のメッセージ",
          ts: "1234567890.123457",
        },
      ],
    };

    const result = buildMessagesFromThread(repliesResponse, botUserId);

    expect(result).toEqual([{ role: "user", content: "実際のメッセージ" }]);
  });

  it("should handle messages without text field", () => {
    const repliesResponse: ConversationsRepliesResponse = {
      ok: true,
      messages: [
        {
          type: "message",
          user: "U11111111",
          ts: "1234567890.123456",
        },
        {
          type: "message",
          user: botUserId,
          text: "ボットの応答",
          ts: "1234567890.123457",
        },
      ],
    };

    const result = buildMessagesFromThread(repliesResponse, botUserId);

    expect(result).toEqual([{ role: "assistant", content: "ボットの応答" }]);
  });

  it("should correctly classify bot and user messages", () => {
    const repliesResponse: ConversationsRepliesResponse = {
      ok: true,
      messages: [
        {
          type: "message",
          user: botUserId,
          text: "ボットの最初のメッセージ",
          ts: "1234567890.123456",
        },
        {
          type: "message",
          user: "U11111111",
          text: "ユーザーのメッセージ",
          ts: "1234567890.123457",
        },
        {
          type: "message",
          user: botUserId,
          text: "ボットの2番目のメッセージ",
          ts: "1234567890.123458",
        },
      ],
    };

    const result = buildMessagesFromThread(repliesResponse, botUserId);

    expect(result).toEqual([
      { role: "assistant", content: "ボットの最初のメッセージ" },
      { role: "user", content: "ユーザーのメッセージ" },
      { role: "assistant", content: "ボットの2番目のメッセージ" },
    ]);
  });

  it("should handle undefined botUserId", () => {
    const repliesResponse: ConversationsRepliesResponse = {
      ok: true,
      messages: [
        {
          type: "message",
          user: "U11111111",
          text: "ユーザーのメッセージ",
          ts: "1234567890.123456",
        },
      ],
    };

    const result = buildMessagesFromThread(repliesResponse, undefined);

    expect(result).toEqual([{ role: "user", content: "ユーザーのメッセージ" }]);
  });
});
