import type { Phase320CharacterState } from "../../../packages/course-schema/src/phase320-product";

export interface GuideState {
  phase: "LOADING" | "READY" | "ERROR" | "SAVED" | "SUCCESS";
  message: string;
  characterState?: Phase320CharacterState;
  event?: string;
}

import { PHASE4_CHARACTER_REGISTRY, phase4CharacterActionPath } from "../../../packages/course-schema/src/phase4-visual-registry";

const GUIDES = [
  {
    testId: "character-peipei",
    name: "培培",
    role: "目标向导",
    characterId: "peipei" as const,
    actionId: "peipei_pointing",
    message: "先把目标、资料和输出结构说清楚。",
  },
  {
    testId: "character-xiaohei",
    name: "小黑",
    role: "证据搭档",
    characterId: "xiaohei" as const,
    actionId: "xiaohei_observe",
    message: "每次运行都留下证据；失败也能成为下一步线索。",
  },
] as const;

const esc = (value: string): string => value
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;");

function actionForState(characterId: "peipei" | "xiaohei", phase: GuideState["phase"], characterState?: Phase320CharacterState): string {
  if (characterState) {
    if (characterState === "IDLE" || characterState === "SLEEP") return characterId === "peipei" ? "peipei_idle" : "xiaohei_sleep";
    if (characterState === "WALK") return characterId === "peipei" ? "peipei_walk" : "xiaohei_walk";
    if (characterState === "TALK" || characterState === "EXPLAIN") return characterId === "peipei" ? "peipei_explain" : "xiaohei_observe";
    if (characterState === "THINK") return characterId === "peipei" ? "peipei_think" : "xiaohei_think";
    if (characterState === "HINT") return characterId === "peipei" ? "peipei_pointing" : "xiaohei_warning";
    if (characterState === "FAILURE") return characterId === "peipei" ? "peipei_confused" : "xiaohei_warning";
    if (characterState === "SUCCESS" || characterState === "CELEBRATE") return characterId === "peipei" ? "peipei_celebrate" : "xiaohei_celebrate";
  }
  if (characterId === "peipei") {
    if (phase === "ERROR") return "peipei_confused";
    if (phase === "SUCCESS" || phase === "SAVED") return "peipei_celebrate";
    if (phase === "LOADING") return "peipei_think";
    return "peipei_pointing";
  }
  if (phase === "ERROR") return "xiaohei_warning";
  if (phase === "SUCCESS" || phase === "SAVED") return "xiaohei_celebrate";
  if (phase === "LOADING") return "xiaohei_think";
  return "xiaohei_observe";
}

function animationForState(state: Phase320CharacterState | GuideState["phase"]): { name: string; duration: number; keyframes: Keyframe[] } {
  if (state === "WALK") return { name: "walk", duration: 720, keyframes: [{ transform: "translateX(-8px)" }, { transform: "translateX(8px)" }, { transform: "translateX(0)" }] };
  if (state === "THINK") return { name: "think", duration: 900, keyframes: [{ transform: "scale(1) rotate(0)" }, { transform: "scale(1.04) rotate(-3deg)" }, { transform: "scale(1) rotate(0)" }] };
  if (state === "TALK" || state === "EXPLAIN") return { name: "talk", duration: 540, keyframes: [{ transform: "translateY(2px)" }, { transform: "translateY(-4px)" }, { transform: "translateY(0)" }] };
  if (state === "HINT") return { name: "hint", duration: 820, keyframes: [{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }] };
  if (state === "SUCCESS" || state === "CELEBRATE") return { name: "celebrate", duration: 760, keyframes: [{ transform: "translateY(0) rotate(0)" }, { transform: "translateY(-12px) rotate(-5deg)" }, { transform: "translateY(-3px) rotate(5deg)" }, { transform: "translateY(0) rotate(0)" }] };
  if (state === "FAILURE" || state === "ERROR") return { name: "failure", duration: 420, keyframes: [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }] };
  if (state === "SLEEP") return { name: "sleep", duration: 900, keyframes: [{ opacity: 1 }, { opacity: .55 }, { opacity: 1 }] };
  return { name: "idle", duration: 420, keyframes: [{ transform: "translateY(0)" }, { transform: "translateY(-2px)" }, { transform: "translateY(0)" }] };
}

function playCharacterAnimation(stage: HTMLElement, state: Phase320CharacterState | GuideState["phase"], reducedMotion: boolean): void {
  stage.dataset.animationStatus = reducedMotion ? "SKIPPED_REDUCED_MOTION" : "PLAYING";
  const spec = animationForState(state);
  stage.dataset.animationName = spec.name;
  stage.dataset.animationDuration = String(spec.duration);
  stage.getAnimations?.().forEach(animation => animation.cancel());
  if (reducedMotion || typeof stage.animate !== "function") {
    stage.dataset.animationStatus = "SKIPPED";
    return;
  }
  const animation = stage.animate(spec.keyframes, { duration: spec.duration, easing: "cubic-bezier(.2,.8,.2,1)", fill: "both" });
  animation.onfinish = () => { stage.dataset.animationStatus = "COMPLETED"; };
}

/** Render a state-bound Phase 4 action asset; legacy PNGs are not runtime fallbacks. */
export function renderCharacterGuide(container: HTMLElement, state: GuideState, reducedMotion = false): void {
  container.innerHTML = GUIDES.map(guide => {
    const actionId = actionForState(guide.characterId, state.phase, state.characterState);
    const character = PHASE4_CHARACTER_REGISTRY.find(item => item.characterId === guide.characterId);
    const action = character?.actions.find(item => item.actionId === actionId);
    return `
    <article class="guide-card character-card character-card--${guide.characterId}" data-testid="${guide.testId}" data-visual-source="PHASE4_IMAGEGEN_ACTION" data-character-id="${guide.characterId}" data-action-id="${actionId}" data-character-state="${state.characterState ?? state.phase}" data-character-event="${esc(state.event ?? "render")}">
      <div class="guide-avatar character-stage" data-asset-reference="${action?.assetId ?? actionId}" data-asset-status="FINAL" data-animation-name="pending" data-animation-status="QUEUED" aria-hidden="true">
        <span class="character-glow"></span><img class="guide-avatar__art character-art ${action?.motionClass ?? "is-idle"}" src="${phase4CharacterActionPath(guide.characterId, actionId)}" alt="${esc(guide.name)}" loading="eager" decoding="async" />
        <span data-testid="${guide.testId}-fallback" class="fallback-symbol" hidden>${guide.testId === "character-peipei" ? "✦" : "●"}</span>
      </div>
      <div>
        <strong>${guide.name}</strong><span class="guide-role">${guide.role}</span>
        <p>${esc(guide.testId === "character-peipei" ? guide.message : state.phase === "ERROR" ? "先停下来检查证据，再决定下一步。" : state.message)}</p>
        <small data-testid="${guide.testId}-asset-label">Phase 4 动作 · ${action?.label ?? actionId} · 本地离线</small>
      </div>
    </article>`;
  }).join("");
  container.querySelectorAll<HTMLElement>(".character-stage").forEach(stage => playCharacterAnimation(stage, state.characterState ?? state.phase, reducedMotion));
  container.querySelectorAll<HTMLImageElement>(".character-art").forEach(image => image.addEventListener("error", () => {
    image.hidden = true;
    image.closest(".character-stage")?.classList.add("has-asset-fallback");
    image.closest(".character-stage")?.querySelector<HTMLElement>("[data-testid$='-fallback']")?.removeAttribute("hidden");
  }));
}
