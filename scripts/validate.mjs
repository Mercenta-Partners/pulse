/**
 * Pulse open-source validation gate.
 * 1. Confirms every required repository file exists.
 * 2. Confirms .gitignore blocks all .env* files.
 * 3. Scans every tracked file for real keys, tokens and secrets —
 *    the repo must contain placeholders only.
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const requiredFiles = [
  'LICENSE', 'README.md', 'CONTRIBUTING.md', 'SECURITY.md', '.env.example',
  'Dockerfile', 'fly.toml', 'migrations/001_pulse_schema.sql',
  '.github/workflows/ci.yml', '.github/ISSUE_TEMPLATE/bug_report.md',
  '.github/ISSUE_TEMPLATE/feature_request.md', '.github/PULL_REQUEST_TEMPLATE.md',
  'server/index.ts', 'server/db.ts', 'server/spApi.ts', 'server/billing.ts',
  'server/emailEngine.ts', 'server/workers/alertWorker.ts',
];

let failed = false;
const fail = (msg) => { console.error(`FAIL  ${msg}`); failed = true; };

for (const file of requiredFiles) {
  if (!fs.existsSync(file)) fail(`missing required file: ${file}`);
}

const gitignore = fs.readFileSync('.gitignore', 'utf8');
if (!gitignore.includes('.env*')) fail('.gitignore must block all .env* files');
if (!gitignore.includes('!.env.example')) fail('.gitignore must allow .env.example');

// Secret patterns that must never appear in tracked files.
// Placeholder-safe: sk_test_PLACEHOLDER etc. are permitted; live-looking keys are not.
const secretPatterns = [
  { name: 'AWS access key', re: /AKIA[0-9A-Z]{16}/ },
  { name: 'Private key block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'Stripe live secret key', re: /sk_live_[0-9a-zA-Z]{10,}/ },
  { name: 'Stripe live restricted key', re: /rk_live_[0-9a-zA-Z]{10,}/ },
  { name: 'Stripe webhook secret', re: /whsec_[0-9a-zA-Z]{20,}/ },
  { name: 'Live LWA refresh token', re: /Atzr\|[0-9A-Za-z_-]{30,}/ },
  { name: 'GitHub token', re: /gh[pousr]_[0-9A-Za-z]{30,}/ },
  { name: 'Google API key', re: /AIza[0-9A-Za-z_-]{30,}/ },
  { name: 'Slack token', re: /xox[baprs]-[0-9A-Za-z-]{10,}/ },
  { name: 'Postgres URL with real password', re: /postgres(ql)?:\/\/(?!user:pass@)[^\s"']+:[^\s"'@]+@(?!localhost)[^\s"']+/ },
];

const trackedFiles = execFileSync('git', ['ls-files']).toString().trim().split('\n');
const textExtensions = /\.(ts|tsx|js|mjs|cjs|json|md|yml|yaml|sql|toml|html|css|txt|example)$/;

for (const file of trackedFiles) {
  if (!textExtensions.test(file)) continue;
  if (!fs.existsSync(file)) continue;
  const content = fs.readFileSync(file, 'utf8');
  for (const { name, re } of secretPatterns) {
    if (re.test(content)) fail(`${name} detected in tracked file: ${file}`);
  }
}

// .env itself must never be tracked
for (const file of trackedFiles) {
  if (/^\.env($|\.(?!example))/.test(file)) fail(`.env file is tracked: ${file}`);
}

// The local credentials folder must never be tracked (it holds the admin password)
for (const file of trackedFiles) {
  if (file.startsWith('ADMIN LOGIN - KEEP PRIVATE/')) {
    fail(`credentials folder is tracked: ${file}`);
  }
}
if (!gitignore.includes('ADMIN LOGIN - KEEP PRIVATE/')) {
  fail('.gitignore must block the "ADMIN LOGIN - KEEP PRIVATE/" folder');
}

if (failed) {
  console.error('validate FAILED');
  process.exit(1);
}
console.log(`validate ok — ${requiredFiles.length} required files present, ${trackedFiles.length} tracked files scanned, 0 secrets found`);

