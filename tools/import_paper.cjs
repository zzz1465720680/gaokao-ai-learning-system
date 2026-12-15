/* Install validated papers into the application's durable local catalog without editing learner records. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { loadPapers, validateFile } = require('./validate_paper.cjs');
const root = path.resolve(__dirname, '..');
const catalogPath = path.join(root, 'js/data/importedPapers.js');
const prefix = 'window.IMPORTED_PAPERS = ';
const key = p => JSON.stringify([p.subject, p.title, p.year]);

function readCatalog() {
  if (!fs.existsSync(catalogPath)) return [];
  const text = fs.readFileSync(catalogPath, 'utf8').trim();
  if (!text.startsWith(prefix) || !text.endsWith(';')) throw new Error('本地试卷目录格式不正确，未修改文件。');
  const data = JSON.parse(text.slice(prefix.length, -1));
  if (!Array.isArray(data)) throw new Error('本地试卷目录必须是数组。');
  return data;
}

function run(files, mode) {
  // Loading the production registry first verifies every existing catalog entry.
  const production = loadPapers(), validator = loadPapers({ includeCatalog: false });
  const original = readCatalog(), next = original.slice(), results = [];
  for (const file of files) {
    const paper = validateFile(file, validator), identity = key(paper);
    const id = 'IMPORTED-' + crypto.createHash('sha256').update(identity).digest('hex').slice(0,24);
    const record = Object.assign({}, paper, { id });
    const previous = next.find(p => key(p) === identity);
    if (previous && JSON.stringify(previous) !== JSON.stringify(record)) throw new Error('同名同年试卷内容不同，未覆盖：' + paper.title);
    if (!previous && validator.all().some(p => key(p) === identity)) throw new Error('与内置试卷重复：' + paper.title);
    if (mode === 'verify' && !previous) throw new Error('未在程序本地试卷库找到：' + paper.title);
    if (!previous) next.push(record);
    results.push({ id, title: paper.title, subject: paper.subject, questions: paper.questions.length, total: paper.total,
      status: previous ? 'already-present' : mode === 'check' ? 'ready' : 'installed' });
  }
  if (mode === 'install' && next.length !== original.length) {
    const before = fs.existsSync(catalogPath) ? fs.readFileSync(catalogPath) : null;
    if (before) {
      const dir = path.join(root, 'imports/backups'); fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'paper-catalog-' + Date.now() + '.js'), before, { flag: 'wx' });
    }
    const temp = catalogPath + '.' + process.pid + '.tmp';
    try {
      fs.writeFileSync(temp, prefix + JSON.stringify(next, null, 2) + ';\n', { encoding: 'utf8', flag: 'wx' });
      fs.renameSync(temp, catalogPath);
      const after = loadPapers();
      for (const r of results) {
        const actual = after.get(r.id);
        if (!actual || actual.title !== r.title || actual.questions.length !== r.questions || actual.total !== r.total) throw new Error('写入后的试卷库读回验证失败。');
      }
    } catch (e) {
      if (before) fs.writeFileSync(catalogPath, before);
      else if (fs.existsSync(catalogPath)) fs.unlinkSync(catalogPath);
      throw e;
    } finally { if (fs.existsSync(temp)) fs.unlinkSync(temp); }
  } else if (mode === 'verify') {
    for (const r of results) if (!production.get(r.id)) throw new Error('程序注册表未加载已收录试卷。');
  }
  return { ok: true, mode, catalog: catalogPath, results };
}

if (require.main === module) {
  try {
    const args = process.argv.slice(2), flag = args[0];
    const mode = flag === '--check' ? 'check' : flag === '--verify' ? 'verify' : 'install';
    if (mode !== 'install') args.shift();
    if (!args.length || args.some(x => x.startsWith('--'))) throw new Error('用法：node tools/import_paper.cjs [--check|--verify] <试卷.json> [更多试卷.json]');
    console.log(JSON.stringify(run(args, mode), null, 2));
  } catch (e) { console.error('未收录：' + e.message); process.exitCode = 1; }
}
module.exports = { run, readCatalog };
