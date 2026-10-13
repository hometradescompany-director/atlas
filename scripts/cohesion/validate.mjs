import { createHash } from 'node:crypto'
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { loadMigrationInventory } from './inventory.mjs'

const EVIDENCE_STANDINGS = new Set([
  'confirmed',
  'corroborated_inference',
  'tentative_inference',
  'unresolved',
])
const CONTRADICTION_STATUSES = new Set([
  'standing_inquiry',
  'governed_unresolved',
  'resolved_by_evidence',
])
const FIXED_DISPOSITIONS = new Set(['fixed', 'already_fixed'])
const RIGHTS_SCHEMA = "atlas-rights-boundary-record/v1";
const RIGHTS_LICENSOR = "Home Trades Company Pty Ltd";
const REQUIRED_RIGHTS_ARTIFACTS = {
  license_notice: "LICENSE.md",
  readme: "README.md",
  doctrine: "mem/doctrine/stewarded-contribution.md",
  collaboration_rider: "docs/legal/AI-COLLABORATION-RIDER.md",
  provenance_record: "mem/changes/ACR-2026-0002-stewarded-contribution.json",
};
const REQUIRED_RIGHTS_REFS = {
  doctrine_ref: "mem://doctrine/stewarded-contribution",
  provenance_ref: "mem://changes/ACR-2026-0002-stewarded-contribution",
};

function issue(code, message, ref) {
  return ref ? { code, message, ref } : { code, message }
}

function entriesOf(value, key = 'entries') {
  return Array.isArray(value?.[key]) ? value[key] : []
}

function lstatIfPresent(path) {
  try {
    return lstatSync(path);
  } catch (error) {
    if (error.code === "ENOENT") return undefined;
    throw error;
  }
}

function ignoredMigrationPaths(rootDir, paths) {
  if (!paths.length || !existsSync(join(rootDir, ".git"))) return new Set();
  const input = `${paths.join("\0")}\0`;
  try {
    const output = execFileSync("git", ["check-ignore", "-z", "--stdin"], {
      cwd: rootDir,
      encoding: "utf8",
      input,
      stdio: ["pipe", "pipe", "ignore"],
    });
    return new Set(output.split("\0").filter(Boolean));
  } catch (error) {
    if (error.status === 1) return new Set();
    throw error;
  }
}

function liveMigrationPaths(rootDir, errors) {
  const supabaseDir = join(rootDir, "supabase");
  const supabaseStat = lstatIfPresent(supabaseDir);
  if (!supabaseStat) return [];
  if (supabaseStat.isSymbolicLink() || !supabaseStat.isDirectory()) {
    errors.push(
      issue("migration.unsafe_directory", "Supabase migration parent must be a directory."),
    );
    return [];
  }

  const directory = join(supabaseDir, "migrations");
  const directoryStat = lstatIfPresent(directory);
  if (!directoryStat) return [];
  if (directoryStat.isSymbolicLink() || !directoryStat.isDirectory()) {
    errors.push(
      issue("migration.unsafe_directory", "Migration directory must be a regular directory."),
    );
    return [];
  }

  const names = readdirSync(directory)
    .filter((item) => item.endsWith(".sql"))
    .sort();
  const canonicalPaths = names.filter((name) =>
    /^\d{14}_[A-Za-z0-9][A-Za-z0-9._-]*\.sql$/.test(name),
  );
  const ignoredPaths = ignoredMigrationPaths(
    rootDir,
    canonicalPaths.map((name) => `supabase/migrations/${name}`),
  );
  const paths = [];
  for (const name of names) {
    const repositoryPath = `supabase/migrations/${name}`;
    if (!/^\d{14}_[A-Za-z0-9][A-Za-z0-9._-]*\.sql$/.test(name)) {
      errors.push(
        issue("migration.invalid_filename", "Migration filename is not canonical.", repositoryPath),
      );
      continue;
    }
    if (ignoredPaths.has(repositoryPath)) {
      errors.push(
        issue("migration.ignored", "Migration files cannot be ignored.", repositoryPath),
      );
      continue;
    }
    const stat = lstatSync(join(directory, name));
    if (stat.isSymbolicLink()) {
      errors.push(
        issue(
          "migration.symlink_detected",
          "Migration files cannot be symbolic links.",
          repositoryPath,
        ),
      );
      continue;
    }
    if (!stat.isFile()) {
      errors.push(
        issue(
          "migration.not_regular_file",
          "Migration path must be a regular file.",
          repositoryPath,
        ),
      );
      continue;
    }
    paths.push(repositoryPath);
  }
  return paths;
}

function migrationDigests(rootDir, repositoryPath) {
  const match = /^supabase\/migrations\/([^/\\]+\.sql)$/.exec(repositoryPath);
  if (!match || !/^\d{14}_[A-Za-z0-9][A-Za-z0-9._-]*\.sql$/.test(match[1])) {
    throw new Error(`Migration path is not canonical: ${repositoryPath}`);
  }

  const root = resolve(rootDir);
  const supabaseDir = join(root, "supabase");
  const directory = join(supabaseDir, "migrations");
  const filePath = resolve(root, repositoryPath);
  const relativeFilePath = relative(directory, filePath);
  if (
    !relativeFilePath ||
    relativeFilePath !== match[1] ||
    isAbsolute(relativeFilePath) ||
    relativeFilePath.startsWith("..")
  ) {
    throw new Error(`Migration path escapes its directory: ${repositoryPath}`);
  }

  for (const path of [supabaseDir, directory]) {
    const stat = lstatSync(path);
    if (stat.isSymbolicLink() || !stat.isDirectory()) {
      throw new Error(`Migration path traverses an unsafe directory: ${repositoryPath}`);
    }
  }
  const fileStat = lstatSync(filePath);
  if (fileStat.isSymbolicLink() || !fileStat.isFile()) {
    throw new Error(`Migration path is not a regular file: ${repositoryPath}`);
  }

  const content = readFileSync(filePath);
  return {
    gitBlobSha: createHash("sha1").update(`blob ${content.length}\0`).update(content).digest("hex"),
    contentSha256: createHash("sha256").update(content).digest("hex"),
  };
}

function duplicateIds(collections) {
  const seen = new Set()
  const duplicates = new Set()
  for (const entries of collections) {
    for (const entry of entries) {
      if (!entry || typeof entry.id !== 'string') continue
      if (seen.has(entry.id)) duplicates.add(entry.id)
      seen.add(entry.id)
    }
  }
  return [...duplicates].sort()
}

function validBoundary(boundary) {
  return (
    boundary &&
    Array.isArray(boundary.permitted) &&
    Array.isArray(boundary.prohibited) &&
    boundary.permitted.length > 0 &&
    boundary.prohibited.length > 0
  )
}

export function validateRightsBoundary({ rootDir, packageJson, rights }) {
  const errors = [];
  const record = rights?.record ?? {};

  if (rights?.schema !== RIGHTS_SCHEMA) {
    errors.push(issue("schema.rights", "Invalid rights-boundary schema."));
  }
  if (record.licensor !== RIGHTS_LICENSOR) {
    errors.push(
      issue(
        "rights.licensor",
        "Rights boundary must name Home Trades Company Pty Ltd as licensor.",
      ),
    );
  }
  if (packageJson?.private !== true) {
    errors.push(
      issue("rights.package_not_private", "Atlas package metadata must remain explicitly private."),
    );
  }
  if (packageJson?.license !== "UNLICENSED") {
    errors.push(issue("rights.package_license", "Atlas package metadata must declare UNLICENSED."));
  }
  if (record.public_rights_granted !== false) {
    errors.push(
      issue("rights.public_grant", "The approved rights boundary grants no public rights."),
    );
  }
  if (record.existing_platform_contracts_superseded !== false) {
    errors.push(
      issue(
        "rights.platform_contract_supersession",
        "Repository terms must not claim to supersede existing platform contracts.",
      ),
    );
  }
  if (record.rider_status !== "draft_unsigned_no_effect") {
    errors.push(
      issue(
        "rights.rider_status",
        "The collaboration rider must remain non-operative until signed.",
      ),
    );
  }
  if (record.status !== "approved_policy" || record.authority_begins_on !== "human_merge") {
    errors.push(
      issue(
        "rights.authority_boundary",
        "Approved policy authority must begin only on human merge.",
      ),
    );
  }

  let rightsArtifactsPresent = 0;
  for (const [key, path] of Object.entries(REQUIRED_RIGHTS_ARTIFACTS)) {
    if (record.artifacts?.[key] !== path) {
      errors.push(
        issue(
          "rights.artifact_path",
          "Rights artifact must remain at its governed repository path.",
          path,
        ),
      );
    }
    if (existsSync(join(rootDir, path))) {
      rightsArtifactsPresent += 1;
    } else {
      errors.push(issue("rights.artifact_missing", "Required rights artifact is missing.", path));
    }
  }

  const indexPath = join(rootDir, "mem", "index.md");
  const index = existsSync(indexPath) ? readFileSync(indexPath, "utf8") : "";
  for (const [field, ref] of Object.entries(REQUIRED_RIGHTS_REFS)) {
    if (record[field] !== ref || !index.includes(ref)) {
      errors.push(
        issue(
          "rights.unindexed_ref",
          "Rights doctrine and provenance records must remain indexed.",
          ref,
        ),
      );
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    metrics: {
      rights_boundary_valid: errors.length === 0 ? 1 : 0,
      rights_artifacts_present: rightsArtifactsPresent,
    },
  };
}

export function validateBaseline({
  rootDir,
  inventory,
  contradictions,
  findings,
  records,
}) {
  const errors = []
  const livePaths = liveMigrationPaths(rootDir, errors)
  const inventoryEntries = entriesOf(inventory)
  const contradictionEntries = entriesOf(contradictions)
  const findingEntries = entriesOf(findings)
  const cohesionRecords = entriesOf(records, 'records')

  if (inventory?.schema !== 'atlas-migration-inventory/v1') {
    errors.push(issue('schema.inventory', 'Invalid migration inventory schema.'))
  }
  if (contradictions?.schema !== 'atlas-contradiction-ledger/v1') {
    errors.push(
      issue('schema.contradictions', 'Invalid contradiction ledger schema.'),
    )
  }
  if (findings?.schema !== 'atlas-critical-findings/v1') {
    errors.push(issue('schema.findings', 'Invalid critical findings schema.'))
  }
  if (records?.schema !== 'atlas-cohesion-record/v1') {
    errors.push(issue('schema.records', 'Invalid cohesion record schema.'))
  }

  const inventoryPaths = inventoryEntries
    .map((entry) => entry?.path)
    .filter((path) => typeof path === 'string')
  const inventoryPathSet = new Set(inventoryPaths)
  const livePathSet = new Set(livePaths)
  const uninventoried = livePaths.filter((path) => !inventoryPathSet.has(path))
  const orphaned = inventoryPaths.filter((path) => !livePathSet.has(path))

  for (const path of uninventoried) {
    errors.push(
      issue(
        'migration.uninventoried',
        'Live migration has no inventory entry.',
        path,
      ),
    )
  }
  for (const path of orphaned) {
    errors.push(
      issue(
        'migration.orphaned_inventory_entry',
        'Inventory entry does not exist in the live corpus.',
        path,
      ),
    )
  }

  const duplicatePaths = inventoryPaths.filter(
    (path, index) => inventoryPaths.indexOf(path) !== index,
  )
  for (const path of [...new Set(duplicatePaths)].sort()) {
    errors.push(
      issue(
        'migration.duplicate_path',
        'Migration path appears more than once.',
        path,
      ),
    )
  }

  for (const entry of inventoryEntries) {
    if (!entry || typeof entry.id !== 'string') {
      errors.push(issue('migration.missing_id', 'Migration entry requires an ID.'))
      continue
    }
    const hasValidBlobSha = /^[0-9a-f]{40}$/.test(entry.git_blob_sha ?? "");
    const hasContentSha256 = entry.content_sha256 !== undefined;
    const hasValidContentSha256 = /^[0-9a-f]{64}$/.test(entry.content_sha256 ?? "");
    if (!hasValidBlobSha) {
      errors.push(
        issue(
          "migration.invalid_git_blob_sha",
          "Migration entry requires a 40-character Git blob SHA.",
          entry.id,
        ),
      );
    }
    if (hasContentSha256 && !hasValidContentSha256) {
      errors.push(
        issue(
          "migration.invalid_content_sha256",
          "Migration content digest must be a 64-character SHA-256.",
          entry.id,
        ),
      );
    }
    if (
      (hasValidBlobSha || hasValidContentSha256) &&
      typeof entry.path === "string" &&
      livePathSet.has(entry.path)
    ) {
      const digests = migrationDigests(rootDir, entry.path);
      if (hasValidBlobSha && digests.gitBlobSha !== entry.git_blob_sha) {
        errors.push(
          issue(
            "migration.git_blob_sha_mismatch",
            "Recorded Git blob SHA does not match the live migration content.",
            entry.path,
          ),
        );
      }
      if (hasValidContentSha256 && digests.contentSha256 !== entry.content_sha256) {
        errors.push(
          issue(
            "migration.content_sha256_mismatch",
            "Recorded SHA-256 does not match the live migration content.",
            entry.path,
          ),
        );
      }
    }
    if (!EVIDENCE_STANDINGS.has(entry.evidence_standing)) {
      errors.push(
        issue(
          'evidence.invalid_standing',
          'Migration evidence standing is invalid.',
          entry.id,
        ),
      )
    }
    if (
      (entry.evidence_standing === 'tentative_inference' ||
        entry.evidence_standing === 'unresolved') &&
      entry.open_debt !== true
    ) {
      errors.push(
        issue(
          'provenance.debt_not_declared',
          'Tentative or unresolved provenance must remain open debt.',
          entry.id,
        ),
      )
    }
  }

  for (const id of duplicateIds([
    inventoryEntries,
    contradictionEntries,
    findingEntries,
    cohesionRecords,
  ])) {
    errors.push(issue('id.duplicate', 'Stable ID is duplicated.', id))
  }

  let governedUnresolved = 0
  let unclassifiedContradictions = 0
  let uncoveredContradictions = 0
  let ungovernedContradictions = 0

  for (const entry of contradictionEntries) {
    if (!entry || typeof entry.id !== 'string') {
      unclassifiedContradictions += 1
      errors.push(
        issue(
          'contradiction.unclassified',
          'Contradiction requires a stable ID.',
        ),
      )
      continue
    }
    if (!CONTRADICTION_STATUSES.has(entry.status)) {
      unclassifiedContradictions += 1
      errors.push(
        issue(
          'contradiction.invalid_status',
          'Contradiction status is invalid.',
          entry.id,
        ),
      )
      continue
    }
    if (!EVIDENCE_STANDINGS.has(entry.evidence_standing)) {
      uncoveredContradictions += 1
      errors.push(
        issue(
          'contradiction.missing_evidence_standing',
          'Contradiction requires a valid evidence standing.',
          entry.id,
        ),
      )
    }
    if (
      entry.status === 'standing_inquiry' ||
      entry.status === 'governed_unresolved'
    ) {
      governedUnresolved += 1
      if (entry.open_debt === true) {
        errors.push(
          issue(
            'contradiction.standing_inquiry_as_debt',
            'Governed doctrinal uncertainty is not provenance debt.',
            entry.id,
          ),
        )
      }
      if (
        !validBoundary(entry.boundary) ||
        typeof entry.next_regeneration_test !== 'string' ||
        entry.next_regeneration_test.trim() === ''
      ) {
        ungovernedContradictions += 1
        errors.push(
          issue(
            'contradiction.ungoverned',
            'Standing inquiry requires a boundary and next regeneration test.',
            entry.id,
          ),
        )
      }
    }
    if (
      entry.status === 'resolved_by_evidence' &&
      (!Array.isArray(entry.resolution_evidence) ||
        entry.resolution_evidence.length === 0)
    ) {
      uncoveredContradictions += 1
      errors.push(
        issue(
          'contradiction.resolution_without_evidence',
          'Resolved contradiction requires resolution evidence.',
          entry.id,
        ),
      )
    }
  }

  for (const entry of findingEntries) {
    if (!entry || typeof entry.id !== 'string') continue
    if (
      FIXED_DISPOSITIONS.has(entry.disposition) &&
      (!Array.isArray(entry.verification_evidence) ||
        entry.verification_evidence.length === 0)
    ) {
      errors.push(
        issue(
          'finding.fixed_without_verification',
          'Fixed findings require verification evidence.',
          entry.id,
        ),
      )
    }
  }

  const boundary = records?.release_boundary ?? {}
  if (boundary.atlas_homeflow_separate !== true) {
    errors.push(
      issue(
        'release.repositories_merged',
        'Atlas and HomeFlow must remain separate.',
      ),
    )
  }
  if (boundary.sync_enabled !== false) {
    errors.push(
      issue(
        'release.sync_enabled',
        'Live synchronisation must be explicitly disabled.',
      ),
    )
  }
  if (boundary.operational_gateway_token_present !== false) {
    errors.push(
      issue(
        'release.operational_token',
        'Operational gateway token presence must be explicitly false.',
      ),
    )
  }
  if (boundary.approved_knowledge_claims !== 0) {
    errors.push(
      issue(
        'release.approved_claims',
        'Approved knowledge claims must be explicitly zero.',
      ),
    )
  }
  if (boundary.hello_world_declared !== false) {
    errors.push(
      issue(
        'release.hello_world',
        'Hello, World declaration must be explicitly false for this baseline.',
      ),
    )
  }

  const conversation = records?.conversation_as_graph
  if (
    conversation &&
    (conversation.status === 'ratified' ||
      conversation.status === 'implemented' ||
      conversation.implemented_primitive === true)
  ) {
    errors.push(
      issue(
        'incubation.conversation_as_graph_promoted',
        'Conversation-as-Graph must remain incubating.',
      ),
    )
  }

  const provenanceDebt = inventoryEntries.filter(
    (entry) =>
      entry?.evidence_standing === 'tentative_inference' ||
      entry?.evidence_standing === 'unresolved',
  ).length
  const corroboratedMigrationPurposes = inventoryEntries.filter(
    (entry) => entry?.evidence_standing === 'corroborated_inference',
  ).length

  const metrics = {
    live_migrations: livePaths.length,
    inventoried_migrations: inventoryPathSet.size,
    uninventoried_migrations: uninventoried.length,
    orphaned_inventory_entries: orphaned.length,
    unclassified_contradictions: unclassifiedContradictions,
    uncovered_contradictions: uncoveredContradictions,
    ungoverned_contradictions: ungovernedContradictions,
    governed_unresolved: governedUnresolved,
    provenance_debt: provenanceDebt,
    corroborated_migration_purposes: corroboratedMigrationPurposes,
    critical_findings: findingEntries.length,
    cohesion_records: cohesionRecords.length,
  }

  return { ok: errors.length === 0, errors, metrics }
}

function readJson(path) {
  if (!existsSync(path)) return undefined
  return JSON.parse(readFileSync(path, 'utf8'))
}

function loadRepositoryBaseline(rootDir) {
  return {
    rootDir,
    inventory: loadMigrationInventory(rootDir),
    contradictions: readJson(
      join(rootDir, 'mem', 'doctrine', 'contradiction-ledger.json'),
    ),
    findings: readJson(
      join(rootDir, 'mem', 'changes', 'critical-findings.json'),
    ),
    records: readJson(
      join(rootDir, 'mem', 'changes', 'ACR-2026-0001-baseline.json'),
    ),
  }
}

function loadRepositoryRights(rootDir) {
  return {
    rootDir,
    packageJson: readJson(join(rootDir, "package.json")),
    rights: readJson(
      join(
        rootDir,
        "mem",
        "changes",
        "ACR-2026-0002-stewarded-contribution.json",
      ),
    ),
  };
}

const modulePath = fileURLToPath(import.meta.url)
const invokedPath = process.argv[1] ? resolve(process.argv[1]) : ''
if (invokedPath === modulePath) {
  const scriptDir = dirname(modulePath)
  const rootDir = resolve(scriptDir, '..', '..')
  const baselineResult = validateBaseline(loadRepositoryBaseline(rootDir));
  const rightsResult = validateRightsBoundary(loadRepositoryRights(rootDir));
  const result = {
    ok: baselineResult.ok && rightsResult.ok,
    errors: [...baselineResult.errors, ...rightsResult.errors],
    metrics: { ...baselineResult.metrics, ...rightsResult.metrics },
  };
  const json = process.argv.includes('--json')
  if (json) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  } else {
    process.stdout.write(
      `${result.ok ? 'PASS' : 'FAIL'} cohesion baseline: ${result.errors.length} error(s)\n`,
    )
    for (const error of result.errors) {
      process.stdout.write(
        `- [${error.code}] ${error.message}${error.ref ? ` (${error.ref})` : ''}\n`,
      )
    }
  }
  process.exitCode = result.ok ? 0 : 1
}
