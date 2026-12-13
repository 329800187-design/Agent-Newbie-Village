export type LearnerProfile = "ZERO_PROGRAMMING" | "CHATGPT_USER" | "BEGINNER_PYTHON";
export type VisibleScreenStatus = "READY" | "FAILED" | "COMPLETED";

export interface VisibleScreen {
  readonly status: VisibleScreenStatus;
  readonly answer: string;
  readonly visibleMessage: string;
}

export interface VisibleValidation {
  readonly valid: boolean;
  readonly errorCode?: string;
  readonly message?: string;
}

export interface VisibleArtifact {
  readonly name: string;
  readonly content: string;
}

export type VisibleAction =
  | { readonly type: "submit"; readonly value: string }
  | { readonly type: "hint" }
  | { readonly type: "repair"; readonly value: string }
  | { readonly type: "retry" }
  | { readonly type: "export" };

export interface VisibleLesson {
  readonly lessonId: string;
  readonly title: string;
  readonly visibleUi: {
    readonly start: () => VisibleScreen;
    readonly submit: (screen: VisibleScreen, value: string) => VisibleScreen;
    readonly requestHint: (screen: VisibleScreen) => VisibleScreen;
    readonly repair: (screen: VisibleScreen, value: string) => VisibleScreen;
    readonly retry?: (screen: VisibleScreen) => VisibleScreen;
    readonly exportArtifact: (screen: VisibleScreen) => VisibleArtifact;
  };
  readonly validate: (screen: VisibleScreen) => VisibleValidation;
  readonly profileScripts: Readonly<Record<LearnerProfile, readonly VisibleAction[]>>;
}

export type SimulationEventType = "start" | "submit" | "validate" | "hint" | "repair" | "retry" | "export";

export interface SimulationEvent {
  readonly type: SimulationEventType;
  readonly status?: VisibleScreenStatus;
  readonly valid?: boolean;
  readonly errorCode?: string;
}

export interface SimulationResult {
  readonly profile: LearnerProfile;
  readonly lessonId: string;
  readonly status: "COMPLETED" | "BLOCKED";
  readonly validated: boolean;
  readonly validationAttempts: number;
  readonly failureCodes: readonly string[];
  readonly events: readonly SimulationEvent[];
  readonly finalScreen: VisibleScreen;
  readonly artifact?: VisibleArtifact;
}

/**
 * Runs a deterministic learner script against the same visible surface used by the UI.
 * It only submits values, requests hints, repairs, retries, validates, and exports.
 * Completion is inferred from the validator result; no progress or completion store is touched.
 */
export function simulateLearner(profile: LearnerProfile, lesson: VisibleLesson): SimulationResult {
  let screen = lesson.visibleUi.start();
  const events: SimulationEvent[] = [{ type: "start", status: screen.status }];
  const failureCodes: string[] = [];
  let validationAttempts = 0;
  let validated = false;
  let artifact: VisibleArtifact | undefined;

  for (const action of lesson.profileScripts[profile]) {
    switch (action.type) {
      case "submit": {
        screen = lesson.visibleUi.submit(screen, action.value);
        events.push({ type: "submit", status: screen.status });
        const validation = lesson.validate(screen);
        validationAttempts += 1;
        validated = validation.valid;
        if (!validation.valid && validation.errorCode) failureCodes.push(validation.errorCode);
        events.push({ type: "validate", status: screen.status, valid: validation.valid, errorCode: validation.errorCode });
        break;
      }
      case "hint":
        screen = lesson.visibleUi.requestHint(screen);
        events.push({ type: "hint", status: screen.status });
        break;
      case "repair":
        screen = lesson.visibleUi.repair(screen, action.value);
        events.push({ type: "repair", status: screen.status });
        break;
      case "retry":
        if (lesson.visibleUi.retry) screen = lesson.visibleUi.retry(screen);
        events.push({ type: "retry", status: screen.status });
        break;
      case "export":
        if (validated) {
          artifact = lesson.visibleUi.exportArtifact(screen);
          events.push({ type: "export", status: screen.status });
        }
        break;
    }
  }

  return {
    profile,
    lessonId: lesson.lessonId,
    status: validated ? "COMPLETED" : "BLOCKED",
    validated,
    validationAttempts,
    failureCodes,
    events,
    finalScreen: screen,
    artifact,
  };
}
