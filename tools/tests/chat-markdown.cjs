'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {parseHTML}=require('linkedom');
const root=path.resolve(__dirname,'../..');

function fixture(options={}){
 const document=parseHTML('<!doctype html><html><body></body></html>').document;
 Object.defineProperty(document,'compatMode',{value:'CSS1Compat'});
 const c={document,console,atob:globalThis.atob};c.window=c;vm.createContext(c);
 const files=['js/ui/dom.js'];
 if(options.markdown!==false)files.push('assets/vendor/markdown-it/markdown-it.min.js');
 if(options.math!==false)files.push('assets/vendor/katex/katex.min.js');
 files.push('js/ui/chat_markdown.js');
 for(const file of files)vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),c,{filename:file});
 return c.ChatMarkdown.render;
}
const render=fixture();
let passed=0;
function check(name,run){run();passed++;console.log('PASS '+name);}

check('supplied set explanation has five bold passages, three numbered points and eleven formulas',()=>{
 const node=render(fs.readFileSync(path.join(__dirname,'fixtures/chat-markdown-sample.md'),'utf8'));
 assert.equal(node.querySelectorAll('strong').length,5);
 assert.equal(node.querySelectorAll('ol>li').length,3);
 assert.equal(node.querySelectorAll('.katex').length,11);
 assert.equal(node.querySelectorAll('.katex-display').length,3);
 assert.equal(node.querySelectorAll('.katex-error').length,0);
 assert.equal(node.querySelector('strong').textContent,'互异性');
});
check('bracket and dollar delimiters both support inline and display math',()=>{
 const node=render('行内 \\(x^2\\) 与 $y^2$。\n\n\\[z^2\\]\n\n$$a^2+b^2$$');
 assert.equal(node.querySelectorAll('.katex').length,4);assert.equal(node.querySelectorAll('.katex-display').length,2);
});
check('math in code fences and inline code stays literal',()=>{
 const node=render('`\\(x\\)`\n\n```tex\n\\[A=\\{1,2\\}\\]\n$$x$$\n```');
 assert.equal(node.querySelectorAll('.katex').length,0);assert.equal(node.querySelectorAll('code').length,2);
 assert.ok(node.querySelector('pre').textContent.includes('$$x$$'));
});
check('math containers do not include Markdown quote or list prefixes',()=>{
 const quoted=render('> \\[\n> x^2\n> \\]');
 assert.equal(quoted.querySelector('blockquote annotation').textContent.trim(),'x^2');
 const listed=render('1. 说明\n\n   \\[\n   y^2\n   \\]');
 assert.equal(listed.querySelector('li annotation').textContent.trim(),'y^2');
});
check('headings, paragraphs, nested lists, quotes and tables retain their structure',()=>{
 const node=render('## 标题\n\n段落 **重点**\n\n- 第一项\n  - 子项\n- 第二项\n\n> 引用\n\n| 数学 | 结果 |\n| --- | --- |\n| $x^2$ | 4 |');
 assert.equal(node.querySelectorAll('h2').length,1);assert.equal(node.querySelectorAll('ul').length,2);
 assert.equal(node.querySelectorAll('blockquote').length,1);assert.equal(node.querySelectorAll('.study-chat-table>table').length,1);
 assert.equal(node.querySelectorAll('.katex').length,1);
});
check('raw HTML and active content are escaped',()=>{
 const value='<img src=x onerror=alert(1)><script>alert(1)</script><iframe src=x></iframe><svg onload=alert(1)></svg>';
 const node=render(value);assert.equal(node.querySelector('img,script,iframe,svg'),null);assert.ok(node.textContent.includes('<script>'));
});
check('dangerous Markdown links and remote image requests are blocked',()=>{
 const node=render('[坏链接](javascript:alert(1)) [文件](file:///c:/secret) ![图像](https://tracking.invalid/pixel.png) [正常链接](https://example.com)');
 assert.equal(node.querySelector('img'),null);assert.equal(node.querySelectorAll('a').length,1);
 assert.equal(node.querySelector('a').getAttribute('href'),'https://example.com');
 assert.equal(node.querySelector('a').getAttribute('rel'),'noopener noreferrer');
});
check('untrusted math commands cannot inject links, HTML or images',()=>{
 const node=render('\\(\\href{javascript:alert(1)}{x}\\)\n\n\\[\\includegraphics{https://tracking.invalid/pixel.png}\\]');
 assert.equal(node.querySelector('a,img,script'),null);assert.ok(node.querySelector('.katex'));
});
check('malformed and incomplete math remains readable without losing later Markdown',()=>{
 const node=render('错误公式 \\(\\frac{1}{\\)\n\n**后面的文字保留**\n\n未闭合 \\(x^2');
 assert.equal(node.querySelectorAll('strong').length,1);assert.ok(node.textContent.includes('后面的文字保留'));
 assert.ok(node.textContent.includes('未闭合'));
});
check('currency and escaped dollar signs remain text',()=>{
 const node=render('收费 $5，预算 $10。Price $5 to $10. 转义 \\$3。');assert.equal(node.querySelectorAll('.katex').length,0);
});
check('fenced svg becomes one sanitized inline diagram',()=>{
 const node=render('受力示意：\n\n```svg\n<svg viewBox="0 0 200 100"><title>受力图</title><rect x="10" y="10" width="80" height="40" fill="#eaf0fa" stroke="#2f5496"/><text x="20" y="80" font-size="14">F</text><script>alert(1)</script><foreignObject><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject><image href="https://tracking.invalid/x.png"/><rect x="0" y="0" width="1" height="1" onload="alert(2)" style="fill:url(https://tracking.invalid/x)"/></svg>\n```');
 assert.equal(node.querySelectorAll('.study-chat-figure').length,1);
 const svg=node.querySelector('figure svg');assert.ok(svg);
 assert.equal(svg.getAttribute('viewBox'),'0 0 200 100');
 assert.equal(svg.querySelectorAll('script,foreignObject,image,style').length,0);
 assert.equal(svg.querySelectorAll('[onload],[style],[href]').length,0);
 assert.equal(svg.querySelectorAll('rect').length,2);
 assert.equal(svg.getAttribute('role'),'img');
 assert.ok(node.querySelector('figcaption').textContent.includes('核对'));
 assert.equal(node.querySelector('pre'),null);
});
check('svg code blocks without a safe viewport or with another language stay literal',()=>{
 const tex=render('```tex\n<svg viewBox="0 0 10 10"></svg>\n```');
 assert.equal(tex.querySelector('figure,svg'),null);assert.ok(tex.querySelector('pre'));
 const noBox=render('```svg\n<svg><rect width="10" height="10"/></svg>\n```');
 assert.equal(noBox.querySelector('figure'),null);assert.ok(noBox.querySelector('pre'));
 const sized=render('```svg\n<svg width="320" height="180"><rect width="10" height="10"/></svg>\n```');
 assert.equal(sized.querySelector('figure svg').getAttribute('viewBox'),'0 0 320 180');
});
check('svg attributes cannot smuggle script, external paint or oversized payloads',()=>{
 const node=render('```svg\n<svg viewBox="0 0 10 10"><rect width="10" height="10" fill="url(javascript:alert(1))" stroke="url(#ok)"/></svg>\n```');
 const rect=node.querySelector('figure rect');assert.ok(rect);
 assert.equal(rect.getAttribute('fill'),null);assert.equal(rect.getAttribute('stroke'),'url(#ok)');
 assert.equal(render('```svg\n<svg viewBox="0 0 10 10">'+'<rect width="1" height="1"/>'.repeat(700)+'</svg>\n```').querySelector('figure'),null);
});
check('missing local libraries fall back to safe readable text',()=>{
 const plain=fixture({markdown:false})('**粗体** <script>x</script>');assert.equal(plain.querySelector('script,strong'),null);assert.ok(plain.textContent.includes('**粗体**'));
 const math=fixture({math:false})('公式 \\(x^2\\)');assert.ok(math.textContent.includes('\\(x^2\\)'));
});
console.log(`${passed}/${passed} chat formatting groups passed`);
