// Ambient types for the cohesion migration inventory loader (plain .mjs, consumed by tests).
export interface MigrationInventory {
  entries: unknown[];
  [key: string]: unknown;
}

export function loadMigrationInventory(rootDir: string): MigrationInventory;
