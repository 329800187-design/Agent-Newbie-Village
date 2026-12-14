import { createProductShell } from "./product-shell";
import { createVerticalSlice } from "./vertical-slice";
import { createPhase31Shell } from "./phase31-shell";

export function createAppShell(root: HTMLElement): void {
  const legacy = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("shell") === "phase2";
  const phase31Mode = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("phase31") : null;
  const phase31 = phase31Mode === "e2e" || phase31Mode === "novice";
  if (legacy) createVerticalSlice(root);
  else if (phase31) createPhase31Shell(root);
  else createProductShell(root);
}
