import type { ExerciseDefinition, ExerciseExecutionContext, ExerciseSnapshot, ExerciseState, ExerciseValidation } from "./types";

interface ExerciseSession<O> {
  submit(input: unknown, context?: ExerciseExecutionContext): Promise<ExerciseSnapshot<O>>;
  hint(): ExerciseSnapshot<O>;
  retry(): ExerciseSnapshot<O>;
  snapshot(): ExerciseSnapshot<O>;
}

function createSession<I, O>(definition: ExerciseDefinition<I, O>): ExerciseSession<O> {
  let state: ExerciseState<O> = {
    exerciseId: definition.exerciseId,
    status: definition.initialState.status,
    retriesUsed: 0,
    attempts: [],
  };

  function snapshot(): ExerciseSnapshot<O> {
    const copy = structuredClone(state);
    return { state: copy, evidence: definition.evidence(copy) };
  }

  return {
    async submit(input, context) {
      if (state.status !== "READY") return snapshot();

      const ready = state;
      state = { ...ready, status: "VALIDATING" };
      try {
        let result: ExerciseValidation<O> = { valid: false, errorCode: "INVALID_INPUT" };
        if (definition.inputSchema.accepts(input)) {
          result = await definition.validate(structuredClone(input), structuredClone(ready), context);
          if (result.valid && !definition.outputSchema.accepts(result.output)) {
            result = { valid: false, errorCode: "INVALID_OUTPUT", details: result.details };
          }
        }

        const candidate: ExerciseState<O> = {
          ...state,
          attempts: [...state.attempts, { ...structuredClone(result), attempt: state.attempts.length + 1 }],
        };
        const completed = result.valid && definition.completionRule(structuredClone(candidate));
        const failureStatus = state.retriesUsed < definition.maxRetries ? "FAILED" : "STOPPED";
        state = { ...candidate, status: completed ? "COMPLETED" : failureStatus };
      } catch (error) {
        state = ready;
        throw error;
      }
      return snapshot();
    },
    hint() {
      const current = snapshot();
      if (state.status !== "READY" && state.status !== "FAILED") return current;
      const attempt = state.status === "FAILED" ? state.attempts.length : state.attempts.length + 1;
      return { ...current, hint: definition.hint(structuredClone(state), attempt) };
    },
    retry() {
      if (state.status === "FAILED") {
        state = { ...state, status: "READY", retriesUsed: state.retriesUsed + 1 };
      }
      return snapshot();
    },
    snapshot,
  };
}

export class ExerciseEngine<O = unknown> {
  private readonly definitions = new Map<string, () => ExerciseSession<O>>();
  private active?: ExerciseSession<O>;

  register<I, Output extends O>(definition: ExerciseDefinition<I, Output>): this {
    const { exerciseId, maxRetries } = definition;
    if (this.definitions.has(exerciseId)) throw new Error(`Duplicate exercise: ${exerciseId}`);
    if (!Number.isSafeInteger(maxRetries) || maxRetries < 0) throw new Error(`Invalid maxRetries: ${exerciseId}`);
    const registered = { ...definition, initialState: { ...definition.initialState } };
    this.definitions.set(exerciseId, () => createSession(registered));
    return this;
  }

  start(id: string): ExerciseSnapshot<O> {
    const create = this.definitions.get(id);
    if (!create) throw new Error(`Unknown exercise: ${id}`);
    if (this.active?.snapshot().state.status === "VALIDATING") throw new Error("Exercise is validating");
    this.active = create();
    return this.active.snapshot();
  }

  submit(input: unknown, context?: ExerciseExecutionContext): Promise<ExerciseSnapshot<O>> {
    return this.session().submit(input, context);
  }

  hint(): ExerciseSnapshot<O> {
    return this.session().hint();
  }

  retry(): ExerciseSnapshot<O> {
    return this.session().retry();
  }

  snapshot(): ExerciseSnapshot<O> {
    return this.session().snapshot();
  }

  private session(): ExerciseSession<O> {
    if (!this.active) throw new Error("Exercise has not started");
    return this.active;
  }
}
