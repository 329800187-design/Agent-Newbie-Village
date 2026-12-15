import { describe, expect, it } from "vitest";
import { resolveAppEntry } from "../apps/learner/src/app-shell";

describe("Phase 3.2 default product entry", () => {
  it("opens the Phase 3.2 product at the root path", () => {
    expect(resolveAppEntry(new URLSearchParams())).toBe("PHASE32");
  });

  it("keeps the Phase 2 shell behind an explicit compatibility flag", () => {
    expect(resolveAppEntry(new URLSearchParams("shell=phase2"))).toBe("PHASE2_LEGACY");
  });

  it("does not let test query parameters select a different product", () => {
    expect(resolveAppEntry(new URLSearchParams("phase31=e2e"))).toBe("PHASE32");
    expect(resolveAppEntry(new URLSearchParams("phase31=novice"))).toBe("PHASE32");
  });
});
