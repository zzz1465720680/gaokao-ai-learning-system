/* Finite region/endpoint tests, no browser, network, provider, eval or compilation. */
const assert=require('node:assert/strict');require('../../js/core/math_plot.js');
let count=0;function check(name,fn){fn();count++;console.log('PASS '+name);}
const sample=(f,p={},box=[-2,3,2,-3])=>MathPlot.sample(MathPlot.parse(f),box[0],box[2],p,box);
function inside(poly,x,y){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;}
const shaded=(d,x,y)=>d.polygons.some(p=>inside(p,x,y));
check('explicit and reversed strict/inclusive comparisons keep their direction',()=>{
 for(const [f,above,inclusive] of [['y>x^2',true,false],['y>=x^2',true,true],['x^2<y',true,false],['x^2≤y',true,true],['y<x^2',false,false],['y≤x^2',false,true],['x^2>y',false,false],['x^2>=y',false,true],['x<y',true,false]]){
  const m=MathPlot.parse(f),d=sample(f);assert.equal(m.kind,'inequality');assert.equal(m.side,above?'above':'below');assert.equal(m.inclusive,inclusive);
  assert.equal(shaded(d,.5,2),above,f);assert.equal(shaded(d,.5,-2),!above,f);assert.ok(d.boundaries.every(b=>b.inclusive===inclusive));
 }
});
check('Unicode and bounded TeX comparisons produce supported regions',()=>{
 for(const f of ['y\\le x^2','y\\leq x²','y\\geqslant \\frac{1}{x}','y\\gt \\sqrt{x}','x\\lt 2','-1\\lt x\\leq2','\\[y≤lnx\\]'])assert.equal(MathPlot.parse(f).kind,'inequality',f);
});
check('numeric shading follows representative function truth away from sampled boundaries',()=>{
 for(const [f,fn] of [['x^2',x=>x*x],['sin(x)',Math.sin],['ln(x)',Math.log],['sqrt(x)',Math.sqrt],['1/x',x=>1/x]]){
  for(const [operator,sign] of [['>',1],['<=',-1]]){const d=sample('y'+operator+f);for(const x of [-1.73,-.637,.143,.613,1.427])for(const y of [-2.53,-.723,.457,2.42]){const v=fn(x);if(!Number.isFinite(v)||Math.abs(y-v)<.02)continue;assert.equal(shaded(d,x,y),sign*(y-v)>0,`${f} ${operator} (${x},${y})`);}}
 }
});
check('vertical halfplanes and reversed chains clip their true x intervals',()=>{
 for(const f of ['x>0','0<x']){const d=sample(f);assert.equal(shaded(d,1,1),true);assert.equal(shaded(d,-1,1),false);assert.equal(d.boundaries[0].inclusive,false);assert.equal(d.markers[0].inclusive,false);}
 const d=sample('-1<x≤1');for(const x of [-1.5,-.5,.5,1.5])assert.equal(shaded(d,x,2),Math.abs(x)<1);
 assert.deepEqual(d.markers.map(m=>[m.point[0],m.inclusive]),[[-1,false],[1,true]]);
 assert.deepEqual(sample('1≥x>-1').polygons,d.polygons);assert.equal(sample('x<=a',{a:-.4}).markers[0].point[0],-.4);
});
check('empty and degenerate vertical intervals are distinguished from unsampled regions',()=>{
 for(const f of ['2<x<1','1<x<=1','1<=x<1']){const d=sample(f);assert.equal(d.count,0);assert.match(d.emptyNote,/区间为空/);}
 const d=sample('1<=x<=1');assert.equal(d.polygons.length,0);assert.equal(d.boundaries.length,1);assert.equal(d.markers[0].inclusive,true);assert.match(d.emptyNote,/退化/);
 const offscreen=sample('x>10');assert.equal(offscreen.count,0);assert.equal(offscreen.emptyNote,'');
});
check('constant boundaries outside the y viewport give full/empty fills without phantom curves',()=>{
 for(const f of ['y<100','y>-100']){const d=sample(f);assert.equal(shaded(d,0,0),true);assert.equal(d.boundaries.length,0);}
 for(const f of ['y>100','y<-100']){const d=sample(f);assert.equal(d.count,0);assert.equal(shaded(d,0,0),false);assert.equal(d.emptyNote,'');}
});
check('log and square-root domains stay blank and never receive cross-domain shading',()=>{
 for(const f of ['y>lnx','y<=sqrt(x)']){const d=sample(f);assert.equal(shaded(d,-.1,2),false);assert.ok(d.polygons.flat().every(p=>p[0]>=0));assert.ok(d.boundaries.every(b=>b.points.every(p=>p[0]>=0)));}
});
check('off-grid poles and removable exclusions separate every fill as well as every boundary',()=>{
 for(const [f,pole] of [['y>1/(x-.123)',.123],['y<(x-.123)/(x-.123)',.123],['y>=1/((x-.123)*(x-.12301))',.123]]){
  const d=sample(f);assert.ok(d.polygons.every(p=>!(Math.min(...p.map(v=>v[0]))<pole&&Math.max(...p.map(v=>v[0]))>pole)));assert.equal(shaded(d,pole,2),false);
 }
 const d=sample('y>=(x^2-1)/(x-1)');assert.deepEqual(d.holes,[[1,2]]);assert.equal(shaded(d,1,2.8),false);
});
check('all clipped vertices stay finite and inside viewport including steep edge crossings',()=>{
 const box=[-.51,.77,.91,-.83];for(const f of ['y>1000*x','y<1/(x-.123)','y>=x^2','x>.22','-10<x<10']){
  const d=sample(f,{},box);for(const p of [...d.polygons.flat(),...d.boundaries.flatMap(b=>b.points),...d.markers.map(m=>m.point)]){assert.ok(p.every(Number.isFinite));assert.ok(p[0]>=box[0]-1e-12&&p[0]<=box[2]+1e-12&&p[1]<=box[1]+1e-12&&p[1]>=box[3]-1e-12,`${f} ${p}`);}
 }
 const d=sample('y>1000*x',{},box),b=d.boundaries[0].points;assert.ok(Math.abs(b[0][0]-box[3]/1000)<1e-10);assert.ok(Math.abs(b.at(-1)[0]-box[1]/1000)<1e-10);
});
check('view changes and parameters recompute existing domains and endpoints',()=>{
 const a=sample('y>a*x',{a:1},[-2,3,2,-3]),b=sample('y>a*x',{a:-1},[-2,3,2,-3]);assert.equal(shaded(a,1,0),false);assert.equal(shaded(b,1,0),true);
 const far=sample('x>a',{a:2},[10,30,20,20]);assert.equal(shaded(far,15,25),true);assert.equal(far.markers.length,0);
 assert.throws(()=>sample('x>ln(a)',{a:-1}),/端点/);assert.throws(()=>sample('x>a',{a:Infinity}),/参数/);
});
check('general implicit/logic/multivariable and nonconstant endpoint forms expose editing, never a false region',()=>{
 for(const f of ['x^2+y^2<=1','x+y>1','x^2>1','sin(y)<x','y>x&&x>0','x>0且x<1','x>0\\land x<1','x≠1','x\\ne1','x<y<2','x>sqrt(x)','z<y','y^3>x','-1<x>2']){const r=MathPlot.inspect(f);assert.equal(r.model,null,f);assert.equal(r.editable,true,f);assert.ok(r.error,f);}
});
check('plain text and unsafe commands cannot gain mathematical affordances',()=>{
 for(const f of ['证明 x>0','ordinary x<y','x>0 where x<2','y>fetch(x)','y>eval(x)','y>window.alert(x)','English sentence','x','y>__proto__']){const r=MathPlot.inspect(f);assert.equal(r.model,null,f);assert.equal(r.editable,false,f);}
});
check('sampling and region-piece budgets reject excessive work and invalid viewports',()=>{
 for(const f of ['y>tan(100*x)','y>sin(1000*x)'])assert.throws(()=>sample(f,{},[-2,.3,2,-.3]),/断段过多/);
 for(const box of [[-2,3,2,3],[-2,Infinity,2,-3],[-2,10001,2,-3],[-10001,3,2,-3]])assert.throws(()=>sample('y>x',{},box));
 assert.throws(()=>MathPlot.parse('y>'+ 'x+'.repeat(300)+'1'));assert.throws(()=>MathPlot.parse('y>'+ '('.repeat(26)+'x'+')'.repeat(26)));
 const d=sample('y>sin(x)');assert.ok(d.polygons.flat().length<=3*(MathPlot.limits.samples+1)+4);assert.ok(d.polygons.length<=MathPlot.limits.regionPieces);
});
console.log(`${count}/${count} bounded inequality groups passed`);
