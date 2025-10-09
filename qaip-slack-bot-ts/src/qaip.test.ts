import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { callQAIPCompletions } from "./qaip.js";
import type { QAIPMessage } from "./qaip.js";

describe("callQAIPCompletions", () => {
  const mockApiKey = "test-api-key";
  const mockBaseUrl = "https://api.example.com";

  beforeEach(() => {
    // fetchのモックをリセット
    global.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should call QAIP API with correct parameters", async () => {
    const messages: QAIPMessage[] = [
      { role: "user", content: "Hello" },
      { role: "assistant", content: "Hi there!" },
    ];

    const mockResponse = {
      choices: [
        {
          message: {
            content: "Test response",
          },
        },
      ],
    };

    (global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      {
        ok: true,
        json: async () => mockResponse,
      }
    );

    const result = await callQAIPCompletions(messages, mockApiKey, mockBaseUrl);

    expect(global.fetch).toHaveBeenCalledWith(`${mockBaseUrl}/completions`, {
      method: "POST",
      headers: {
        "X-API-KEY": mockApiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ messages }),
    });

    expect(result).toEqual(mockResponse);
  });

  it("should throw error when API returns error status", async () => {
    const messages: QAIPMessage[] = [{ role: "user", content: "Hello" }];

    (global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      {
        ok: false,
        status: 401,
        statusText: "Unauthorized",
        text: async () => "Invalid API key",
      }
    );

    await expect(
      callQAIPCompletions(messages, mockApiKey, mockBaseUrl)
    ).rejects.toThrow("QAIP API error: 401 Unauthorized - Invalid API key");
  });

  it("should handle network errors", async () => {
    const messages: QAIPMessage[] = [{ role: "user", content: "Hello" }];

    (global.fetch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error("Network error")
    );

    await expect(
      callQAIPCompletions(messages, mockApiKey, mockBaseUrl)
    ).rejects.toThrow("Network error");
  });

  it("should handle empty messages array", async () => {
    const messages: QAIPMessage[] = [];

    const mockResponse = {
      choices: [
        {
          message: {
            content: "Empty response",
          },
        },
      ],
    };

    (global.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValueOnce(
      {
        ok: true,
        json: async () => mockResponse,
      }
    );

    const result = await callQAIPCompletions(messages, mockApiKey, mockBaseUrl);

    expect(result).toEqual(mockResponse);
  });
});
