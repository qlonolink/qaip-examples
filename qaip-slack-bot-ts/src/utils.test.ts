import { describe, it, expect } from "vitest";
import { removeMention } from "./utils.js";

describe("removeMention", () => {
  it("should remove Slack mention from text", () => {
    const input = "<@U12345678> こんにちは";
    const expected = "こんにちは";
    expect(removeMention(input)).toBe(expected);
  });

  it("should handle text without mention", () => {
    const input = "こんにちは";
    expect(removeMention(input)).toBe(input);
  });

  it("should remove mention and trim whitespace", () => {
    const input = "<@U12345678>   テストメッセージ   ";
    const expected = "テストメッセージ";
    expect(removeMention(input)).toBe(expected);
  });

  it("should handle empty string", () => {
    const input = "";
    expect(removeMention(input)).toBe("");
  });

  it("should handle only mention without text", () => {
    const input = "<@U12345678>";
    expect(removeMention(input)).toBe("");
  });

  it("should only remove first mention", () => {
    const input = "<@U12345678> メッセージ <@U87654321>";
    const expected = "メッセージ <@U87654321>";
    expect(removeMention(input)).toBe(expected);
  });
});
