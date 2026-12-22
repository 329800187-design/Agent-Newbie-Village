import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    // Real Pyodide is a heavyweight local runtime. Keep integration files
    // serial so independent Vitest workers do not compete for WASM startup
    // and turn bounded execution into spurious request timeouts. The worker
    // lifecycle suite still exercises parallel requests explicitly.
    fileParallelism: false,
    include: ["tests/**/*.test.ts", "tests/**/*.test.js"],
  },
});
