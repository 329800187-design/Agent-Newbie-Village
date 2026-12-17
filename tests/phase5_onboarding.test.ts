import { createPhase5Onboarding, onboardingNext, readPhase5Onboarding } from "../apps/learner/src/phase5-onboarding";

describe("Phase 5 first-launch state machine", () => {
  it("requires a real ordered interaction before DONE", () => {
    let state = createPhase5Onboarding("2026-12-17T00:00:00.000Z");
    expect(state.step).toBe("FIRST_LAUNCH_GUIDE");
    state = onboardingNext(state, "START");
    state = onboardingNext(state, "GOAL_SAVED", { learnerGoal: "python-cleaning" });
    state = onboardingNext(state, "PATH_SEEN");
    state = onboardingNext(state, "LESSON_OPENED");
    state = onboardingNext(state, "EXERCISE_OPENED");
    expect(state.step).toBe("FIRST_EXECUTION");
    state = onboardingNext(state, "REWARD_EARNED", { firstRunId: "run-1", rewardId: "first-evidence" });
    expect(state.step).toBe("FIRST_REWARD");
    state = onboardingNext(state, "SAVE_COMMITTED");
    expect(state.step).toBe("FIRST_SAVE");
    state = onboardingNext(state, "SAVE_COMMITTED", {}, "2026-12-17T00:01:00.000Z");
    expect(state.step).toBe("DONE");
    expect(state.completedAt).toBe("2026-12-17T00:01:00.000Z");
  });

  it("reads malformed settings as a safe first launch", () => {
    const state = readPhase5Onboarding({ phase5Onboarding: { step: "UNKNOWN", learnerGoal: "", startedAt: 3 } });
    expect(state.step).toBe("FIRST_LAUNCH_GUIDE");
    expect(state.learnerGoal).toBe("work-brief");
  });
});
