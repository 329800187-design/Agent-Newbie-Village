import { createProductShell } from "./product-shell";
import { createVerticalSlice } from "./vertical-slice";

export function createAppShell(root: HTMLElement): void {
  const legacy = typeof window !== "undefined" && new URLSearchParams(window.location.search).get("shell") === "phase2";
  if (legacy) createVerticalSlice(root);
  else createProductShell(root);
}
