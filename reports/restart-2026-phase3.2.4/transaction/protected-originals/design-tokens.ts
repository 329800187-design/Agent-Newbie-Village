/**
 * Agent 新手村 3.2.4 visual contract.
 *
 * Every learner surface consumes this token sheet.  Page-specific rules may
 * still describe layout, but they must not introduce another palette.
 */
export const WARM_THEME_BASE = `
:root {
  color-scheme: light;
  --color-cream: #f6efe3;
  --color-oatmeal: #e8dccb;
  --color-ivory: #fffaf0;
  --color-terracotta: #c96e45;
  --color-terracotta-dark: #9e4f31;
  --color-honey: #d99a2b;
  --color-honey-soft: #f4e2b5;
  --color-sage: #839a72;
  --color-sage-dark: #526b4b;
  --color-sage-soft: #dbe7d2;
  --color-coffee: #4a3428;
  --color-coffee-muted: #765849;
  --color-border: #d8c6b1;
  --color-border-strong: #bda58e;
  --color-danger: #a94f3d;
  --color-danger-soft: #f4d8d0;
  --surface-page: var(--color-cream);
  --surface-raised: rgba(255, 250, 240, .94);
  --surface-card: var(--color-ivory);
  --surface-inset: #f0e6d7;
  --shadow-soft: 0 14px 32px rgba(88, 58, 38, .12);
  --shadow-focus: 0 0 0 3px rgba(217, 154, 43, .25);
  --radius-card: 16px;
  --radius-control: 10px;
  --font-body: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-display: Georgia, "Songti SC", serif;
  font-family: var(--font-body);
  color: var(--color-coffee);
  background: var(--surface-page);
}

*, *::before, *::after { box-sizing: border-box; }
html { min-width: 320px; background: var(--surface-page); }
body {
  margin: 0;
  min-width: 320px;
  color: var(--color-coffee);
  background:
    radial-gradient(circle at 92% -10%, rgba(217, 154, 43, .18), transparent 35%),
    linear-gradient(145deg, var(--color-cream), #efe1cf 58%, #e4d2bd);
}
button, input, textarea, select { font: inherit; }
button {
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 999px;
  background: var(--color-terracotta);
  color: var(--color-ivory);
  font-weight: 800;
  padding: .7rem 1rem;
  transition: background-color .16s ease, border-color .16s ease, box-shadow .16s ease, transform .16s ease;
}
button:hover:not(:disabled) { background: var(--color-terracotta-dark); transform: translateY(-1px); }
button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible { outline: none; box-shadow: var(--shadow-focus); }
button.secondary { background: var(--color-honey); color: var(--color-coffee); }
button.secondary:hover:not(:disabled) { background: #bd7f1c; }
button.ghost { background: transparent; color: var(--color-sage-dark); border-color: var(--color-border-strong); }
button.ghost:hover:not(:disabled) { background: var(--color-sage-soft); }
button:disabled { opacity: .48; cursor: not-allowed; transform: none; }
input, textarea, select {
  width: 100%;
  color: var(--color-coffee);
  background: var(--color-ivory);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-control);
  padding: .7rem;
}
textarea { min-height: 120px; resize: vertical; }
pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  color: var(--color-coffee);
  background: var(--surface-inset);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-control);
  padding: .8rem;
  max-height: 330px;
  overflow: auto;
}
h1, h2, h3 { color: var(--color-coffee); }
h1, h2 { font-family: var(--font-display); }
.app-shell, .loading-shell, .error-shell {
  width: min(1440px, 100%);
  margin: 0 auto;
  padding: clamp(1rem, 3vw, 2.5rem);
}
.loading-shell, .error-shell { min-height: 100vh; display: grid; align-content: center; }
.eyebrow { color: var(--color-sage-dark); font-size: .75rem; letter-spacing: .09em; text-transform: uppercase; }
.small { color: var(--color-coffee-muted); font-size: .85rem; }
.section-heading, .workbench-heading, .panel-title { display: flex; justify-content: space-between; gap: 1rem; align-items: flex-start; }
.actions, .product-nav, .lab-nav, .lesson-actions { display: flex; flex-wrap: wrap; gap: .5rem; }

@media (max-width: 820px) {
  .product-nav { overflow-x: auto; justify-content: flex-start; flex-wrap: nowrap; padding-bottom: .25rem; scrollbar-width: thin; }
  .product-nav button { flex: 0 0 auto; min-height: 2.5rem; }
}
@media (max-width: 420px) {
  .app-shell, .loading-shell, .error-shell { padding: .8rem; }
  button { padding: .62rem .78rem; }
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .001ms !important; animation-iteration-count: 1 !important; scroll-behavior: auto !important; transition-duration: .001ms !important; }
}
`;

/**
 * This block is intentionally last in every page stylesheet.  Historical
 * phase rules keep their layout and animation, while these selectors move the
 * visual surface to the single warm palette.
 */
export const WARM_THEME_OVERRIDES = `
:root { color-scheme: light; color: var(--color-coffee); background: var(--surface-page); }
body { color: var(--color-coffee); background: var(--surface-page); }
.hero, .map-section, .current-section, .workbench-section, .lab-section,
.projects-section, .progress-section, .knowledge-section, .settings-section,
.hero, .panel, .workbench-main, .project-card, .lesson-renderer > section,
.lesson-renderer > details, .exercise-renderer {
  color: var(--color-coffee);
  background: var(--surface-raised);
  border-color: var(--color-border);
  box-shadow: var(--shadow-soft);
}
.hero h1, .hero h2, .hero h3, .map-section h2, .map-section h3,
.current-section h2, .workbench-section h2, .workbench-section h3,
.projects-section h2, .settings-section h2, .panel h3 { color: var(--color-coffee); }
.hero-state, .status-line, .progress-grid span, .offline-badge, .quality-score { color: var(--color-sage-dark); }
.eyebrow { color: var(--color-sage-dark); }
.small, .empty-state, .world-card__header p, .map-node__body small, .field-label,
.lesson-renderer small, .exercise-field small { color: var(--color-coffee-muted); }
.guide-card, .world-card, .lesson-grid > div, .progress-grid > div,
.map-node, .tech-card, .project-card, .workbench-main, .panel,
.lesson-scaffold, .lesson-minimum-example, .lesson-independent,
.phase323-lesson-body__grid section, .phase323-lesson-body__activity,
.phase323-support-ladder, .phase323-scenario-guide, .workflow-live-trace,
.phase322-action-card__grid p, .phase322-action-card, .teaching-contract > section,
.mode-contract, .guided-action, .independent-proof, .workbench-link,
.python-practice-flow, .ai-competency-card, .unit-quality-card, .lab-boundary {
  color: var(--color-coffee);
  background: var(--color-ivory);
  border-color: var(--color-border);
}
.map-node { color: var(--color-coffee); }
.map-node.is-selected, .map-node[data-status="AVAILABLE"], .map-node[data-status="IN_PROGRESS"] { border-color: var(--color-honey); box-shadow: var(--shadow-focus); }
.map-node[data-status="COMPLETED"], .map-node[data-status="MASTERED"] { border-color: var(--color-sage); }
.map-node[data-status="FAILED"] { border-color: var(--color-danger); }
.map-node__orb, .map-node__number { background: var(--color-honey-soft); color: var(--color-coffee); border-color: var(--color-honey); }
.saved-pill, .status-pill, .xp-badge { color: var(--color-coffee); background: var(--color-sage-soft); border: 1px solid var(--color-sage); }
.status-pill, .xp-badge { background: var(--color-honey-soft); border-color: var(--color-honey); }
.guide-avatar { background: var(--color-oatmeal); color: var(--color-coffee); border-color: var(--color-border-strong); }
.guide-role, .route-card__label, .logic-preview { color: var(--color-terracotta-dark); }
.guide-card p, .lesson-renderer p, .phase323-lesson-body p, .phase323-lesson-body ol,
.teaching-contract p, .mode-contract p, .guided-action p, .independent-proof p,
.workbench-link p, .phase322-action-card p, .lab-boundary p { color: var(--color-coffee-muted); }
.hint-box, .diagnosis, .novice-support__feedback { color: var(--color-coffee); background: var(--color-honey-soft); border-left-color: var(--color-honey); }
.error-box, .error-shell pre { color: var(--color-danger); background: var(--color-danger-soft); border-color: var(--color-danger); }
.phase323-support-ladder[data-failure-level="COMPLETED"], .mastery-panel { border-color: var(--color-sage); background: var(--color-sage-soft); }
.phase323-support-ladder[data-failure-level="STUCK"] { border-color: var(--color-danger); background: var(--color-danger-soft); }
.workflow-canvas, .environment-grid, .fixture-grid article, .readonly-fixture { background: var(--surface-inset); border-color: var(--color-border-strong); }
.workflow-node { background: var(--color-oatmeal); color: var(--color-coffee); border-color: var(--color-border-strong); }
.workflow-node__type, .workflow-live-trace li b { color: var(--color-terracotta-dark); }
.phase5-onboarding, .daily-workshop, .experience-status, .learning-feedback, .world-boss-gallery, .workbench-landing {
  color: var(--color-coffee); background: var(--surface-raised); border-color: var(--color-border);
}
.phase5-onboarding h2, .daily-workshop h2, .world-boss-gallery h3, .workbench-landing h3 { color: var(--color-coffee); }
.phase5-onboarding p, .daily-workshop__hero p, .world-boss-gallery p, .learning-feedback__copy p { color: var(--color-coffee-muted); }
.phase5-onboarding__progress span, .overall-progress span, .world-progress__track span { background: linear-gradient(90deg, var(--color-sage), var(--color-honey)); }
.phase5-onboarding__meta strong, .phase5-onboarding small, .daily-workshop__why small, .first-success-step small { color: var(--color-sage-dark); }
.boss-challenge { background: var(--color-oatmeal); border-color: var(--color-terracotta); color: var(--color-coffee); }
.boss-challenge h2, .boss-challenge__ability { color: var(--color-terracotta-dark); }
.world-map-pin { color: var(--color-coffee); background: var(--color-ivory); border-color: var(--color-border-strong); }
.world-map-pin--open { border-color: var(--color-terracotta); }
.world-map-pin--cleared { border-color: var(--color-sage); }
.world-map-pin__orb { background: var(--color-honey-soft); border-color: var(--color-honey); color: var(--color-coffee); }
.continuous-map__canvas { background: linear-gradient(135deg, rgba(255,250,240,.8), rgba(232,220,203,.8)); }
.continuous-map__path path { stroke: var(--color-sage); }
.world-map-pin__label strong, .world-map-pin__boss { color: var(--color-coffee); }
.product-nav { border-bottom-color: var(--color-border); }
`;

export function warmThemeStyle(extra = ""): string {
  return `${WARM_THEME_BASE}${extra}${WARM_THEME_OVERRIDES}`;
}
