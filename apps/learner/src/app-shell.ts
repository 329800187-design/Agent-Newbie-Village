import { createVerticalSlice } from "./vertical-slice";

export function createAppShell(root: HTMLElement): void {
  createVerticalSlice(root);
}

