# Phase 2 learner prototype usage

This package is the first owner-review prototype for “工作资料整理与结构化简报”. It uses only the built-in fictional fixtures and `MockProvider`; it does not read local user files, call a real provider, send network requests, or write the formal save schema.

## Start from source

```bash
cd /Users/mac/Documents/ChatGPT/软件/.worktrees/phase2-foundation
PATH=/opt/homebrew/opt/node@20/bin:$PATH npm run dev:learner
```

Open `http://127.0.0.1:4173/` in a browser.

## Start the built artifact

```bash
cd /Users/mac/Documents/ChatGPT/软件/.worktrees/phase2-foundation
PATH=/opt/homebrew/opt/node@20/bin:$PATH npm run build:learner
PATH=/opt/homebrew/opt/node@20/bin:$PATH python3 -m http.server 4174 --directory dist/learner --bind 127.0.0.1
```

Open `http://127.0.0.1:4174/`. The built ES module is intentionally served over local HTTP; opening the generated `index.html` through `file://` is not supported by the browser module security model and is recorded in `evidence/browser/file-protocol-check.log`.

## Review flow

1. Inspect the four fixture files.
2. Keep the default `goal`, `sources`, `constraints`, and output fields.
3. Click “注入 OUTPUT_SCHEMA_MISSING”. The field is cleared and the completion button remains locked.
4. Edit `output_schema` to `summary,facts,unknowns,next_steps`.
5. Run again, inspect the evidence and artifact preview, complete the prototype, and export `artifact-manifest.json`.
6. Refresh the page to verify prototype persistence and click completion again to verify idempotency.

The 60-minute value is a design target, not a user-validated pass condition. The current build is waiting for owner experience.
