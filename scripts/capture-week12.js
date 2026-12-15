const { spawnSync } = require('node:child_process');
const path = require('node:path');
const result = spawnSync(process.execPath, [
  path.join(__dirname,'../node_modules/vitest/vitest.mjs'),'run',
  'tests/integration/security-evidence.test.js',
], { cwd:path.join(__dirname,'..'),stdio:'inherit',env:{...process.env,WEEK12_CAPTURE:'1'},windowsHide:true });
process.exitCode = result.status ?? 1;
