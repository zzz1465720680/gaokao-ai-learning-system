/* Read-only preflight using the same validator as the paper import preview. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadPapers(options = {}) {
  const root = path.resolve(__dirname, '..');
  const c = { URL, console, setTimeout: () => 0, clearTimeout: () => {},
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } };
  c.window = c;
  vm.createContext(c);
  const files = ['data/course', 'data/knowledgeBase', 'data/courseContent', 'data/physics', 'data/math', 'data/chemistry', 'data/biology', 'core/store', 'core/subjects'];
  if (options.includeCatalog !== false && fs.existsSync(path.join(root, 'js/data/importedPapers.js'))) files.push('data/importedPapers');
  for (const f of files.concat('core/papers')) {
    vm.runInContext(fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8'), c, { filename: f });
  }
  return c.Papers;
}

function validateFile(filename, papers) {
  const text = fs.readFileSync(filename, 'utf8');
  if (text.length > 10000000) throw new Error('文件过大，导入界面最多接受10000000个字符。');
  const paper = papers.validate(JSON.parse(text)), root = path.resolve(__dirname, '..');
  // Listening audio is a local asset: verify the file actually ships before install.
  paper.questions.forEach(q => {
    if (q.audio && !fs.existsSync(path.join(root, q.audio))) throw new Error('听力音频文件不存在：' + q.audio);
  });
  return paper;
}

if (require.main === module) {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error('用法：node tools/validate_paper.cjs <试卷.json> [其他试卷.json]');
    process.exitCode = 1;
  } else {
    const papers = loadPapers();
    const seen = new Set(papers.all().map(p => JSON.stringify([p.subject, p.title, p.year])));
    for (const file of files) {
      try {
        const p = validateFile(file, papers), key = JSON.stringify([p.subject, p.title, p.year]);
        if (seen.has(key)) throw new Error('与内置卷或本次其他文件的学科、标题、年份重复。');
        seen.add(key);
        console.log('通过：' + file + ' · ' + p.questions.length + '题 · ' + p.total + '分');
      } catch (e) {
        console.error('未通过：' + file + ' · ' + e.message);
        process.exitCode = 1;
      }
    }
    console.log('仅检查文件；未写入试卷库。与用户已收录试卷的重复检查由应用执行。');
  }
}
module.exports = { loadPapers, validateFile };
