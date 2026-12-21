// QA_EVIDENCE=1 을 켜고 playwright test 실행 (Windows·Linux 공통, cross-env 없이)
// 사용: node scripts/run-evidence.cjs [playwright test 인자...]
const { spawnSync } = require('child_process');
const args = process.argv.slice(2);
const r = spawnSync('npx', ['playwright', 'test', ...args], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, QA_EVIDENCE: '1' },
});
process.exit(r.status ?? 1);
