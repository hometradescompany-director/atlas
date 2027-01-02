import { describe, expect, it } from "vitest";
import { quote } from "shell-quote";

describe("shell-quote command injection advisory", () => {
  it.each(["\n", "\r", "\u2028", "\u2029"])(
    "rejects a line terminator after a comment token",
    (lineTerminator) => {
      expect(() => quote(["echo", { comment: "input" }, `argument${lineTerminator}id`])).toThrow(
        TypeError,
      );
    },
  );

  it("continues to quote arguments following a comment token", () => {
    expect(quote(["echo", { comment: "input" }, "safe argument"])).toBe(
      "echo #input 'safe argument'",
    );
  });
});
