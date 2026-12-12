export function createAppShell(root: HTMLElement): void {
  root.innerHTML = `
    <main data-app="learner-scaffold-v0">
      <h1>Agent 新手村 2.0 · learner-scaffold-v0</h1>
      <p data-testid="app-health">LOCAL_HTTP_READY</p>
      <p>Phase 2 最小 TypeScript/Vite 工程脚手架。</p>
    </main>
  `;
}

