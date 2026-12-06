import { describe, expect, it } from "vitest";
import { getErrorMessage } from "../error-page";

const fallback = "Something went wrong. Please try again.";

describe("route error messages", () => {
  it("preserves the message of an actual Error", () => {
    expect(getErrorMessage(new Error("Request could not be loaded"))).toBe(
      "Request could not be loaded",
    );
  });

  it.each(
    [null, undefined, "unexpected", 7, false, { message: "unverified" }, []].map((value) => ({
      value,
    })),
  )("renders an unknown thrown value without trusting its fields: $value", ({ value }) => {
    expect(getErrorMessage(value)).toBe(fallback);
  });

  it("uses the fallback for an empty Error message", () => {
    expect(getErrorMessage(new Error(""))).toBe(fallback);
  });

  it("does not fail again when an Error's message getter throws", () => {
    const error = new Error();
    Object.defineProperty(error, "message", {
      get: () => {
        throw new Error("getter failed");
      },
    });
    expect(getErrorMessage(error)).toBe(fallback);
  });

  it("does not fail again when an unknown object's prototype cannot be inspected", () => {
    const error = new Proxy(
      {},
      {
        getPrototypeOf: () => {
          throw new Error("prototype failed");
        },
      },
    );
    expect(getErrorMessage(error)).toBe(fallback);
  });
});
