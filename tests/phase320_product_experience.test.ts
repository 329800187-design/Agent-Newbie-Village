import { describe, expect, it } from "vitest";
import {
  PHASE320_DEFAULT_AUDIO_SETTINGS,
  PHASE320_EXPERIENCE_SURFACES,
  PHASE320_PRODUCT_VERSION,
  PHASE320_RELEASE_VERSION,
  PHASE320_VIEWPORT_CONTRACTS,
  normalizePhase320AudioSettings,
} from "../packages/course-schema/src/phase320-product";
import { Phase320AudioManager } from "../apps/learner/src/audio-manager";

describe("Agent 新手村 3.2.0 experience contracts", () => {
  it("keeps the 3.2 product contract separate from legacy curriculum ids", () => {
    expect(PHASE320_RELEASE_VERSION).toBe("3.2.0");
    expect(PHASE320_PRODUCT_VERSION).toBe("agent-village-3.2.0-product-v1");
    expect(PHASE320_EXPERIENCE_SURFACES).toContain("workbench");
    expect(PHASE320_EXPERIENCE_SURFACES).toContain("audio-settings");
  });

  it("normalizes audio settings without allowing invalid volume values", () => {
    const settings = normalizePhase320AudioSettings({ masterVolume: 2, uiVolume: -1, muted: true, autoSave: false });
    expect(settings.masterVolume).toBe(1);
    expect(settings.uiVolume).toBe(0);
    expect(settings.muted).toBe(true);
    expect(settings.autoSave).toBe(false);
    expect(normalizePhase320AudioSettings(undefined)).toEqual(PHASE320_DEFAULT_AUDIO_SETTINGS);
  });

  it("keeps audio feedback offline and deterministic when no browser context exists", () => {
    const manager = new Phase320AudioManager({ muted: true });
    const receipt = manager.play("success");
    expect(receipt.status).toBe("MUTED");
    expect(receipt.sound).toBe("success");
  });

  it("defines every required responsive acceptance viewport", () => {
    expect(PHASE320_VIEWPORT_CONTRACTS.map(item => `${item.width}x${item.height}`)).toEqual([
      "1440x900", "1280x800", "1024x768", "768x1024", "390x844", "360x800",
    ]);
  });
});
