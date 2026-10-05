export interface MigrationInventory {
  entries: Array<{ path: string; [key: string]: unknown }>;
  generated_from: Record<string, unknown>;
  [key: string]: unknown;
}

export function loadMigrationInventory(rootDir: string): MigrationInventory;
