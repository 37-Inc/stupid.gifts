import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { appendFileSync, existsSync, globSync } from 'node:fs';

// Only narrow a change when every path is understood. Names are relative to tests/.
const groups = {
  campaigns: ['catalog-campaign*', 'catalog-hybrid-ranking'],
  homepage: ['homepage-editor', 'catalog-automated-homepage', 'catalog-visual-editor',
    'static-site-homepage', 'static-site-merchandising', 'static-site-presentation'],
  editorial: ['catalog-reviewed-discovery', 'catalog-reviewed-provider-phases', 'catalog-title-repairs'],
  presentation: ['static-site-homepage', 'static-site-presentation', 'static-site-photo-client', 'related-candidates'],
  search: ['catalog-hybrid-ranking', 'catalog-search-relevance', 'site-worker-search', 'static-site-search'],
  discovery: ['catalog-reviewed-discovery', 'catalog-reviewed-provider-phases', 'catalog-exact-admission',
    'catalog-visual-editor', 'catalog-short-copy*', 'catalog-ops', 'catalog-daily', 'catalog-revalidation',
    'catalog-provider-evidence', 'catalog-maintenance-store', 'catalog-telemetry-d1',
    'catalog-authored-copy-evidence', 'catalog-maintenance-budget', 'catalog-maintenance-d1'],
  derived: ['catalog-daily-operator', 'catalog-maintenance-derived-search', 'catalog-runtime-delta',
    'catalog-semantic-delta', 'site-worker-derived-search', 'site-worker-search-no-budget'],
  demand: ['static-site-search-demand*', 'static-site-search'],
};

const paths = {
  'scripts/catalog/reconcile-campaigns.mjs': ['campaigns'],
  'scripts/catalog/campaign-operator.mjs': ['campaigns'],
  'scripts/catalog/homepage-editor.mjs': ['homepage'],
  'scripts/catalog/automated-homepage.mjs': ['homepage'],
  'scripts/catalog/compare-homepage.mjs': ['homepage'],
  'scripts/catalog/catalog-editorial.mjs': ['homepage', 'editorial'],
  'scripts/ops/prefetch-catalog.mjs': ['discovery'],
  'lib/catalog/hybrid-ranking.ts': ['search', 'campaigns', 'derived'],
  'lib/catalog/search-terms.ts': ['search', 'derived'],
  'static-site/components/Search.tsx': ['search', 'demand'],
  'static-site/components/ProductCard.tsx': ['presentation'],
  'static-site/lib/product-presentation.ts': ['presentation'],
  'static-site/lib/related-gifts.ts': ['presentation'],
  'lib/search-demand.ts': ['demand'],
  'lib/search-demand-tracker.ts': ['demand'],
  'static-site/lib/search-demand.ts': ['demand'],
  'tests/helpers/derived-search-fixture.mjs': ['derived'],
};

const automation = [
  'catalog-accepted-code-only', 'catalog-code-only-operator', 'catalog-r2-object-store',
  'catalog-workspace-durability', 'catalog-reviewed-provider-phases', 'catalog-reviewed-discovery',
  'catalog-visual-editor', 'catalog-provider-evidence-restore', 'catalog-automated-homepage',
  'catalog-automation*', 'catalog-hosted-*', 'catalog-operator-state-store',
];
const core = [
  'catalog-admin-admissions', 'catalog-admin-state', 'catalog-staff-preparation', 'runtime-*',
  'catalog-compact-d1', 'catalog-photo-vector-reuse',
  'catalog-publication-read-fetch', 'catalog-clock', 'catalog-dispatch-workerd', 'catalog-gifts',
  'catalog-cloudflare-cli', 'catalog-runtime-native-history', 'catalog-vectorize-rest',
  'catalog-publication-read-pages', 'catalog-editorial-equivalence', 'catalog-d1-write-rest',
  'catalog-product-rows', 'catalog-publication-recovery-budget',
  'catalog-workspace-successor', 'catalog-retail-availability',
  'catalog-availability-publication', 'release-target', 'test-changed',
];

// The long staging simulations keep their bounded PR cases.
const recovery = [
  'catalog-cloudflare-weekly', 'catalog-run-workspace', 'catalog-permanent-native-reader',
  'catalog-approved-cohort', 'catalog-permanent-freeze', 'catalog-purge-workspaces',
  'catalog-activated-permanent-settlement', 'catalog-publish-release',
];
const cases = [
  'COMPOSED runtime driver',
  'publication progress|legacy expired control|ordered recovery address|sealed permanent publication',
  'unchanged projection rows|cohort failure preserves|native batch|batch intent|eight-product',
  'unchanged source|source counter',
  'body-free published bulk seal',
  'acknowledged indexing waits in the same driver|prepared freezing revision reuses|prepared config',
  'config keeps its metadata bound|atomic multi-product receipt',
  'Monday discovery publishes through a real permanent predecessor|automation driver resumes',
  'exact staff admission shares|automation prepared before midnight',
  'run enumeration|killed process',
  'routine activated permanent|routine metadata completion|routine permanent completion',
  'routine completion finishes|routine completion retains|routine permanent successor',
  'authentic permanent successor.*12 identities|saved admission recovery keeps',
  'telemetry commit and idle|completed telemetry with drifted|permanent summary accepts',
  'routine background publication|background activation requires',
  'weekly configuration enforces|disabled publication settings',
];

function expand(names) {
  return names.flatMap(name => {
    const pattern = `tests/${name}.test.mjs`;
    const files = name.includes('*') ? globSync(pattern) : [pattern].filter(existsSync);
    if (!files.length) throw Error(`No test file for ${name}`);
    return files;
  });
}

const native = ['node-runtime', 'catalog-content-admin', 'catalog-content-admin-dispatch'];

export function select(files, hosted = false) {
  const names = new Set();
  let broad = false;
  for (const file of files) {
    if (/^(docs\/.*|[^/]+)\.md$/.test(file)) continue;
    if (Object.hasOwn(paths, file)) {
      for (const name of paths[file].flatMap(group => groups[group])) names.add(name);
    } else if (/^tests\/[\w-]+\.test\.mjs$/.test(file) && existsSync(file)) {
      const name = file.slice('tests/'.length, -'.test.mjs'.length);
      if (recovery.includes(name) || native.includes(name)) {
        broad = true;
      } else if (/^catalog-publication-upload-(command|isolation|linux)$/.test(name)) {
        // The separate Linux isolation workflow owns these files on PRs.
        broad = true;
        if (!hosted) names.add(name);
      } else {
        names.add(name);
      }
    } else {
      broad = true;
    }
  }
  if (broad) {
    for (const name of [...automation, ...core, ...Object.values(groups).flat()]) names.add(name);
    if (files.some(file => file.startsWith('migrations/d1/') || file.endsWith('/migration.ts'))) {
      names.add('catalog-migration*');
    }
    if (files.some(file => file.startsWith('scripts/catalog/') && file.includes('recover'))) {
      names.add('catalog-recovery*');
    }
  }
  const tests = new Set(expand([...names]));
  return { broad, tests: [...tests].sort() };
}

function changedFiles() {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
  try {
    const base = process.env.CATALOG_PR_BASE;
    const from = base || git('merge-base', 'origin/main', 'HEAD').trim();
    // With rename detection off we see both paths, including deleted sources.
    const diff = git('diff', '--no-renames', '--name-only', '-z', from, ...(base ? ['HEAD'] : []), '--');
    const extra = base ? '' : git('ls-files', '--others', '--exclude-standard', '-z');
    return (diff + extra).split('\0').filter(Boolean);
  } catch {
    console.warn('Base unavailable. Running Catalog core.');
    return ['*'];
  }
}

async function run(command, ...args) {
  const child = spawn(command, args, { stdio: 'inherit' });
  const [status] = await once(child, 'exit');
  if (status !== 0) process.exitCode = 1;
}

async function main(args) {
  const test = (...args) => run(process.execPath, '--import', 'tsx', '--test', '--test-concurrency=2', ...args);
  if (args[0] === '--automation') return test(...expand(automation), ...args.slice(1));
  const files = changedFiles();
  if (args.includes('--core')) files.push('*');
  const { broad, tests } = select(files, Boolean(process.env.CATALOG_PR_BASE));
  const all = broad ? [...tests, ...expand([...native, ...recovery])] : tests;
  console.log(broad ? 'Catalog core + recovery' : 'Focused checks', all.length, 'test files');
  if (args.includes('--list')) {
    if (process.env.GITHUB_OUTPUT) {
      const history = tests.includes('tests/catalog-authored-copy-evidence.test.mjs');
      appendFileSync(process.env.GITHUB_OUTPUT, `core=${broad}\nhistory=${history}\n`);
    }
    console.log(all.join('\n'));
    return;
  }
  if (!tests.length) return;
  if (broad) {
    await run(process.execPath, '--experimental-strip-types', '--test', ...expand(native));
    await Promise.all([
      test(...tests),
      test(...cases.map(pattern => '--test-name-pattern=' + pattern), ...expand(recovery)),
    ]);
  } else {
    await test(...tests);
  }
  if (broad || files.some(path => /\.tsx?$/.test(path))) {
    await run('npm', 'run', 'test:types');
  }
  if (broad) await run('npm', 'run', 'lint');
  else {
    const edited = files.filter(path => /\.(mjs|tsx?)$/.test(path) && existsSync(path));
    if (edited.length) await run('eslint', ...edited);
  }
}

if (import.meta.main) await main(process.argv.slice(2));
