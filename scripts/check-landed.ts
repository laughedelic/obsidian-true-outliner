/**
 * Checks that a pull request has been landed on its branch before review: its
 * OpenSpec change archived, finished and synced, and the version bumped
 * when it ships behaviour. CLAUDE.md, "Change lifecycle", step 5.
 *
 *   node scripts/check-landed.ts <base> "<pull request title>"
 *
 * It needs the OpenSpec CLI on the path, which reads the change and the specs.
 *
 * `<base>` is the tip of the branch the pull request merges into, fetched when the
 * check runs and not read from the event; the pull request is HEAD. What the pull
 * request changes is read against their merge base, and the version against the
 * base's tip, since that is the version the merge has to move past. A pull request
 * that has something to land also has to contain that tip (`scripts/landed-rules.ts`).
 *
 * Whether a release is owed is read from two things the pull request already
 * carries. The kind, from the title's conventional-commit prefix: a feature or a
 * fix promises behaviour, a chore promises none (`.github/labels.yml`). And the
 * paths: the plugin ships `src/` bundled into `main.js` and `styles/` joined into
 * `styles.css`, so a fix to the e2e harness is a fix that ships nothing. A
 * feature takes a minor bump; a fix takes at least a patch.
 */

import { execFileSync } from 'node:child_process';
import { freshnessProblem, landsSomething, shipsPath, versionProblems, type Kind } from './landed-rules.ts';

const [base, title] = process.argv.slice(2);
if (!base || title === undefined) {
  console.error('usage: node scripts/check-landed.ts <base> "<pull request title>"');
  process.exit(2);
}

const git = (...args: string[]): string => execFileSync('git', args, { encoding: 'utf8' });
const lines = (out: string): string[] => out.split('\n').filter(Boolean);

/** The paths the pull request changes, all of them or only those of one status. */
const diff = (filter?: string): string[] => lines(git('diff', '--name-only', '--no-renames', ...(filter ? [`--diff-filter=${filter}`] : []), `${base}...HEAD`));
const touched = new Set(diff());
const added = diff('A');

const problems: string[] = [];

// The same reading of the title as `.github/workflows/labeler.yml`, which
// derives the `kind/` label from it; the two change together.
const KINDS: Record<string, Kind> = {
  feat: 'feature',
  fix: 'bug',
  chore: 'chore', docs: 'chore', refactor: 'chore', test: 'chore', ci: 'chore',
  perf: 'chore', style: 'chore', build: 'chore', deps: 'chore', revert: 'chore',
};
const prefix = /^([a-z]+)(\([^)]*\))?!?:\s/.exec(title)?.[1];
const kind = prefix === undefined ? undefined : KINDS[prefix];
if (kind === undefined) {
  problems.push(`the title has no conventional-commit prefix naming a kind: ${JSON.stringify(title)}`);
}

/**
 * The OpenSpec CLI's own reading of the tree. `validate` exits non-zero when
 * anything fails, which here is data rather than an error.
 */
const openspec = <T>(...args: string[]): T => {
  const env = { ...process.env, OPENSPEC_TELEMETRY: '0' };
  let out: string;
  try {
    out = execFileSync('openspec', [...args, '--json'], { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'inherit'] });
  } catch (e) {
    const stdout = (e as { stdout?: unknown }).stdout;
    if (typeof stdout !== 'string' || stdout === '') throw e;
    out = stdout;
  }
  return JSON.parse(out) as T;
};

/** One entry of `openspec validate --json`. */
interface Validated {
  id: string;
  valid: boolean;
  issues: { level: string; path: string; message: string }[];
}

const onBase = (p: string): boolean => {
  try {
    execFileSync('git', ['cat-file', '-e', `${base}:${p}`], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

const inFlight = new Set(openspec<{ changes: { name: string }[] }>('list').changes.map((c) => c.name));

// A change `openspec list` still reports is one in flight. Only a change this
// pull request opens is its to archive: one already on the base belongs to
// whichever pull request opened it, even when this one edits its text.
for (const name of inFlight) {
  if (!onBase(`openspec/changes/${name}`)) problems.push(`openspec/changes/${name} is not archived`);
}

const archived = new Set(added.flatMap((f) => /^openspec\/changes\/archive\/([^/]+)\//.exec(f)?.[1] ?? []));

// A change on the base that this pull request takes away has to reappear in
// the archive under its own name, the way `openspec archive` files it: one
// deleted instead never reaches the main specs.
const removed = new Set(
  diff('D').flatMap((f) => {
    const change = /^openspec\/changes\/([^/]+)\//.exec(f)?.[1];
    return change && change !== 'archive' ? [change] : [];
  }),
);
for (const name of removed) {
  const filed = [...archived].some((a) => /^\d{4}-\d{2}-\d{2}-(.+)$/.exec(a)?.[1] === name);
  if (!inFlight.has(name) && !filed) problems.push(`openspec/changes/${name} is removed without being archived`);
}

// `openspec validate --archived` holds every archived change to a finished
// task list, and earlier ones are not this pull request's to finish.
for (const item of openspec<{ items: Validated[] }>('validate', '--archived').items) {
  if (archived.has(item.id) && !item.valid) {
    for (const issue of item.issues) problems.push(`${item.id}: ${issue.path}: ${issue.message}`);
  }
}

// `openspec archive` syncs each delta into its capability's main spec, and has
// a flag to skip that; the CLI keeps no record of which it did. A delta whose
// main spec the pull request leaves alone was archived without being synced.
for (const f of added) {
  const m = /^openspec\/changes\/archive\/([^/]+)\/specs\/([^/]+)\/spec\.md$/.exec(f);
  if (m && !touched.has(`openspec/specs/${m[2]}/spec.md`)) {
    problems.push(`${m[1]} carries a delta for ${m[2]}, but openspec/specs/${m[2]}/spec.md is unchanged`);
  }
}

// OpenSpec warns on a requirement past 500 characters, and `--strict` fails on
// any warning. Our requirements carry their reasoning inline and run past that
// limit, so that one warning is the only one a spec may keep.
const tolerated = (issue: Validated['issues'][number]): boolean =>
  issue.level === 'INFO' || (issue.level === 'WARNING' && issue.message.includes('Requirement text is very long'));

// A sync writes the main specs, so they are checked as they will merge.
for (const item of openspec<{ items: Validated[] }>('validate', '--specs', '--strict').items) {
  if (!item.valid) {
    for (const issue of item.issues.filter((i) => !tolerated(i))) {
      problems.push(`openspec/specs/${item.id}: ${issue.path}: ${issue.message}`);
    }
  }
}

const read = (rev: string, file: string) => JSON.parse(git('show', `${rev}:${file}`));

// The version the merge produces: the pull request's own when it edits the
// manifest, the base's otherwise, however far behind the branch has fallen.
const editsManifest = touched.has('manifest.json');
const at = editsManifest ? 'HEAD' : base;
const before = read(base, 'manifest.json').version;
const manifest = read(at, 'manifest.json');
const after = manifest.version;

const ships = [...touched].some(shipsPath);
problems.push(...versionProblems({ kind, ships, editsManifest, before, after }));

// The tip of the base is what the version above was judged against, so a pull
// request that lands has to be built on it.
const containsTip = (() => {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', base, 'HEAD'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
})();
const lands = landsSomething(kind, [...touched]);
const stale = freshnessProblem(lands, containsTip, git('rev-parse', base).trim());
if (stale) problems.push(stale);

// `npm version` writes all four; a hand edit usually misses one.
if (editsManifest) {
  const pkg = read('HEAD', 'package.json');
  const lock = read('HEAD', 'package-lock.json');
  const versions = read('HEAD', 'versions.json');
  if (pkg.version !== after) problems.push(`package.json is ${pkg.version}, manifest.json is ${after}`);
  if (lock.version !== after) problems.push(`package-lock.json is ${lock.version}, manifest.json is ${after}`);
  if (versions[after] !== manifest.minAppVersion) {
    problems.push(`versions.json does not map ${after} to minAppVersion ${manifest.minAppVersion}`);
  }
}

console.log(`kind: ${kind ?? 'none'}`);
console.log(`ships: ${ships ? 'files under src/ or styles/' : 'nothing'}`);
console.log(`lands: ${lands ? 'something to land' : 'nothing to land'}`);
console.log(`version: ${before} -> ${after}`);

if (problems.length > 0) {
  const annotate = process.env.GITHUB_ACTIONS === 'true';
  for (const p of problems) console.log(annotate ? `::error::${p}` : `✗ ${p}`);
  console.log('\nLand the change on its branch before review: CLAUDE.md, "Change lifecycle", step 5.');
  process.exit(1);
}
console.log('landed');
