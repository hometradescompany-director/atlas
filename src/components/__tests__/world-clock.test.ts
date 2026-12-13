import { describe, expect, it } from "vitest";
import { addTimeZone, formatClock, removeTimeZone } from "@/components/world-clock";

describe("world clock", () => {
  it("formats each zone's local time and date across a date boundary", () => {
    const instant = new Date("2026-01-01T00:30:45Z");

    expect(formatClock(instant, "America/Los_Angeles")).toEqual({
      time: "16:30:45",
      localDate: "Wednesday, 31 December 2025",
    });
    expect(formatClock(instant, "Pacific/Auckland")).toEqual({
      time: "13:30:45",
      localDate: "Thursday, 1 January 2026",
    });
  });

  it("uses the IANA zone offset at daylight-saving time", () => {
    expect(formatClock(new Date("2026-07-01T12:00:00Z"), "America/New_York").time).toBe("08:00:00");
    expect(formatClock(new Date("2026-01-01T12:00:00Z"), "America/New_York").time).toBe("07:00:00");
  });

  it("adds unique zones and removes a selected zone", () => {
    const initial = ["Australia/Brisbane"];
    const selected = addTimeZone(initial, "Europe/London");

    expect(addTimeZone(selected, "Europe/London")).toEqual(selected);
    expect(removeTimeZone(selected, "Australia/Brisbane")).toEqual(["Europe/London"]);
  });
});
