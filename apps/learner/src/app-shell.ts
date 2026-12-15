import { createProductShell } from "./product-shell";
import { createVerticalSlice } from "./vertical-slice";
import { createPhase32Shell } from "./phase32-shell";

export type AppEntry = "PHASE32" | "PHASE2_LEGACY";

export function resolveAppEntry(params: URLSearchParams): AppEntry {
  return params.get("shell") === "phase2" ? "PHASE2_LEGACY" : "PHASE32";
}

export function createAppShell(root: HTMLElement): void {
  const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
  if (resolveAppEntry(params) === "PHASE2_LEGACY") createVerticalSlice(root);
  else if (params.get("phase3") === "e2e") createProductShell(root);
  else createPhase32Shell(root);
}
