import { describe, expect, it } from "vitest";
import { formatDate, initials, isOverdue, timeAgo } from "@/lib/utils";

describe("utils", () => {
  it("formats dates the same way regardless of the machine's timezone", () => {
    expect(formatDate("2026-12-02")).toBe("Dec 2, 2026");
  });

  it("builds initials", () => {
    expect(initials("Ava Patel")).toBe("AP");
    expect(initials("  chloe  ")).toBe("C");
  });

  it("detects overdue dates", () => {
    expect(isOverdue("2026-12-01", "2026-12-02")).toBe(true);
    expect(isOverdue("2026-12-02", "2026-12-02")).toBe(false);
    expect(isOverdue(null, "2026-12-02")).toBe(false);
  });

  it("describes elapsed time", () => {
    const now = Date.parse("2026-12-02T12:00:00Z");
    expect(timeAgo("2026-12-02T11:59:50Z", now)).toBe("just now");
    expect(timeAgo("2026-12-02T11:55:00Z", now)).toBe("5 minutes ago");
    expect(timeAgo("2026-12-01T12:00:00Z", now)).toBe("yesterday");
  });
});
