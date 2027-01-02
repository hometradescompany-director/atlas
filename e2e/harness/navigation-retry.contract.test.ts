import { describe, expect, it, vi } from "vitest";
import { isTransientNavigationError, retryAfterNavigation } from "./navigation-retry";

describe("Puppeteer navigation retry", () => {
  it.each([
    "Attempted to use detached Frame 'ABC'",
    "Execution context was destroyed, most likely because of a navigation.",
    "Cannot find context with specified id",
  ])("recognises transient navigation errors: %s", (message) => {
    expect(isTransientNavigationError(new Error(message))).toBe(true);
  });

  it("retries transient failures and returns the eventual value", async () => {
    let attempts = 0;
    const operation = vi.fn(async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("Attempted to use detached Frame 'ABC'");
      return "ready";
    });

    await expect(retryAfterNavigation(operation, { timeout: 100, interval: 0 })).resolves.toBe(
      "ready",
    );
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it("does not retry ordinary evaluation failures", async () => {
    const operation = vi.fn(async () => {
      throw new Error("application assertion failed");
    });

    await expect(retryAfterNavigation(operation, { timeout: 100, interval: 0 })).rejects.toThrow(
      "application assertion failed",
    );
    expect(operation).toHaveBeenCalledTimes(1);
  });
});
