/** Agent 新手村 3.2.4 product boundary. */

export const PHASE324_RELEASE_VERSION = "3.2.4" as const;
export const PHASE324_PRODUCT_VERSION = "agent-village-3.2.4-product-v1" as const;
export const PHASE324_PROGRESS_MIGRATION_KEY = "course-migration/agent-village-3.2.4" as const;
export const PHASE324_THEME_ID = "village-warm" as const;
export const PHASE324_LEGACY_PRODUCT_VERSIONS = [
  "agent-village-3.2.3-product-v1",
  "agent-village-3.2.2-product-v1",
] as const;

export interface Phase324SettingsMigration {
  changed: boolean;
  previousTheme: unknown;
  nextTheme: typeof PHASE324_THEME_ID;
}

/**
 * Keep the old `settings.theme` key readable, but stop writing the retired
 * night-theme value.  The function is intentionally narrow so it cannot
 * rewrite learner progress or delete historical receipts.
 */
export function migratePhase324Settings(settings: Record<string, unknown>): Phase324SettingsMigration {
  const previousTheme = settings.theme;
  const changed = previousTheme !== PHASE324_THEME_ID;
  settings.theme = PHASE324_THEME_ID;
  return { changed, previousTheme, nextTheme: PHASE324_THEME_ID };
}
