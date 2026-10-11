// Ambient types for the cohesion inventory loader (plain .mjs, consumed by tests).
export interface MigrationInventory {
  entries: Array<{ path: string; [key: string]: unknown }>;
  generated_from: {
    migration_count: number;
    shards: string[];
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export function loadMigrationInventory(rootDir: string): MigrationInventory;
