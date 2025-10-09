/**
 * Slackメッセージからメンション部分を削除する
 */
export function removeMention(text: string): string {
  return text.replace(/<@[^>]+>/, "").trim();
}
