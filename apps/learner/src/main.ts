import { createAppShell } from "./app-shell";

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("APP_ROOT_MISSING");
void createAppShell(root);
