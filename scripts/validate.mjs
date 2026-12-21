import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const req = ['LICENSE','README.md','CONTRIBUTING.md','SECURITY.md','.env.example','Dockerfile','fly.toml','migrations/001_pulse_schema.sql','.github/workflows/ci.yml','.github/ISSUE_TEMPLATE/bug_report.md','.github/ISSUE_TEMPLATE/feature_request.md','.github/PULL_REQUEST_TEMPLATE.md'];
let bad = false;
for (const f of req) if (!fs.existsSync(f)) { console.log('MISSING ' + f); bad = true; }
if (!fs.readFileSync('.gitignore','utf8').includes('.env*')) { console.log('gitignore'); bad = true; }
const files = execFileSync('git',['ls-files']).toString().trim().split('\n');
for (const f of files) { if (!/\.(ts|tsx|js|mjs|json|md|yml|yaml|sql|toml|html|css)$/.test(f)) continue;
  const c = fs.readFileSync(f,'utf8');
  if (/AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(c)) { console.log('SECRET ' + f); bad = true; }
}
if (bad) process.exit(1);
console.log('validate ok');
