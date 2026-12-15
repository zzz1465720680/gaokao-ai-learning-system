/* Exact conic algebra and controlled DOM/SVG checks; not live browser QA. */
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),{execFileSync}=require('child_process'),{parseHTML}=require('linkedom');
const root=path.resolve(__dirname,'../..');
const visuals=JSON.parse(execFileSync('python',['-c',"import sys,json;sys.path.insert(0,'tools');from content.science_conic_visual import CONIC_VISUALS;print(json.dumps(CONIC_VISUALS))"],{cwd:root,encoding:'utf8',env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}}));
const v=visuals['MATH-AG-0014'],near=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<=t,`${a} != ${b}`);
assert.deepEqual(Object.keys(visuals),['MATH-AG-0014']);assert.equal(v.kind,'conic-line-intersections');assert.equal(v.exampleNumber,2);
assert.deepEqual(v.axes,{xMin:-5,xMax:5,yMin:-5,yMax:5,ticks:[-4,-2,0,2,4]});
assert.deepEqual(v.states.map(s=>s.key),['ellipse-two','ellipse-tangent','ellipse-none','hyperbola-one','hyperbola-asymptote']);
assert.deepEqual(v.states.map(s=>s.degree),[2,2,2,1,0]);assert.deepEqual(v.states.map(s=>s.intersections.length),[2,1,0,1,0]);assert.deepEqual(v.states.map(s=>s.isTangent),[false,true,false,false,false]);
assert.deepEqual(v.models.ellipse.curve,{kind:'ellipse',cx:0,cy:0,rx:3,ry:2});
assert.match(v.window,/横纵轴每1单位等长/);assert.match(v.window,/不是定义域端点/);assert.match(v.window,/不表示额外交点或无穷远点/);assert.match(v.limitation,/全体实数/);assert.match(v.limitation,/只有消元后确为二次方程/);
for(const s of v.states){
  const [a,b,c]=s.polynomial,degree=a!==0?2:b!==0?1:c!==0?0:null,ellipse=s.model==='ellipse';
  assert.equal(degree,s.degree,'Use actual nonzero leading coefficient');
  for(const x of [-100,-5,-2,0,1,5,100]){
    const y=x+s.parameter,substituted=ellipse?36*(x*x/9+y*y/4-1):x*x-y*y-4;
    near(substituted,a*x*x+b*x+c,1e-8);
  }
  if(degree===2){
    assert.notEqual(a,0);near(b*b-4*a*c,s.discriminant);near(s.discriminant,144*(13-s.parameter*s.parameter));
    assert.equal(s.intersections.length,s.discriminant>0?2:s.discriminant===0?1:0);
  }else{
    assert.equal(s.discriminant,null,'Never give a quadratic discriminant to a degenerate equation');
    assert.match(s.discriminantLabel,/二次判别式不适用/);
    if(degree===1){assert.equal(s.intersections.length,1);near(s.intersections[0].x,-c/b);}
    else{assert.equal(a,0);assert.equal(b,0);assert.equal(c,-4);assert.equal(s.intersections.length,0);assert.match(s.description,/矛盾无解/);}
  }
  for(const p of s.intersections){
    near(p.y,p.x+s.parameter);near(ellipse?p.x*p.x/9+p.y*p.y/4:p.x*p.x-p.y*p.y,ellipse?1:4);near(a*p.x*p.x+b*p.x+c,0);
    // A line's direction is (1,1). At tangency it is orthogonal to the conic gradient.
    const grad=ellipse?[2*p.x/9,2*p.y/4]:[2*p.x,-2*p.y];
    assert.equal(Math.abs(grad[0]+grad[1])<1e-9,s.isTangent);
    assert.ok(p.x>-5&&p.x<5&&p.y>-5&&p.y<5);assert.ok(s.description.includes(p.exact));
  }
  s.lineEnds.forEach(p=>{near(p.y,p.x+s.parameter);assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y))<=5);assert.ok(Math.abs(p.x)===5||Math.abs(p.y)===5);});
  assert.equal(s.lineEnds.length,2);assert.ok(s.lineEnds[0].x<s.lineEnds[1].x);
}
near(v.states[0].intersections[1].x,-36/13);near(v.states[0].intersections[1].y,-10/13);
const tangent=v.states[1],t=tangent.intersections[0];near(t.x,-9/Math.sqrt(13));near(t.y,4/Math.sqrt(13));near(2*13*t.x+18*Math.sqrt(13),0); // Derivative vanishes at the double root.
for(const x of [-10,0,10])near(t.x*x/9+t.y*(x+Math.sqrt(13))/4,1); // Actual ellipse tangent equation.
const hyperbola=v.states[3],p=hyperbola.intersections[0];assert.deepEqual([p.x,p.y],[-2,0]);assert.equal(hyperbola.actualTangent.equation,'x = −2');assert.deepEqual(hyperbola.actualTangent.normal,[1,0]);
hyperbola.actualTangent.ends.forEach(e=>{assert.equal(e.x,-2);near(p.x*e.x-p.y*e.y,4);});assert.deepEqual(hyperbola.actualTangent.ends.map(e=>e.y),[-5,5]);
// x=-2 has exactly y=0 on the curve, and direction (0,1) is orthogonal to its gradient.
near(p.x*p.x-4,0);near(2*p.x*0-2*p.y*1,0);assert.notEqual(2*p.x*1-2*p.y*1,0);
const branches=v.models.hyperbola.curve.branches;assert.equal(branches.length,2);
branches.forEach((branch,i)=>{assert.equal(branch.length,241);branch.forEach((p,j)=>{near(p.x*p.x-p.y*p.y,4);assert.equal(Math.sign(p.x),i?1:-1);assert.ok(Math.abs(p.x)<=5&&Math.abs(p.y)<5);if(j)assert.ok(p.y>branch[j-1].y);});near(Math.abs(branch[0].x),5);near(Math.abs(branch.at(-1).x),5);near(branch[120].x,i?2:-2);near(branch[120].y,0);});
console.log('PASS conic substitution, actual degrees 2/1/0, all finite roots, double-root tangency, vertical hyperbola tangent and asymptote contradiction');

function freeze(value){if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
const before=JSON.stringify(visuals);freeze(visuals);
const {window:dom}=parseHTML('<html><body></body></html>'),c={document:dom.document,Event:dom.Event,console};c.window=c;vm.createContext(c);
for(const name of ['Store','localStorage','indexedDB','fetch','XMLHttpRequest'])Object.defineProperty(c,name,{get(){throw new Error('Diagram must not access persistence or network: '+name);}});
for(const file of ['js/ui/dom.js','js/ui/teaching-diagrams.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),c,{filename:file});
const view=c.TeachingDiagrams.render(v),otherView=c.TeachingDiagrams.render(v);c.document.body.appendChild(view);c.document.body.appendChild(otherView);
const buttons=[...view.querySelectorAll('button')],initialAxes=view.querySelector('[data-conic-axes]').outerHTML,X=x=>64+(x+5)*48,Y=y=>604-(y+5)*48,num=(n,a)=>Number(n.getAttribute(a));
assert.equal(buttons.length,5);
for(const index of [0,1,2,3,4,4,3,2,1,0,3,1,4,0]){
  buttons[index].dispatchEvent(new c.Event('click'));const s=v.states[index],m=v.models[s.model],svg=view.querySelector('svg'),desc=svg.querySelector('desc').textContent;
  assert.equal(view.querySelectorAll('svg').length,1);assert.equal(svg.getAttribute('viewBox'),'0 0 900 684');assert.equal(svg.getAttribute('role'),'img');assert.equal(svg.getAttribute('data-condition'),s.key);assert.equal(svg.getAttribute('data-model'),s.model);assert.equal(num(svg,'data-degree'),s.degree);
  for(const text of [m.label,m.equation,m.family,s.description,v.window,v.limitation]){assert.ok(svg.getAttribute('aria-label').includes(text));assert.ok(desc.includes(text));}
  assert.ok(desc.includes(m.elimination));for(const text of v.conditions)assert.ok(desc.includes(text));
  const live=view.querySelector('[aria-live="polite"]');assert.equal(live.textContent,s.description);assert.equal(live.getAttribute('aria-atomic'),'true');
  assert.ok(view.querySelector('[role="region"][tabindex="0"]'));assert.ok(view.querySelector('[role="group"]'));assert.ok(view.textContent.includes('Enter 或空格'));assert.ok(view.textContent.includes('不记录作答或掌握'));
  assert.equal(view.querySelector('[data-conic-axes]').outerHTML,initialAxes,'All models and states preserve window, axes and scale');
  const axes=svg.querySelector('[data-conic-axes]'),frame=axes.querySelector('rect');assert.equal(num(axes,'data-x-unit-pixels'),num(axes,'data-y-unit-pixels'));assert.equal(num(axes,'data-x-unit-pixels'),48);near(num(frame,'width')/(v.axes.xMax-v.axes.xMin),num(frame,'height')/(v.axes.yMax-v.axes.yMin));
  buttons.forEach((b,i)=>{assert.equal(b.getAttribute('type'),'button');assert.equal(b.getAttribute('aria-pressed'),String(i===index));assert.equal(b.textContent,v.states[i].label);assert.equal([...view.querySelectorAll('button')][i],b,'Controls stay mounted');});
  assert.equal(view.querySelectorAll('input,select,form,a,iframe,img').length,0,'No answer entry, external assets or navigation');
  assert.equal(svg.querySelectorAll('path').length,0,'No splines that can overshoot the model');
  if(s.model==='ellipse'){
    const e=svg.querySelector('[data-conic-curve="ellipse"]');assert.ok(e);assert.equal(svg.querySelectorAll('[data-conic-curve]').length,1);near(num(e,'cx'),X(0));near(num(e,'cy'),Y(0));near(num(e,'rx'),3*48);near(num(e,'ry'),2*48);assert.equal(svg.querySelectorAll('[data-curve-continuation]').length,0);
  }else{
    assert.equal(svg.querySelectorAll('[data-conic-branch]').length,2);assert.equal(svg.querySelectorAll('[data-curve-continuation]').length,4);
    [...svg.querySelectorAll('[data-conic-curve]')].forEach((curve,i)=>{const samples=curve.getAttribute('points').split(' ').map(pair=>pair.split(',').map(Number));assert.equal(samples.length,branches[i].length);samples.forEach((point,j)=>{near(point[0],X(branches[i][j].x));near(point[1],Y(branches[i][j].y));assert.ok(point[0]>=64&&point[0]<=544&&point[1]>=124&&point[1]<=604);});});
  }
  const current=svg.querySelector('[data-current-line]');assert.equal(current.getAttribute('data-current-line'),s.lineEquation);assert.equal(current.getAttribute('data-is-tangent'),String(s.isTangent));
  const currentLine=current.querySelector('line');near(num(currentLine,'x1'),X(s.lineEnds[0].x));near(num(currentLine,'y1'),Y(s.lineEnds[0].y));near(num(currentLine,'x2'),X(s.lineEnds[1].x));near(num(currentLine,'y2'),Y(s.lineEnds[1].y));assert.equal(current.querySelectorAll('polyline').length,2,'Infinite line continues in both directions');
  const trueTangent=svg.querySelector('[data-actual-tangent]');assert.equal(Boolean(trueTangent),index===3);if(trueTangent){const vertical=trueTangent.querySelector('line');near(num(vertical,'x1'),X(-2));near(num(vertical,'x2'),X(-2));near(num(vertical,'y1'),Y(-5));near(num(vertical,'y2'),Y(5));assert.equal(trueTangent.getAttribute('data-actual-tangent'),'x = −2');}
  assert.equal(svg.querySelectorAll('[data-intersection]').length,s.intersections.length);
  s.intersections.forEach(p=>{const mark=svg.querySelector(`[data-intersection="${p.key}"]`),dot=mark.querySelector('circle');near(num(mark,'data-x'),p.x);near(num(mark,'data-y'),p.y);near(num(dot,'cx'),X(p.x));near(num(dot,'cy'),Y(p.y));assert.ok(svg.textContent.includes(p.exact));});
  const ledger=svg.querySelector('[data-conic-ledger]');for(const text of [s.lineEquation,...s.eliminationLines,s.degreeLabel,s.discriminantLabel,'有限交点：'+s.intersections.length+' 个',...s.verdictLines])assert.ok(ledger.textContent.includes(text));
  for(const text of svg.querySelectorAll('text')){assert.ok(num(text,'x')>=0&&num(text,'x')<=900);assert.ok(num(text,'y')>=0&&num(text,'y')<=684);}
  for(const text of [v.window,v.limitation,...v.conditions,...Object.values(v.models).map(m=>m.elimination)])assert.ok(view.textContent.includes(text));
  if(process.env.DIAGRAM_PREVIEW_DIR){fs.mkdirSync(process.env.DIAGRAM_PREVIEW_DIR,{recursive:true});const xml=svg.outerHTML.replace(/="[^"]*"/g,attribute=>attribute.replace(/</g,'&lt;'));fs.writeFileSync(path.join(process.env.DIAGRAM_PREVIEW_DIR,'conic-'+index+'.svg'),xml);}
}
assert.equal(JSON.stringify(visuals),before);assert.equal(otherView.querySelector('svg').getAttribute('data-condition'),'ellipse-two','Mounted views own independent local selection');
const css=fs.readFileSync(path.join(root,'css/reading-room.css'),'utf8');assert.match(css,/\.conic-scroll\s*\{[^}]*overflow-x:auto[^}]*overscroll-behavior-x:contain/);assert.match(css,/\.conic-scroll:focus-visible/);assert.match(css,/\.conic-controls \.btn\[aria-pressed="true"\]/);assert.match(css,/\.teaching-diagram \.conic-visual\s*\{[^}]*min-width:850px[^}]*overflow:hidden/);assert.match(css,/\.conic-diagram \.conic-current\s*\{[^}]*stroke-dasharray:9 5/);assert.match(css,/\.conic-diagram \.conic-tangent\s*\{[^}]*stroke-dasharray:2 5/);assert.match(css,/\.conic-diagram \.conic-point\s*\{[^}]*fill:var\(--surface\)/);
console.log('PASS equal x/y units, fixed axes/window, exact SVG coordinates, finite-count text, accessible native controls, repeated toggles, frozen inputs and no persistence/network access');
console.log('LIMIT static DOM/SVG checks do not establish browser keyboard behavior, screen-reader output, mobile layout or Windows desktop behavior');
