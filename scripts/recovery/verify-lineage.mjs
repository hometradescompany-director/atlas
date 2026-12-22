import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const [manifestPath, atlasRepo, heroRepo] = process.argv.slice(2);
if (!manifestPath || !atlasRepo || !heroRepo || process.argv.length !== 5) {
  console.error('Usage: node scripts/recovery/verify-lineage.mjs <manifest.json> <atlas-repo> <hero-repo>');
  process.exit(2);
}
const git = (repo, args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const shaPattern = /^[0-9a-f]{40}$/;
function blobAt(repo, ref, path) {
  const raw = git(repo, ['--literal-pathspecs', 'ls-tree', '-z', ref, '--', path]);
  if (raw === '') return null;
  const records = raw.split('\0').filter(Boolean);
  if (records.length !== 1) throw new Error('Expected exactly one tree entry');
  const match = /^\d+ blob ([0-9a-f]{40})\t([^\0]+)$/.exec(records[0]);
  if (!match || match[2] !== path) throw new Error('Unexpected tree entry for ' + path);
  return match[1];
}
try {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  if (manifest.schema !== 'atlas-lineage-evidence/v1' || !Array.isArray(manifest.paths) || manifest.paths.length === 0) throw new Error('Invalid manifest');
  const sources = { atlas: atlasRepo, hero: heroRepo };
  for (const [key, repo] of Object.entries(sources)) {
    const ref = manifest.refs?.[key];
    if (!shaPattern.test(ref ?? '') || git(repo, ['rev-parse', '--verify', ref + '^{commit}']).trim() !== ref) throw new Error('Missing or invalid pinned commit: ' + key);
  }
  const seen = new Set();
  let mismatches = 0;
  for (const row of manifest.paths) {
    if (typeof row.path !== 'string' || !row.path || row.path.startsWith('/') || row.path.split('/').includes('..') || row.path.includes('\0') || seen.has(row.path)) throw new Error('Invalid or duplicate manifest path');
    seen.add(row.path);
    for (const [key, repo] of Object.entries(sources)) {
      const expected = row[key];
      if (expected !== null && !shaPattern.test(expected ?? '')) throw new Error('Invalid expected blob: ' + key + ' ' + row.path);
      const actual = blobAt(repo, manifest.refs[key], row.path);
      if (actual !== expected) { mismatches++; console.error(`${key} ${row.path}: expected ${expected ?? 'absent'}, got ${actual ?? 'absent'}`); }
    }
  }
  if (mismatches) process.exitCode = 1;
  else console.log(`Verified ${manifest.paths.length * 2} pinned Git tree observations; Lovable and runtime behavior are not tested.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
