export interface QAIPMessage {
  role: string;
  content: string;
}

export interface QAIPCompletionResponse {
  choices: Array<{
    message?: {
      content?: string;
    };
  }>;
}

/**
 * QAIP APIの /completions エンドポイントを呼び出す
 */
export async function callQAIPCompletions(
  messages: QAIPMessage[],
  apiKey: string,
  baseUrl: string
): Promise<QAIPCompletionResponse> {
  const response = await fetch(`${baseUrl}/completions`, {
    method: "POST",
    headers: {
      "X-API-KEY": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messages }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `QAIP API error: ${response.status} ${response.statusText} - ${errorText}`
    );
  }

  return response.json();
}
