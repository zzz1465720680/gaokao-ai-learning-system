/* Focused pure numeric tests; no browser or provider requests. */
const assert = require('node:assert/strict');
require('../../js/core/math_plot.js');
let count = 0;
function check(name, fn) { fn(); count++; console.log('PASS ' + name); }
function near(a,b) { assert.ok(Math.abs(a-b)<1e-8, `${a} != ${b}`); }
function at(f,x,p={}) { return MathPlot.value(MathPlot.parse(f).ast,x,p); }
check('plain English, proof, lone variable and incomplete formulas have no plot affordance', () => {
  for (const s of ['English sentence','x','证明 x>0','y=','a_n=a_(n-1)+1','S_n=n^2','y=x where x>0','y=x;alert(1)','y=log(x)']) assert.equal(MathPlot.candidate(s),null,s);
});
check('AST rejects executable code and prototype paths', () => {
  for (const s of ['y=eval(x)','y=constructor(x)','y=__proto__','y=x.constructor','y=this.x','y=[1][0]','y=(()=>1)()','y=fetch(x)','y=NaN']) assert.throws(()=>MathPlot.parse(s));
});
check('polynomial precedence, implicit products, powers and parameters', () => {
  near(at('y=-x^2',3),-9);near(at('y=2x+3',4),11);near(at('f(x)=(x+1)(x-1)',3),8);
  near(at('y=2^3^2',0),512); near(at('y=a*x^2+b',2,{a:3,b:-2}),10);
});
check('common real functions and explicit logarithm bases', () => {
  near(at('y=ln(x)',Math.E),1); near(at('y=lg(x)',100),2);near(at('y=log(2,x)',8),3);
  near(at('y=exp(x)',0),1);near(at('y=sin(x)+cos(x)',0),1);near(at('y=sqrt(x)',4),2);
  assert.ok(Number.isNaN(at('y=ln(x)',-1))); assert.ok(Number.isNaN(at('y=sqrt(x)',-1)));
  assert.ok(Number.isNaN(at('y=log(1,x)',8)));
});
check('negative x rational odd roots are real while even roots are not', () => {
  near(at('y=x^(1/3)',-8),-2);near(at('y=x^(2/3)',-8),4);near(at('y=x^(-1/3)',-8),-.5);
  assert.ok(Number.isNaN(at('y=x^(1/2)',-4))); near(at('y=cbrt(x)',-27),-3);
});
check('TeX complete formulas normalize without code execution', () => {
  near(at('y=\\frac{1}{x}',2),.5);near(at('y=\\sqrt{x}',9),3);near(at('f(x)=x^{2}',4),16);
  near(at('a_{n}=\\frac{1}{n}',2),.5);near(at('y=\\sin{x}',Math.PI/2),1);
});
check('1/x and shifted reciprocal never connect across detected pole', () => {
  for (const [f,pole] of [['y=1/x',0],['y=1/(x-0.123)',.123]]) {
    const data=MathPlot.sample(MathPlot.parse(f),-2,2,{}); assert.equal(data.segments.length,2);
    assert.ok(data.segments.every(s=>!(s[0][0]<pole&&s.at(-1)[0]>pole)));
  }
});
check('tan poles split including off-grid asymptotes', () => {
  const data=MathPlot.sample(MathPlot.parse('y=tan(x)'),-10,10,{});assert.equal(data.segments.length,7);
  for(let k=-3;k<=2;k++){const p=Math.PI/2+k*Math.PI;assert.ok(data.segments.every(s=>!(s[0][0]<p&&s.at(-1)[0]>p)));}
});
check('conservative bounds split narrow double poles, log-base poles and rapid tan', () => {
  for(const [f,poles] of [['y=1/((x-.123)*(x-.12301))',[.123,.12301]],['y=log(x,2)',[1]],['y=tan(2000*x)',[Math.PI/4000]]]){
    const d=MathPlot.sample(MathPlot.parse(f),-2,2,{});
    for(const pole of poles) assert.ok(d.segments.every(s=>!(s[0][0]<pole&&s.at(-1)[0]>pole)),f);
  }
  const d=MathPlot.sample(MathPlot.parse('y=x^(1/3)'),-10,10,{});assert.equal(d.segments.length,1);
  assert.doesNotThrow(()=>MathPlot.sample(MathPlot.parse('y=1/sin(exp(100))'),-10,10,{}));
});
check('sqrt and ln invalid domain are blank and finite values only', () => {
  for(const f of ['y=sqrt(x)','y=ln(x)']){const d=MathPlot.sample(MathPlot.parse(f),-10,10,{});assert.ok(d.segments.every(s=>s.every(p=>p[0]>=0&&p.every(Number.isFinite))));}
});
check('explicit sequences have only n>=1 integer discrete points', () => {
  const data=MathPlot.sample(MathPlot.parse('a_n=1/n'),-2,5.9,{}); assert.equal(data.segments.length,0);assert.deepEqual(data.points.map(p=>p[0]),[1,2,3,4,5]);near(data.points[4][1],.2);
});
check('bounded formula, recursion, tokens, window, points and parameter resources', () => {
  assert.throws(()=>MathPlot.parse('y='+ 'x+'.repeat(300)+'1'));
  assert.throws(()=>MathPlot.parse('y='+ '('.repeat(26)+'x'+')'.repeat(26)));
  assert.throws(()=>MathPlot.sample(MathPlot.parse('y=x'),2,1,{}));assert.throws(()=>MathPlot.sample(MathPlot.parse('a_n=n'),1,1000,{}));
  assert.throws(()=>MathPlot.sample(MathPlot.parse('y=a*x'),-10,10,{a:Infinity}));
  assert.throws(()=>MathPlot.sample(MathPlot.parse('y=x'),-10001,1,{}));
});
check('removable exclusion stays undefined and is visible even when the grid misses it', () => {
 const model=MathPlot.parse('f(x)=(x^2-1)/(x-1)');
 assert.ok(Number.isNaN(MathPlot.value(model.ast,1,{})));
 for(const [min,max] of [[-10,10],[-1.27,8.33],[0,2]]){
  const d=MathPlot.sample(model,min,max,{});assert.deepEqual(d.holes,[[1,2]]);
  assert.ok(d.segments.every(s=>!(s[0][0]<1&&s.at(-1)[0]>1)));
 }
 assert.deepEqual(MathPlot.sample(MathPlot.parse('y=x+1'),-10,10,{}).holes,[]);
});
check('parameter holes update and roots outside the observation window are omitted', () => {
 const m=MathPlot.parse('y=(x^2-a^2)/(x-a)');
 assert.deepEqual(MathPlot.sample(m,-10,10,{a:1}).holes,[[1,2]]);
 assert.deepEqual(MathPlot.sample(m,-10,10,{a:2}).holes,[[2,4]]);
 assert.deepEqual(MathPlot.sample(m,-10,10,{a:.123}).holes,[[.123,.246]]);
 assert.deepEqual(MathPlot.sample(m,-1,1,{a:2}).holes,[]);
});
check('quadratic factors and repeated canceled factors retain every isolated exclusion', () => {
 assert.deepEqual(MathPlot.sample(MathPlot.parse('y=(x^2-1)/(x^2-1)'),-10,10,{}).holes,[[-1,1],[1,1]]);
 assert.deepEqual(MathPlot.sample(MathPlot.parse('y=(x-1)^2/(x-1)^2'),-10,10,{}).holes,[[1,1]]);
 const d=MathPlot.sample(MathPlot.parse('y=(x^2-2)/(x^2-2)'),-10,10,{});
 assert.equal(d.holes.length,2);near(d.holes[0][0],-Math.SQRT2);near(d.holes[1][0],Math.SQRT2);
 d.holes.forEach(p=>near(p[1],1));
});
check('original nested exclusions and zero-power restrictions survive algebraic reduction', () => {
 const m=MathPlot.parse('y=1/(1/(x-1))');assert.ok(Number.isNaN(MathPlot.value(m.ast,1,{})));
 assert.deepEqual(MathPlot.sample(m,-10,10,{}).holes,[[1,0]]);
 assert.deepEqual(MathPlot.sample(MathPlot.parse('y=x^0'),-10,10,{}).holes,[[0,1]]);
 assert.deepEqual(MathPlot.sample(MathPlot.parse('y=0/x'),-10,10,{}).holes,[[0,0]]);
 assert.deepEqual(MathPlot.sample(MathPlot.parse('a_n=(n-1)/(n-1)'),1,5,{}).holes,[]);
});
check('genuine poles, residual pole orders and almost-canceling decimals never get hollow points', () => {
 for(const f of ['y=1/x','y=1/(x-1)^2','y=(x-1)/(x-1)^2','y=(x^2-2)/(x^2-2)^2','y=(x-1)/(x-1.00000000000001)','y=(x^2-1.000000000001)/(x-1)'])
  assert.deepEqual(MathPlot.sample(MathPlot.parse(f),-10,10,{}).holes,[],f);
});
check('unproved non-rational and out-of-budget annotations fall back to existing domain gaps', () => {
 for(const f of ['y=(x-1)/abs(x-1)','y=sin(x)/x','y=tan(x)','y=ln(x)','y=(x^16-1)/(x-1)'])
  assert.deepEqual(MathPlot.sample(MathPlot.parse(f),-2,2,{}).holes,[],f);
 const d=MathPlot.sample(MathPlot.parse('y=(x^16-1)/(x-1)'),-2,2,{});
 assert.ok(d.segments.every(s=>!(s[0][0]<1&&s.at(-1)[0]>1)));
});
check('g and h aliases with natural-log shorthand normalize to an explicit function', () => {
 for(const f of ['g=x-1-lnx','g=x−1−ln x','g(x)=x-1-ln x','g(x)=x-1-\\ln x','h(x)=x-1-ln(x)','F(x)=x-1-ln(x)','q(x)=x-1-ln(x)']){
  const m=MathPlot.parse(f);near(MathPlot.value(m.ast,1,{}),0);near(MathPlot.value(m.ast,Math.E,{}),Math.E-2);
  assert.ok(Number.isNaN(MathPlot.value(m.ast,0,{})));assert.ok(Number.isNaN(MathPlot.value(m.ast,-1,{})));
  const d=MathPlot.sample(m,-10,10,{});assert.equal(d.segments.length,1);assert.ok(d.segments.every(s=>s.every(p=>p[0]>0)));assert.deepEqual(d.holes,[]);
 }
 assert.equal(MathPlot.parse('g=x-1-lnx').formula,'g(x)=x-1-ln(x)');
});
check('omitted unary parentheses preserve powers, outer operations and compositions', () => {
 near(at('g=ln x^2',-2),Math.log(4));near(at('g=(ln x)^2',Math.E),1);
 near(at('g=sin x+cosx',1),Math.sin(1)+Math.cos(1));near(at('g=ln exp x',2),2);
 near(at('g=ln x*2',Math.E),2);near(at('g=ln x+1',Math.E),2);
 for(const f of ['g=ln x^2','g=ln x*2','g=ln x+1','g=-ln x','g=sin x+cosx','g=ln x/(x+1)','g=ln x-log(2,x)','g=ln x^(-2)']){
  const m=MathPlot.parse(f),roundtrip=MathPlot.parse(m.formula);
  for(const x of [.25,1,2,4])assert.equal(MathPlot.value(m.ast,x,{}),MathPlot.value(roundtrip.ast,x,{}),m.formula);
 }
});
check('ambiguous shorthand, unspecified log base, incomplete functions and nonfunction labels stay rejected', () => {
 for(const f of ['g=x-ln 2x','g=ln x(x+1)','g=ln x y','g=log x','g=logx','g=ln','g=ln^2 x','x=x+1','x(x)=x+1','a=2','S_n=n^2','danger(x)=x','g=window.alert(x)'])assert.equal(MathPlot.candidate(f),null,f);
});
check('sequence shorthand still uses only positive integer n and safe input budgets', () => {
 const m=MathPlot.parse('a_n=lnn');assert.equal(m.formula,'a_n=ln(n)');
 const d=MathPlot.sample(m,-3,4,{});assert.deepEqual(d.points.map(p=>p[0]),[1,2,3,4]);near(d.points[2][1],Math.log(3));assert.deepEqual(d.holes,[]);
 assert.throws(()=>MathPlot.parse('g='+ 'ln '.repeat(26)+'x'));assert.throws(()=>MathPlot.parse('g='+ 'lnx+'.repeat(100)+'1'));
});

check('bare expressions, unicode powers, implicit coefficients and short TeX are local candidates', () => {
 for(const [f,x,y] of [['x^2+1',2,5],['2x+3',2,7],['sinx',Math.PI/2,1],['x⁻²',2,.25],['x¹²',2,4096],['y=ax+b',2,3],['y=\\frac12x',4,2],['y=\\sqrt x',9,3],['\\[y=x²−1\\]',2,3],['y=\\dfrac{1}{x}',2,.5],['y=\\left|x-1\\right|',-2,3],['√(x+1)',3,2]]) near(at(f,x),y);
 for(const f of ['x','(x)','max','ax','xx','next','English x','证明 x^2>0','f(x)','x_1+2'])assert.equal(MathPlot.candidate(f),null,f);
 assert.equal(MathPlot.parse('x^2+1').formula,'y=x^2+1');
});
check('linear equations transform equivalently without losing variable-coefficient components', () => {
 for(const [f,x,y] of [['x+y=2',3,-1],['2y+x=4',2,1],['x^2=y',3,9],['y+x=2*y+3',2,-1],['3*(y-2)=x+1',2,3]]) near(at(f,x),y);
 for(const f of ['xy=0','x*y=x','a*y=x','x=1','x=x+1','x^2=1','y=x+y','y=sin(y)','sin(y)=x','x+y^3=1','y/y=x']){const r=MathPlot.inspect(f);assert.equal(r.model,null,f);assert.equal(r.editable,true,f);assert.ok(r.error.includes('暂不能安全转换'));}
});
check('quadratic equations have at most two bounded real branches with original-domain gaps', () => {
 for(const [f,residual] of [['x^2+y^2=1',(x,y)=>x*x+y*y-1],['x^2/4+y^2/9=1',(x,y)=>x*x/4+y*y/9-1],['y^2=x',(x,y)=>y*y-x],['(y+1)^2+x^2=4',(x,y)=>(y+1)**2+x*x-4],['y^2+x*y=1',(x,y)=>y*y+x*y-1]]){
  const m=MathPlot.parse(f),d=MathPlot.sample(m,-3,3,{});assert.equal(m.branches.length,2);assert.ok(d.count>0&&d.count<=2*(MathPlot.limits.samples+1));
  d.segments.flat().forEach(([x,y])=>near(residual(x,y),0));
 }
 const d=MathPlot.sample(MathPlot.parse('y^2=ln(x)'),-3,3,{});assert.ok(d.segments.flat().every(p=>p[0]>=1));
 assert.equal(MathPlot.sample(MathPlot.parse('x^2+y^2=-1'),-3,3,{}).count,0);
 for(const f of ['(x-1)*y^2=1','a*y^2+x=1','y^2/y=x'])assert.equal(MathPlot.inspect(f).editable,true);
});
check('equation conversion does not execute strings or erase original restrictions', () => {
 for(const f of ['y+0/x=2','y+0*ln(x)=2']) { const d=MathPlot.sample(MathPlot.parse(f),-2,2,{}); assert.ok(d.segments.every(s=>!s.some(p=>p[0]===0))); }
 assert.equal(MathPlot.inspect('log(x)').editable,true);assert.equal(MathPlot.inspect('ln 2x').editable,true);
 for(const f of ['y+window.alert(x)=0','y=fetch(x)','eval(x)+y=0','y=constructor(x)'])assert.equal(MathPlot.inspect(f).editable,false);
 for(const f of ['0*y*asin(x)+y=x','(y-acos(x))*0+y=x']){const d=MathPlot.sample(MathPlot.parse(f),-10,10,{});assert.ok(d.count>0);assert.ok(d.segments.flat().every(p=>Math.abs(p[0])<=1));}
 for(const f of ['1000000000000*y^2+x=0','y^2+10000000y+1=0','x^2+y^2=1000000000000','y^2+(1000000*x)*y+1=0']){const m=MathPlot.parse(f),d=MathPlot.sample(m,-2,2,{});assert.ok(d.count>0,f);assert.ok(d.segments.flat().every(p=>p.every(Number.isFinite)&&Math.abs(p[1])<=1e12));}
 const large=MathPlot.sample(MathPlot.parse('y^2+(1000000*x)*y+1=0'),-2,2,{});assert.ok(large.segments.flat().some(p=>p[0]>1.5));assert.ok(large.segments.flat().some(p=>p[0]<-1.5));
 const m=MathPlot.parse('y+(x^2-1)/(x-1)=0'),d=MathPlot.sample(m,-2,2,{});assert.deepEqual(d.holes,[[1,-2]]);
});
console.log(`${count}/${count} focused numeric checks passed`);
