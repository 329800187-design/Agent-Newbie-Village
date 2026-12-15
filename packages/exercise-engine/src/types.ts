export type ExerciseStatus = "READY" | "VALIDATING" | "FAILED" | "STOPPED" | "COMPLETED";

export interface ExerciseSchema<T> {
  accepts(value: unknown): value is T;
}

export interface ExerciseValidation<O> {
  valid: boolean;
  output?: O;
  errorCode?: string;
  details?: Record<string, unknown>;
}

export interface ExerciseEvidence<O> extends ExerciseValidation<O> {
  attempt: number;
}

/** Exercise state and evidence are structured-cloneable data. */
export interface ExerciseState<O> {
  readonly exerciseId: string;
  readonly status: ExerciseStatus;
  readonly retriesUsed: number;
  readonly attempts: readonly ExerciseEvidence<O>[];
}

export interface ExerciseSnapshot<O> {
  state: ExerciseState<O>;
  evidence: readonly ExerciseEvidence<O>[];
  hint?: string;
}

/** Runtime context is supplied by the product shell, never by the learner form. */
export interface ExerciseExecutionContext {
  readonly [key: string]: unknown;
}

export interface ExerciseDefinition<I, O> {
  exerciseId: string;
  type: string;
  inputSchema: ExerciseSchema<I>;
  outputSchema: ExerciseSchema<O>;
  initialState: { status: "READY" };
  validate(input: I, state: ExerciseState<O>, context?: ExerciseExecutionContext): ExerciseValidation<O> | Promise<ExerciseValidation<O>>;
  evidence(state: ExerciseState<O>): readonly ExerciseEvidence<O>[];
  hint(state: ExerciseState<O>, attempt: number): string;
  /** Additional attempts after the initial submission. */
  maxRetries: number;
  completionRule(state: ExerciseState<O>): boolean;
}
