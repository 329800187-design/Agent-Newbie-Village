import { sha256Json } from "../../learning-runtime/src/canonical";
import type { ExerciseValidation } from "./types";
import type { Phase32ExerciseDefinition, Phase32ExerciseInput, Phase32ExerciseOutput } from "./phase32-exercise-registry";

export interface MasteryChallengeInput {
  challengeId: string;
  context: string;
  input: Phase32ExerciseInput;
}

export interface MasteryChallengeResult {
  valid: boolean;
  errorCode?: string;
  details?: Record<string, unknown>;
  output?: Phase32ExerciseOutput;
  candidateHash?: string;
  trainingHash?: string;
}

export interface MasteryChallengeDefinition {
  unitId: string;
  challengeId: string;
  contextPrompt: string;
  validate(candidate: MasteryChallengeInput, trainingInput: Phase32ExerciseInput): Promise<MasteryChallengeResult>;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function createMasteryChallengeRegistry(
  definitions: Readonly<Record<string, Phase32ExerciseDefinition>>,
): Readonly<Record<string, MasteryChallengeDefinition>> {
  return Object.fromEntries(Object.values(definitions).map(definition => {
    const challengeId = `phase32-mastery-${definition.unitId}`;
    const usedContexts = new Set<string>();
    const challenge: MasteryChallengeDefinition = {
      unitId: definition.unitId,
      challengeId,
      contextPrompt: `把「${definition.unitId}」的核心原则迁移到一份未见过的业务资料。`,
      async validate(candidate, trainingInput) {
        if (!record(candidate) || candidate.challengeId !== challengeId) return { valid: false, errorCode: "MASTERY_CHALLENGE_ID_INVALID" };
        if (typeof candidate.context !== "string" || candidate.context.trim().length < 8) return { valid: false, errorCode: "MASTERY_CONTEXT_REQUIRED" };
        const trainingHash = await sha256Json(trainingInput);
        const candidateHash = await sha256Json(candidate.input);
        if (candidateHash === trainingHash) return { valid: false, errorCode: "MASTERY_INPUT_REUSED", candidateHash, trainingHash };
        const trainingContext = typeof trainingInput.context === "string" ? trainingInput.context.trim() : "";
        if (trainingContext && candidate.context.trim() === trainingContext) return { valid: false, errorCode: "MASTERY_CONTEXT_REUSED", candidateHash, trainingHash };
        if (usedContexts.has(candidate.context.trim())) return { valid: false, errorCode: "MASTERY_CONTEXT_REUSED", candidateHash, trainingHash };
        const validated: ExerciseValidation<Phase32ExerciseOutput> = await definition.validate(candidate.input, {
          exerciseId: definition.exerciseId,
          status: "READY",
          retriesUsed: 0,
          attempts: [],
        });
        if (!validated.valid || !validated.output) return { valid: false, errorCode: validated.errorCode ?? "MASTERY_VALIDATION_FAILED", details: validated.details, candidateHash, trainingHash };
        usedContexts.add(candidate.context.trim());
        return {
          valid: true,
          output: validated.output,
          candidateHash,
          trainingHash,
          details: { challengeId, context: candidate.context, independentValidator: `${definition.unitId}:mastery` },
        };
      },
    };
    return [definition.unitId, challenge];
  })) as Readonly<Record<string, MasteryChallengeDefinition>>;
}
