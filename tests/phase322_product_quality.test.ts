import { describe, expect, it } from "vitest";
import {
  PHASE301_UNIT_ORDER,
  PHASE322_BEGINNER_ROUTE,
  PHASE322_NOVICE_ACTION_CARDS,
  PHASE322_PRODUCT_VERSION,
  PHASE322_RELEASE_VERSION,
  PHASE322_PROGRESS_MIGRATION_KEY,
  phase322NoviceAction,
  validatePhase322Curriculum,
} from "../packages/course-schema/src";

describe("Agent 新手村 3.2.2 beginner action-card and migration contracts", () => {
  it("covers every stable Unit with one observable next action", () => {
    const check = validatePhase322Curriculum();
    expect(check).toEqual({ valid: true, errors: [] });
    expect(PHASE322_NOVICE_ACTION_CARDS).toHaveLength(39);
    expect(PHASE322_NOVICE_ACTION_CARDS.map(item => item.unitId)).toEqual([...PHASE301_UNIT_ORDER]);
    expect(new Set(PHASE322_NOVICE_ACTION_CARDS.map(item => item.unitId)).size).toBe(39);
    for (const card of PHASE322_NOVICE_ACTION_CARDS) {
      expect(card.firstAction.length).toBeGreaterThan(8);
      expect(card.expectedObservation.length).toBeGreaterThan(8);
      expect(card.minimalRepair.length).toBeGreaterThan(8);
      expect(card.independentTransfer.length).toBeGreaterThan(8);
    }
  });

  it("keeps the first three worlds action-first and postpones Python until structure exists", () => {
    expect(PHASE322_BEGINNER_ROUTE.map(item => item.worldId)).toEqual([
      "ai-camp", "ai-camp", "ai-camp",
      "black-window-village", "black-window-village", "black-window-village", "black-window-village",
      "code-forest", "code-forest", "code-forest", "code-forest", "c-language-mine",
    ]);
    expect(PHASE322_BEGINNER_ROUTE[0].firstAction).toContain("今日待办");
    expect(PHASE322_BEGINNER_ROUTE[3].firstAction).toContain("当前路径");
    expect(PHASE322_BEGINNER_ROUTE[7].firstAction).toContain("一个变量");
    expect(PHASE322_NOVICE_ACTION_CARDS.findIndex(item => item.unitId === "m3_python_basics"))
      .toBeGreaterThan(PHASE322_NOVICE_ACTION_CARDS.findIndex(item => item.unitId === "m2_trace"));
  });

  it("publishes the 3.2.2 save boundary without changing Unit ids", () => {
    expect(PHASE322_RELEASE_VERSION).toBe("3.2.2");
    expect(PHASE322_PRODUCT_VERSION).toBe("agent-village-3.2.2-product-v1");
    expect(PHASE322_PROGRESS_MIGRATION_KEY).toBe("course-migration/agent-village-3.2.2");
    expect(phase322NoviceAction("m0_ai_boundary").worldId).toBe("ai-camp");
    expect(() => phase322NoviceAction("unknown-unit")).toThrow("PHASE322_UNIT_UNKNOWN");
  });
});
