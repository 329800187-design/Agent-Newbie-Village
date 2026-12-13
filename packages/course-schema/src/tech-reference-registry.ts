export type TechLifecycleStatus = "ACTIVE" | "OPTIONAL_NOT_BUNDLED" | "MAINTENANCE";

export interface TechReference {
  readonly id: string;
  readonly name: string;
  readonly officialUrl: string;
  readonly version: string;
  readonly verifiedDate: string;
  readonly stableConcepts: readonly string[];
  readonly license: string;
  readonly lifecycleStatus: TechLifecycleStatus;
  /** This registry is documentation metadata and never a runtime dependency. */
  readonly runtimeDependency: false;
}

export const TECH_REFERENCE_REGISTRY: readonly TechReference[] = [
  {
    id: "typescript",
    name: "TypeScript",
    officialUrl: "https://www.typescriptlang.org/docs/",
    version: "5.9.3",
    verifiedDate: "2026-12-13",
    stableConcepts: ["strict type checking", "ES modules", "type-only imports"],
    license: "Apache-2.0",
    lifecycleStatus: "ACTIVE",
    runtimeDependency: false,
  },
  {
    id: "vite",
    name: "Vite",
    officialUrl: "https://vite.dev/guide/",
    version: "7.3.7",
    verifiedDate: "2026-12-13",
    stableConcepts: ["development server", "static asset serving", "production build"],
    license: "MIT",
    lifecycleStatus: "ACTIVE",
    runtimeDependency: false,
  },
  {
    id: "vitest",
    name: "Vitest",
    officialUrl: "https://vitest.dev/guide/",
    version: "4.1.12",
    verifiedDate: "2026-12-13",
    stableConcepts: ["deterministic test runner", "fake timers", "module isolation"],
    license: "MIT",
    lifecycleStatus: "ACTIVE",
    runtimeDependency: false,
  },
  {
    id: "playwright-core",
    name: "Playwright",
    officialUrl: "https://playwright.dev/docs/intro",
    version: "1.61.1",
    verifiedDate: "2026-12-13",
    stableConcepts: ["browser automation", "locators", "browser contexts"],
    license: "Apache-2.0",
    lifecycleStatus: "ACTIVE",
    runtimeDependency: false,
  },
  {
    id: "indexeddb",
    name: "Indexed Database API",
    officialUrl: "https://w3c.github.io/IndexedDB/",
    version: "Living Standard",
    verifiedDate: "2026-12-13",
    stableConcepts: ["object stores", "transactions", "durable browser storage"],
    license: "W3C Document License",
    lifecycleStatus: "ACTIVE",
    runtimeDependency: false,
  },
  {
    id: "web-workers",
    name: "Web Workers",
    officialUrl: "https://html.spec.whatwg.org/multipage/workers.html",
    version: "Living Standard",
    verifiedDate: "2026-12-13",
    stableConcepts: ["worker isolation", "message passing", "explicit termination"],
    license: "WHATWG Living Standard",
    lifecycleStatus: "ACTIVE",
    runtimeDependency: false,
  },
  {
    id: "pyodide",
    name: "Pyodide",
    officialUrl: "https://pyodide.org/en/stable/",
    version: "314.0.8",
    verifiedDate: "2026-12-13",
    stableConcepts: ["Python in WebAssembly", "Web Worker execution", "package loading boundary"],
    license: "MPL-2.0",
    lifecycleStatus: "OPTIONAL_NOT_BUNDLED",
    runtimeDependency: false,
  },
] as const;

export function findTechReference(id: string): TechReference | undefined {
  return TECH_REFERENCE_REGISTRY.find((entry) => entry.id === id);
}
