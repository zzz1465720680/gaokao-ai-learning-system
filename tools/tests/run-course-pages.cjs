'use strict';
// 每个套件用独立进程，串行释放课程对象和 DOM。失败时保留其余套件的结果。
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const suites = [
  'study-flow-teaching-resume', 'review-completion', 'remediation-completion',
  'unified-english-course-flow', 'unified-course-flow'
];

try {
  require.resolve('linkedom');
} catch {
  console.error('需要受控 DOM 依赖。请先在仓库根目录运行 npm.cmd install --prefix tools/tests --no-save --no-package-lock --ignore-scripts linkedom@0.18.12');
  process.exit(1);
}
const failed = [];
for (const suite of suites) {
  console.log('\n正在验证 ' + suite);
  const child = spawnSync(process.execPath, [path.join(__dirname, suite + '.cjs')], {
    cwd: path.resolve(__dirname, '../..'), stdio: 'inherit', windowsHide: true
  });
  if (child.error) console.error(child.error.message);
  if (child.status !== 0) failed.push(suite);
}
console.log('\n课程页面验证通过 ' + (suites.length - failed.length) + '/' + suites.length + ' 套');
if (failed.length) {
  console.error('未通过的套件有 ' + failed.join('、'));
  process.exitCode = 1;
}
