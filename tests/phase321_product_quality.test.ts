import { describe, expect, it } from "vitest";
import {
  PHASE301_UNIT_ORDER,
  PHASE321_DECISION_MATRIX,
  PHASE321_PRODUCT_VERSION,
  PHASE321_RELEASE_VERSION,
  PHASE321_UNIT_REVIEW,
  PHASE321_PROGRESS_MIGRATION_KEY,
  phase321UnitReview,
} from "../packages/course-schema/src";
import { PHASE320_DEFAULT_AUDIO_SETTINGS, normalizePhase320AudioSettings } from "../packages/course-schema/src/phase320-product";
import { Phase320AudioManager } from "../apps/learner/src/audio-manager";

describe("Agent 新手村 3.2.1 course quality and interaction contracts", () => {
  it("reviews every stable Unit id with a real novice scaffold", () => {
    expect(PHASE321_UNIT_REVIEW).toHaveLength(39);
    expect(PHASE321_UNIT_REVIEW.map(item => item.unitId)).toEqual([...PHASE301_UNIT_ORDER]);
    expect(new Set(PHASE321_UNIT_REVIEW.map(item => item.unitId)).size).toBe(39);
    for (const item of PHASE321_UNIT_REVIEW) {
      expect(item.why.length).toBeGreaterThan(12);
      expect(item.everydayExample.length).toBeGreaterThan(12);
      expect(item.handsOnAction.length).toBeGreaterThan(12);
      expect(item.observableResult.length).toBeGreaterThan(12);
      expect(item.failureRepair.length).toBeGreaterThan(12);
      expect(item.independentChallenge.length).toBeGreaterThan(12);
      expect(item.askTemplate.length).toBeGreaterThan(8);
      expect(["KEEP", "REWRITE", "MERGE", "REMOVE"]).toContain(item.decision);
    }
  });

  it("keeps the decision matrix honest without deleting legacy ids", () => {
    expect(Object.values(PHASE321_DECISION_MATRIX).reduce((sum, value) => sum + value, 0)).toBe(39);
    expect(PHASE321_DECISION_MATRIX.REWRITE).toBeGreaterThan(0);
    expect(PHASE321_DECISION_MATRIX.MERGE).toBeGreaterThan(0);
    expect(PHASE321_DECISION_MATRIX.REMOVE).toBeGreaterThan(0);
    expect(phase321UnitReview("m2_c_elective").track).toBe("OPTIONAL_ARCHIVE");
    expect(phase321UnitReview("m5_mcp").mergeTarget).toBe("m4_tool_call");
  });

  it("publishes a save migration boundary for the product layer", () => {
    expect(PHASE321_RELEASE_VERSION).toBe("3.2.1");
    expect(PHASE321_PRODUCT_VERSION).toBe("agent-village-3.2.1-product-v1");
    expect(PHASE321_PROGRESS_MIGRATION_KEY).toBe("course-migration/agent-village-3.2.1");
  });

  it("keeps all audio channels local and normalizable", () => {
    const settings = normalizePhase320AudioSettings({ masterVolume: 2, bgmVolume: .5, uiVolume: .4, runVolume: .3, successVolume: .2, failureVolume: .1, voiceVolume: .8 });
    expect(Object.keys(settings)).toEqual(Object.keys(PHASE320_DEFAULT_AUDIO_SETTINGS));
    expect(new Phase320AudioManager({ muted: true }).startAmbient().status).toBe("MUTED");
  });
});
