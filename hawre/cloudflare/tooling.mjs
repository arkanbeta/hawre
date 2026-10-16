import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { staticHeaders } from './headers.mjs';

const directory = dirname(fileURLToPath(import.meta.url));
const root = resolve(directory, '..');
const configPath = resolve(directory, 'wrangler.jsonc');
const placeholder = '00000000-0000-4000-8000-000000000000';
const node = process.execPath;

function run(args, cwd = directory) {
  const result = spawnSync(node, args, { cwd, stdio: 'inherit', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Command failed (${result.status ?? result.signal}). Fix the error above before continuing.`);
}

function wrangler(...args) {
  const cli = resolve(directory, 'node_modules/wrangler/bin/wrangler.js');
  if (!existsSync(cli)) throw new Error('Install this folder first: npm install');
  run([cli, ...args, '--config', configPath]);
}

function config() { return JSON.parse(readFileSync(configPath, 'utf8')); }
function configured() {
  const c = config();
  const db = c.d1_databases?.find(item => item.binding === 'DB');
  if (!db || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(db.database_id) || db.database_id === placeholder || /^0+-0+-0+-0+-0+$/.test(db.database_id)) {
    throw new Error('Set your D1 database ID first: npm run configure -- YOUR_DATABASE_ID');
  }
  return c;
}

function build() {
  // Only browser assets are published; no server source, credentials or DB files.
  const destination = resolve(directory, '.generated/public');
  rmSync(destination, { recursive: true, force: true });
  mkdirSync(destination, { recursive: true });
  cpSync(resolve(root, 'public'), destination, { recursive: true });
  cpSync(resolve(root, 'web/index.html'), resolve(destination, 'index.html'));
  writeFileSync(resolve(destination, '_headers'), staticHeaders());
  console.log('Prepared browser assets and independent hosting headers.');
}

function check() {
  const tests = readdirSync(resolve(root, 'tests')).filter(file => file.endsWith('.test.mjs')).sort().map(file => resolve(root, 'tests', file));
  run(['--test', ...tests, resolve(directory, 'worker.test.mjs')], root);
  run([resolve(root, 'scripts/validate-content.mjs'), '--release'], root);
  build();
}

function configure(id) {
  if (!id || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id) || id === placeholder || /^0+-0+-0+-0+-0+$/.test(id)) {
    throw new Error('Copy the actual database_id printed by db:create. Usage: npm run configure -- YOUR_DATABASE_ID');
  }
  const c = config();
  c.d1_databases.find(item => item.binding === 'DB').database_id = id;
  writeFileSync(configPath, JSON.stringify(c, null, 2) + '\n');
  console.log('D1 database ID saved. This ID is not an API token.');
}

function migrate() {
  const c = configured();
  wrangler('d1', 'migrations', 'apply', c.d1_databases.find(item => item.binding === 'DB').database_name, '--remote');
}

try {
  if (Number(process.versions.node.split('.')[0]) < 24) throw new Error('Install Node.js 24 or newer, reopen VS Code, and retry.');
  const [action, ...args] = process.argv.slice(2);
  switch (action) {
    case 'build': build(); break;
    case 'check': check(); break;
    case 'login': wrangler('login'); break;
    case 'db:create':
      wrangler('d1', 'create', config().d1_databases.find(item => item.binding === 'DB').database_name, '--no-update-config');
      break;
    case 'configure': configure(args[0]); break;
    case 'db:migrate': migrate(); break;
    case 'deploy:check':
      build();
      wrangler('deploy', '--dry-run', '--outdir', '.generated/worker', '--minify', '--no-autoconfig');
      break;
    case 'deploy':
      configured();
      check();
      migrate();
      wrangler('deploy', '--minify', '--no-autoconfig');
      break;
    case 'dev':
      build();
      wrangler('d1', 'migrations', 'apply', 'DB', '--local');
      wrangler('dev', '--local', '--ip', '127.0.0.1');
      break;
    default: throw new Error('Use an npm script: check, build, dev, login, db:create, configure, db:migrate, deploy:check or deploy.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
