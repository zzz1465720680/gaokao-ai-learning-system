/* Recovery composition: preserved conic helpers/renderer plus a new single-kind dispatcher. */
/* Small native diagrams. Plain text/coordinates only; no external assets. */
(function(global){
  'use strict';
  var h=UI.h;
  function node(tag,attrs,text){var n=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.keys(attrs || {}).forEach(function(k){n.setAttribute(k,attrs[k]);});if(text!=null)n.textContent=text;return n;}
  function line(svg,x1,y1,x2,y2,cls){svg.appendChild(node('line',{x1:x1,y1:y1,x2:x2,y2:y2,class:cls}));}
  function label(svg,x,y,text,anchor){svg.appendChild(node('text',{x:x,y:y,'text-anchor':anchor || 'start',class:'diagram-tick'},text));}
  function arrow(svg,a,cls){
    line(svg,a.x1,a.y1,a.x2,a.y2,cls);
    var angle=Math.atan2(a.y2-a.y1,a.x2-a.x1),size=8;
    svg.appendChild(node('polyline',{points:[a.x2-size*Math.cos(angle-.5),a.y2-size*Math.sin(angle-.5),a.x2,a.y2,a.x2-size*Math.cos(angle+.5),a.y2-size*Math.sin(angle+.5)].reduce(function(s,n,i){return s+(i?' ':'')+n;},''),class:cls}));
  }
  function conicIntersections(v){
    var state=0,buttons=[],plot=h('div.conic-scroll',{role:'region',tabindex:'0','aria-label':'两种圆锥曲线与直线的等单位坐标图，窄屏可左右查看'}),summary=h('p',{'aria-live':'polite','aria-atomic':'true'});
    var a=v.axes,scale=480/(a.xMax-a.xMin),X=function(x){return 64+(x-a.xMin)*scale;},Y=function(y){return 604-(y-a.yMin)*scale;};
    // Shared scale in both directions preserves angles and the stated geometry.
    function infiniteLine(svg,ends,cls,attribute){
      var group=node('g',attribute),start={x:X(ends[0].x),y:Y(ends[0].y)},end={x:X(ends[1].x),y:Y(ends[1].y)},dx=end.x-start.x,dy=end.y-start.y,length=Math.sqrt(dx*dx+dy*dy);
      line(group,start.x,start.y,end.x,end.y,cls);
      arrow(group,{x1:start.x+dx/length*14,y1:start.y+dy/length*14,x2:start.x,y2:start.y},cls);
      arrow(group,{x1:end.x-dx/length*14,y1:end.y-dy/length*14,x2:end.x,y2:end.y},cls);
      svg.appendChild(group);
    }
    function draw(){
      var current=v.states[state],model=v.models[current.model],count=current.intersections.length;
      var equivalent=model.label+'，'+model.equation+'，直线族 '+model.family+'。'+current.description+' '+v.window+' '+v.limitation;
      var svg=node('svg',{viewBox:'0 0 900 684',role:'img','aria-label':equivalent,class:'conic-visual','data-condition':current.key,'data-model':current.model,'data-degree':current.degree});
      svg.appendChild(node('title',{},v.title+'：'+current.label));
      svg.appendChild(node('desc',{},equivalent+' '+model.elimination+' '+v.conditions.join(' ')));
      label(svg,32,28,model.label+'　'+model.equation+'　｜　直线族 '+model.family);
      line(svg,32,61,67,61,'conic-curve');label(svg,78,66,'圆锥曲线（实线）');
      line(svg,266,61,301,61,'conic-current');label(svg,312,66,'当前直线（长虚线）');
      line(svg,524,61,559,61,'conic-tangent');label(svg,570,66,'点处真切线（若标出）');
      svg.appendChild(node('circle',{cx:811,cy:61,r:4.5,class:'conic-point'}));label(svg,823,66,'交点');
      var axes=node('g',{'data-conic-axes':'fixed','data-x-unit-pixels':scale,'data-y-unit-pixels':scale});
      axes.appendChild(node('rect',{x:64,y:124,width:480,height:480,class:'conic-window'}));
      a.ticks.forEach(function(t){line(axes,X(t),124,X(t),604,'diagram-grid');line(axes,64,Y(t),544,Y(t),'diagram-grid');label(axes,X(t),626,String(t),'middle');label(axes,50,Y(t)+5,String(t),'end');});
      arrow(axes,{x1:64,y1:Y(0),x2:558,y2:Y(0)},'diagram-axis');arrow(axes,{x1:X(0),y1:604,x2:X(0),y2:110},'diagram-axis');
      label(axes,570,Y(0)+5,'x');label(axes,X(0)+12,109,'y');label(axes,X(0)+9,Y(0)+19,'O');
      svg.appendChild(axes);
      if(model.curve.kind==='ellipse'){
        svg.appendChild(node('ellipse',{cx:X(model.curve.cx),cy:Y(model.curve.cy),rx:model.curve.rx*scale,ry:model.curve.ry*scale,class:'conic-curve','data-conic-curve':'ellipse'}));
      } else {
        model.curve.branches.forEach(function(points,i){
          var branch=node('g',{'data-conic-branch':i===0?'left':'right'});
          branch.appendChild(node('polyline',{points:points.map(function(p){return X(p.x)+','+Y(p.y);}).join(' '),class:'conic-curve','data-conic-curve':'hyperbola'}));
          [[points[2],points[0]],[points[points.length-3],points[points.length-1]]].forEach(function(pair){
            var extension=node('g',{'data-curve-continuation':'window-edge'});arrow(extension,{x1:X(pair[0].x),y1:Y(pair[0].y),x2:X(pair[1].x),y2:Y(pair[1].y)},'conic-curve');branch.appendChild(extension);
          });svg.appendChild(branch);
        });
      }
      if(current.actualTangent)infiniteLine(svg,current.actualTangent.ends,'conic-tangent',{'data-actual-tangent':current.actualTangent.equation});
      infiniteLine(svg,current.lineEnds,'conic-current',{'data-current-line':current.lineEquation,'data-is-tangent':String(current.isTangent)});
      current.intersections.forEach(function(p){
        var point=node('g',{'data-intersection':p.key,'data-x':p.x,'data-y':p.y});
        point.appendChild(node('circle',{cx:X(p.x),cy:Y(p.y),r:5,class:'conic-point'}));
        label(point,X(p.x+p.labelDx),Y(p.y+p.labelDy),p.key,'middle');svg.appendChild(point);
      });
      var ledger=node('g',{'data-conic-ledger':current.key});
      ledger.appendChild(node('rect',{x:595,y:114,width:273,height:490,rx:9,class:'conic-ledger'}));
      label(ledger,611,142,'当前直线');label(ledger,611,170,current.lineEquation);
      label(ledger,611,208,'消元后先检查实际次数');
      current.eliminationLines.forEach(function(text,i){label(ledger,611,235+i*23,text);});
      label(ledger,611,287,current.degreeLabel);label(ledger,611,313,current.discriminantLabel);
      label(ledger,611,353,'有限交点：'+count+' 个');
      current.intersections.forEach(function(p,i){label(ledger,611,381+i*25,p.exact);});
      current.verdictLines.forEach(function(text,i){label(ledger,611,452+i*27,text);});
      label(ledger,611,576,'结论依据：方程与切线式');svg.appendChild(ledger);
      label(svg,450,652,'同一有限窗口：x、y 均为 −5 至 5，横纵轴每 1 单位等长','middle');
      label(svg,450,676,'箭头只示继续延伸；窗口边缘和无穷远处都不补算交点','middle');
      UI.clear(plot);plot.appendChild(svg);summary.textContent=current.description;
      buttons.forEach(function(button,i){button.setAttribute('aria-pressed',String(i===state));});
    }
    var controls=h('div.teaching-actions.conic-controls',{role:'group','aria-label':'选择椭圆或双曲线模型中的参数状态'},v.states.map(function(s,i){var button=h('button.btn',{type:'button',text:s.label,onclick:function(){state=i;draw();}});buttons.push(button);return button;}));
    draw();
    return h('div.conic-diagram',[h('p',{text:v.description}),controls,plot,summary,h('p.conic-limitation',{text:v.limitation}),h('p',{text:v.window}),h('details.conic-model',[h('summary',{text:'两种模型的方程与切线验证（完整文字说明）'}),Object.keys(v.models).map(function(key){var model=v.models[key];return h('p',{text:model.label+'：'+model.equation+'；直线族 '+model.family+'。'+model.elimination});}),h('ul',v.conditions.map(function(condition){return h('li',{text:condition});}))]),h('p.hint',{text:'可用 Tab 选中按钮、Enter 或空格切换。按钮只改变图示，不记录作答或掌握；窄屏可左右查看。当前状态说明与展开后的文字保留全部坐标、方程和结论。'})]);
  }
  function linkagePhaseProducts(v){
    var p=v.phaseModel,m=v.meiosisModel,phaseState=0,countState=m.defaultState,phaseButtons=[],countButtons=[];
    var phasePlot=h('div.linkage-scroll',{role:'region',tabindex:0,'aria-label':'模型一：相位、配子概率与完整测交子代，窄屏可横向查看'});
    var countPlot=h('div.linkage-scroll',{role:'region',tabindex:0,'aria-label':'模型二：四条染色单体与全部四产物清点，窄屏可横向查看'});
    var phaseSummary=h('p.linkage-status',{'aria-live':'polite','aria-atomic':'true'}),countSummary=h('p.linkage-status',{'aria-live':'polite','aria-atomic':'true'});
    function allele(g,x,y,a){g.appendChild(node('circle',{cx:x,cy:y,r:12,class:'linkage-allele'}));label(g,x,y+5,a,'middle');}
    function card(g,x,y,width,height){g.appendChild(node('rect',{x:x,y:y,width:width,height:height,rx:9,class:'linkage-card'}));}
    function percent(n){return String(Math.round(n*1000)/10)+'%';}
    function drawPhase(){
      var s=p.states[phaseState],svg=node('svg',{viewBox:'0 0 900 600',class:'linkage-visual linkage-phase-visual',role:'img','aria-label':s.description,'data-linkage-model':'phase','data-phase':s.key});
      svg.appendChild(node('title',{},'模型一：'+s.label+'，固定r=0.28'));svg.appendChild(node('desc',{},s.description));
      label(svg,32,28,'模型一 / 固定重组概率 r = 0.28，只比较已知相位');
      label(svg,32,54,'一条线代表一条同源染色体；字母直接标在两个位点上（不按距离比例）');
      card(svg,32,74,322,154);card(svg,382,74,486,154);
      s.homologs.forEach(function(homolog,i){
        var y=127+i*65,g=node('g',{'data-homolog':homolog});
        label(g,49,y-28,'同源染色体'+(i+1)+(i?'（虚线）':'（实线）'));
        line(g,65,y,321,y,i?'linkage-origin-b':'linkage-origin-a');allele(g,102,y,homolog[0]);allele(g,280,y,homolog[1]);svg.appendChild(g);
      });
      label(svg,400,102,'相位 '+s.phase+'　→　亲本型 '+s.parental.join('、'));
      label(svg,400,137,'测交亲本 aabb → 只提供 ab 配子');
      label(svg,400,172,'配子 + ab → 二倍体子代（两个位点都写全）');
      label(svg,400,207,'AaBb 简写本身不能说明两个位点的相位');
      label(svg,55,261,'待测配子');label(svg,144,261,'相对已知相位');label(svg,270,261,'概率（同一尺度）');label(svg,549,261,'测交贡献');label(svg,706,261,'完整子代');
      [0,.25,.5].forEach(function(t){label(svg,270+t*400,283,percent(t),'middle');});
      p.gametes.forEach(function(gamete,i){
        var y=315+i*49,probability=s.probabilities[i],parental=s.parental.indexOf(gamete)!==-1;
        var row=node('g',{'data-gamete':gamete,'data-probability':probability,'data-parental':String(parental),'data-tester':p.tester,'data-offspring':p.offspring[i]});
        label(row,55,y+5,gamete);label(row,153,y+5,parental?'亲本型':'重组型');
        line(row,270,y,470,y,'linkage-scale');
        row.appendChild(node('rect',{x:270,y:y-12,width:probability*400,height:24,class:parental?'linkage-parent-bar':'linkage-recombinant-bar','data-pixels-per-probability':400}));
        label(row,488,y+5,probability.toFixed(2));label(row,559,y+5,'+ '+p.tester);
        arrow(row,{x1:626,y1:y,x2:675,y2:y},'linkage-flow');label(row,713,y+5,p.offspring[i]);svg.appendChild(row);
      });
      var note=node('g',{'data-sample-phase':s.sampleCounts?s.key:'none'});card(note,32,498,836,76);
      if(s.sampleCounts){
        label(note,49,524,'仅例1原样本（AB/ab）：'+p.offspring.map(function(g,i){return g+' '+s.sampleCounts[i];}).join('；'));
        label(note,49,552,'N = 1000；重组 280/1000 = 28%。条形是拟合概率，原始计数保持不变。');
      }else{
        label(note,49,524,'另设 Ab/aB 且 r = 0.28 的比较模型；此状态没有观察样本。');
        label(note,49,552,'亲本型和重组型交换；配子与完整子代基因型的对应保持不变。');
      }
      svg.appendChild(note);label(svg,450,593,'每行补上测交亲本的 ab；配子 AB 不等于完整子代 AaBb','middle');
      UI.clear(phasePlot);phasePlot.appendChild(svg);phaseSummary.textContent=s.description;
      phaseButtons.forEach(function(button,i){button.setAttribute('aria-pressed',String(i===phaseState));});
    }
    function drawCounts(){
      var s=m.states[countState],full=s.description+' '+m.exchange+' '+m.conditions.join(' ');
      var svg=node('svg',{viewBox:'0 0 900 890',class:'linkage-visual linkage-count-visual',role:'img','aria-label':full,'data-linkage-model':'four-products','data-count-state':s.key,'data-phase':m.phase});
      svg.appendChild(node('title',{},'模型二：'+s.label+'，清点全部四产物'));svg.appendChild(node('desc',{},full));
      label(svg,32,28,'模型二 / 独立四产物模型：相位固定 Ab/aB，不沿用上图的 r');
      label(svg,32,55,'每细胞复制后的4条染色单体 → 全部4个单倍体产物；两位点在同一对同源染色体上');
      [false,true].forEach(function(single){
        var x=single?460:32,g=node('g',{'data-cell-crossovers':single?1:0}),left=single?505:77,right=single?726:298;
        card(g,x,82,408,340);label(g,x+16,110,single?'一次互换：中间两条非姐妹参与':'零次互换：四条保持原组合');
        [145,200,255,310].forEach(function(y,i){
          var source=i<2?'a':'b',endRow=single&&i===1?2:single&&i===2?1:i,endY=145+endRow*55;
          var endSource=single&&(i===1||i===2)?(source==='a'?'b':'a'):source;
          var product=m[(single?'single':'zero')+'ProductRows'][endRow];
          var chromatid=node('g',{'data-chromatid':i+1,'data-product':product,'data-recombinant':String(source!==endSource),'data-left-origin':source,'data-right-origin':endSource});
          if(single&&(i===1||i===2)){
            chromatid.appendChild(node('polyline',{points:left+','+y+' 579,'+y+' 616,227.5',class:'linkage-origin-'+source,'data-segment':'left-of-crossing'}));
            chromatid.appendChild(node('polyline',{points:'616,227.5 653,'+endY+' '+right+','+endY,class:'linkage-origin-'+endSource,'data-segment':'crossing-to-right-end'}));
          }else{line(chromatid,left,y,right,y,'linkage-origin-'+source);}
          allele(chromatid,left+27,y,source==='a'?'A':'a');allele(chromatid,right-24,endY,endSource==='a'?'b':'B');
          arrow(chromatid,{x1:right+10,y1:endY,x2:right+42,y2:endY},'linkage-flow');
          label(chromatid,right+76,endY+5,product,'middle');g.appendChild(chromatid);
        });
        // Two brackets identify the sister pairs before any exchange; only the
        // inner member of each pair is connected to the other homolog's end.
        [[136,209],[246,319]].forEach(function(ys,i){
          g.appendChild(node('polyline',{points:(left-10)+','+ys[0]+' '+(left-17)+','+ys[0]+' '+(left-17)+','+ys[1]+' '+(left-10)+','+ys[1],class:'linkage-sister-pair','data-sister-pair':i+1}));
        });
        if(single){
          g.appendChild(node('circle',{cx:616,cy:227.5,r:4,class:'linkage-crossing','data-crossing':'between-loci'}));
          label(g,x+16,351,'沿对角线接回：Ab → AB，aB → ab');
          label(g,x+16,381,'每细胞：2个亲本型 + 2个重组型');
        }else{
          label(g,x+16,351,'左侧括号各是一对姐妹染色单体');
          label(g,x+16,381,'每细胞：Ab×2 + aB×2（全为亲本型）');
        }
        label(g,x+16,407,'实线：原 Ab 来源；虚线：原 aB 来源');svg.appendChild(g);
      });
      label(svg,32,449,'交换交叉点一侧直到右端的对应片段，不是只交换两个位点之间的小段。');
      label(svg,32,473,'图示只表达片段来源与连接；右侧字母是单倍体产物，不是二倍体测交子代。');
      var ledger=node('g',{'data-count-ledger':s.key});card(ledger,32,490,836,258);
      label(ledger,49,516,s.zeroCells+' 个零次互换 + '+s.singleCells+' 个一次互换 = '+m.cells+' 个细胞（每个均保留4产物）');
      label(ledger,65,551,'产物类型');label(ledger,257,551,'零次细胞贡献');label(ledger,472,551,'一次细胞贡献');label(ledger,717,551,'合计');
      m.gametes.forEach(function(gamete,i){
        var y=587+i*38,row=node('g',{'data-count-product':gamete,'data-zero-count':s.zeroCounts[i],'data-single-count':s.singleCounts[i],'data-total-count':s.totals[i]});
        label(row,65,y,gamete+(i<2?'（亲本型）':'（重组型）'));label(row,279,y,s.zeroCells+' × '+m.zeroProducts[i]+' = '+s.zeroCounts[i]);
        label(row,487,y,s.singleCells+' × 1 = '+s.singleCounts[i]);label(row,725,y,String(s.totals[i]));ledger.appendChild(row);
      });
      label(ledger,49,732,'产物总数 = '+s.totals.join(' + ')+' = '+s.totalProducts+' = 160 × 4');svg.appendChild(ledger);
      var fractions=node('g',{'data-recombinant-products':s.recombinantProducts,'data-total-products':s.totalProducts,'data-single-cells':s.singleCells,'data-total-cells':m.cells});
      label(fractions,49,784,'按产物算 r：('+s.totals[2]+' + '+s.totals[3]+') / '+s.totalProducts+' = '+percent(s.recombinationRate));
      label(fractions,49,815,'按细胞算 f：'+s.singleCells+' / '+m.cells+' = '+percent(s.exchangeCellFraction));svg.appendChild(fractions);
      label(svg,32,849,'仅在本零次或一次、全部四产物保留模型中：r = 2fN / (4N) = f/2');
      label(svg,32,877,s.singleCells===m.cells?'本状态四类各160、r=50%；位点仍在同一染色体上，不能唯一证明不同染色体。':'一次互换产生2个重组产物；细胞数和产物数使用不同分母。');
      UI.clear(countPlot);countPlot.appendChild(svg);countSummary.textContent=s.description;
      countButtons.forEach(function(button,i){button.setAttribute('aria-pressed',String(i===countState));});
    }
    var phaseControls=h('div.teaching-actions.linkage-controls',{role:'group','aria-label':'模型一：选择已知相位，固定r=0.28'},p.states.map(function(s,i){var button=h('button.btn',{type:'button',text:s.label,onclick:function(){phaseState=i;drawPhase();}});phaseButtons.push(button);return button;}));
    var countControls=h('div.teaching-actions.linkage-controls',{role:'group','aria-label':'模型二：选择160个细胞中恰有一次互换的细胞数'},m.states.map(function(s,i){var button=h('button.btn',{type:'button',text:s.label,onclick:function(){countState=i;drawCounts();}});countButtons.push(button);return button;}));
    drawPhase();drawCounts();
    return h('div.linkage-diagram',[h('p',{text:v.description}),
      h('section.linkage-phase-panel',[h('h4',{text:'模型一 · 相位 → 配子概率 → 测交子代'}),h('p',{text:'例1拟合模型与另设相位比较：固定r=0.28，测试亲本始终是aabb。'}),phaseControls,phasePlot,phaseSummary]),
      h('section.linkage-count-panel',[h('h4',{text:'模型二 · 四条染色单体 → 四产物 → 两种分母'}),h('p.linkage-separation',{text:m.conditions[0]}),countControls,countPlot,countSummary,h('p',{text:m.exchange}),h('details.linkage-model',[h('summary',{text:'模型二适用条件与全部状态的文字说明'}),h('ul',m.conditions.map(function(t){return h('li',{text:t});})),m.states.map(function(s){return h('p',{text:s.description});})])]),
      h('p.hint',{text:'可用 Tab 选中按钮、Enter 或空格切换。窄屏可左右查看；两组按钮各自只改变本图，不记录作答或掌握。图下文字保留当前概率、完整基因型、产物计数与适用条件。'})]);
  }
  function nucleicChemicalConnections(v){
    if(!Array.isArray(v.sugar_cases)||v.sugar_cases.length!==2||!Array.isArray(v.states)||v.states.length!==3||v.upper!=='AGTC'||v.lower!=='TCAG')return null;
    var sugarIndex=0,chainIndex=0,sugarButtons=[],chainButtons=[];
    function plot(label){return h('div.nucleic-scroll',{role:'region',tabindex:0,'aria-label':label+'；窄屏可左右查看',style:{overflowX:'auto',maxWidth:'100%'}});}
    var sugarPlot=plot('糖位点连接示意'),backbonePlot=plot('3′/5′磷酸二酯连接路径'),chainPlot=plot('两链配对与骨架计数');
    var sugarStatus=h('p',{'aria-live':'polite','aria-atomic':'true'}),chainStatus=h('p',{'aria-live':'polite','aria-atomic':'true'});
    function txt(svg,x,y,value,size,anchor){svg.appendChild(node('text',{x:x,y:y,'text-anchor':anchor||'middle','font-size':size||15,'font-family':'sans-serif',fill:'var(--text)'},value));}
    function bond(svg,x1,y1,x2,y2,dashed){svg.appendChild(node('line',{x1:x1,y1:y1,x2:x2,y2:y2,stroke:dashed?'var(--accent)':'var(--text-2)','stroke-width':2,'stroke-dasharray':dashed?'4 3':'none','data-nucleic-bond':dashed?'hydrogen':'covalent'}));}
    function atom(svg,x,y,label,role){var group=node('g',{'data-nucleic-role':role||label});group.appendChild(node('circle',{cx:x,cy:y,r:18,fill:'var(--surface)',stroke:'var(--border-strong)','stroke-width':1}));txt(group,x,y+5,label,14);svg.appendChild(group);}
    function svgBox(width,height,minWidth,aria,kind){var svg=node('svg',{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':aria,'data-nucleic-panel':kind,style:'display:block;width:100%;max-width:'+width+'px;min-width:'+minWidth+'px;height:auto;background:var(--surface)'});svg.appendChild(node('title',{},aria));return svg;}
    function drawSugar(){
      var current=v.sugar_cases[sugarIndex],svg=svgBox(330,335,300,current.label+'。'+current.summary,'sugar');svg.setAttribute('data-sugar-kind',current.key);
      var ring=[[80,158],[159,115],[225,158],[198,232],[109,232]];
      ring.forEach(function(p,i){var q=ring[(i+1)%ring.length];bond(svg,p[0],p[1],q[0],q[1]);});
      bond(svg,80,158,38,112);bond(svg,38,112,38,72);bond(svg,38,72,38,28);bond(svg,225,158,288,158);bond(svg,109,232,79,288);bond(svg,198,232,228,288);
      atom(svg,80,158,'C4′','sugar-4');atom(svg,159,115,'O','ring-oxygen');atom(svg,225,158,'C1′','sugar-1');atom(svg,198,232,'C2′','sugar-2');atom(svg,109,232,'C3′','sugar-3');atom(svg,38,112,'C5′','sugar-5');
      atom(svg,38,72,'O','five-prime-oxygen');atom(svg,38,28,'P','phosphate-center');
      svg.appendChild(node('rect',{x:253,y:141,width:73,height:34,rx:7,fill:'var(--accent-soft)',stroke:'var(--border-strong)'}));txt(svg,289,163,'碱基 A',14);
      atom(svg,79,288,'OH','three-prime-hydroxyl');var highlight=node('g',{'data-two-prime-substituent':current.substituent});highlight.appendChild(node('rect',{x:201,y:268,width:54,height:40,rx:8,fill:'var(--accent-soft)',stroke:'var(--accent)','stroke-width':2}));txt(highlight,228,294,current.substituent,18);svg.appendChild(highlight);
      txt(svg,165,326,'比较2′位；其他省略部分不参与计数',14);
      UI.clear(sugarPlot);sugarPlot.appendChild(svg);sugarStatus.textContent=current.summary;sugarButtons.forEach(function(b,i){b.setAttribute('aria-pressed',String(i===sugarIndex));});
    }
    function drawBackbone(){
      var svg=svgBox(540,150,490,'一个糖的3′位经氧、磷酸中心和氧连到另一个糖的5′位；磷酸其余氧和电荷省略','backbone');
      var labels=['糖A C3′','O','P','O','C5′ 糖B'],xs=[65,171,270,369,475];
      xs.slice(0,-1).forEach(function(x,i){bond(svg,x,77,xs[i+1],77);});
      labels.forEach(function(value,i){svg.appendChild(node('rect',{x:xs[i]-(i===0||i===4?57:23),y:55,width:i===0||i===4?114:46,height:44,rx:7,fill:'var(--surface)',stroke:'var(--border-strong)','data-linkage-position':String(i)}));txt(svg,xs[i],83,value,16);});
      txt(svg,270,27,'一处跨接两个糖的磷酸二酯连接桥',16);txt(svg,270,134,'P的其他氧和电荷省略；不是P只有两条键',15);backbonePlot.appendChild(svg);
    }
    function drawChains(){
      var current=v.states[chainIndex],svg=svgBox(480,445,450,current.summary,'chains');svg.setAttribute('data-chain-state',current.key);
      txt(svg,76,24,'5′',17);txt(svg,404,24,'3′',17);txt(svg,76,365,'3′',17);txt(svg,404,365,'5′',17);
      [76,404].forEach(function(x,side){for(var i=0;i<3;i++){var y=62+i*85,next=y+85,cut=current.key==='cut'&&side===0&&i===1;if(cut){var terminal=node('g',{'data-terminal-phosphate':'illustrated-end'});bond(terminal,x,(y+next)/2,x,next);atom(terminal,x,(y+next)/2,'P','retained-terminal-phosphate');svg.appendChild(terminal);txt(svg,x-28,y+30,'×',22);continue;}var g=node('g',{'data-backbone-bridge':side+'-'+i});bond(g,x,y,x,next);atom(g,x,(y+next)/2,'P','internal-phosphate');svg.appendChild(g);}});
      for(var i=0;i<4;i++){
        var y=62+i*85,baseA=v.upper[i],baseB=v.lower[i];bond(svg,76,y,182,y);bond(svg,298,y,404,y);
        var left=node('g',{'data-nucleotide-unit':'left-'+i}),right=node('g',{'data-nucleotide-unit':'right-'+i});atom(left,76,y,'糖','sugar');atom(right,404,y,'糖','sugar');svg.appendChild(left);svg.appendChild(right);
        [baseA,baseB].forEach(function(base,j){var x=j?298:182;svg.appendChild(node('rect',{x:x-22,y:y-18,width:44,height:36,rx:7,fill:'var(--accent-soft)',stroke:'var(--border-strong)','data-base':base}));txt(svg,x,y+6,base,19);});
        if(current.key==='paired'){var count=baseA==='A'||baseA==='T'?2:3;var pairs=node('g',{'data-base-pair':baseA+'-'+baseB,'data-pair-bonds':String(count)});for(var j=0;j<count;j++)bond(pairs,207,y+(j-(count-1)/2)*7,273,y+(j-(count-1)/2)*7,true);svg.appendChild(pairs);}
      }
      txt(svg,240,389,'实线：共价连接　虚线：配对氢键　×：断开',14);txt(svg,240,412,'糖—P为简化骨架，部分氧与端基省略',14);txt(svg,240,432,'不可用本图统计总P/O原子',14);UI.clear(chainPlot);chainPlot.appendChild(svg);chainStatus.textContent=current.summary;chainButtons.forEach(function(b,i){b.setAttribute('aria-pressed',String(i===chainIndex));});
    }
    var sugarControls=h('div.teaching-actions',{role:'group','aria-label':'比较核糖与2′-脱氧核糖'},v.sugar_cases.map(function(s,i){var b=h('button.btn',{type:'button',text:s.label,onclick:function(){sugarIndex=i;drawSugar();}});sugarButtons.push(b);return b;}));
    var chainControls=h('div.teaching-actions',{role:'group','aria-label':'比较配对解开与骨架切断'},v.states.map(function(s,i){var b=h('button.btn',{type:'button',text:s.label,onclick:function(){chainIndex=i;drawChains();}});chainButtons.push(b);return b;}));
    drawSugar();drawBackbone();drawChains();
    return h('div.nucleic-chemical-diagram',[h('p',{text:v.description}),h('section',[h('h4',{text:'① 看2′位：OH与H'}),sugarControls,sugarPlot,sugarStatus]),h('section',[h('h4',{text:'② 沿链：3′与5′之间的连接桥'}),backbonePlot]),h('section',[h('h4',{text:'③ 跨链配对，与沿链连接分开数'}),chainControls,chainPlot,chainStatus]),h('p.hint',{text:v.limitation}),h('p.hint',{text:'切断态选择一侧P—O连接断开作示意，P仍保留在一侧；不据图确定真实水解末端形态。按钮只切换示意，不记录作答或掌握分；窄屏可左右查看。'})]);
  }
  var vennSerial=0;
  function setVennRegions(v){
    if(!Array.isArray(v.models)||!v.models.length||!Array.isArray(v.operations)||!v.operations.length||!Array.isArray(v.region_names)||v.region_names.length!==4)return null;
    if(!v.models.every(function(m){return m && Array.isArray(m.regions) && m.regions.length===4 && (m.mode==='elements' ? m.regions.every(function(r){return Array.isArray(r) && r.every(Number.isFinite);}) : m.mode==='counts' && m.regions.every(function(n){return Number.isInteger(n)&&n>=0;}));}) || !v.operations.every(function(o){return o && Array.isArray(o.mask)&&o.mask.length===4&&o.mask.every(function(x){return typeof x==='boolean';});}))return null;
    var modelIndex=0,operationIndex=0,modelButtons=[],operationButtons=[];
    var plot=h('div.venn-scroll',{role:'region',tabindex:0,'aria-label':'全集矩形内的四区域Venn图；窄屏可左右查看',style:{overflowX:'auto',maxWidth:'100%'}}),summary=h('p',{'aria-live':'polite','aria-atomic':'true'});
    function textAt(svg,x,y,text,size,anchor){svg.appendChild(node('text',{x:x,y:y,'text-anchor':anchor||'middle','font-size':size||16,'font-family':'sans-serif',fill:'var(--text)'},text));}
    function circle(attrs){return node('circle',Object.assign({cy:215,r:125},attrs));}
    function result(m,o){
      if(o.key==='all-regions')return '先定位四个区域；全集合计'+m.universe_size+(m.mode==='counts'?'人':'个元素')+'。';
      var chosen=m.regions.filter(function(_,i){return o.mask[i];});
      if(m.mode==='counts')return '选中区域合计：'+chosen.reduce(function(sum,x){return sum+x;},0)+'人';
      var values=[].concat.apply([],chosen).sort(function(a,b){return a-b;});return '选中元素：'+(values.length?'{'+values.join(', ')+'}':'∅');
    }
    function draw(){
      var m=v.models[modelIndex],o=v.operations[operationIndex],prefix='set-venn-'+(++vennSerial),description=m.description+' '+o.label+'：'+o.meaning+' '+result(m,o)+' '+v.limitation;
      var svg=node('svg',{viewBox:'0 0 600 455',role:'img','aria-label':description,'data-venn-model':m.key,'data-venn-operation':o.key,style:'display:block;width:100%;max-width:600px;min-width:500px;height:auto;background:var(--surface)'});
      svg.appendChild(node('title',{},v.title));svg.appendChild(node('desc',{},description));
      var defs=node('defs'),pattern=node('pattern',{id:prefix+'-selected',width:8,height:8,patternUnits:'userSpaceOnUse'});
      pattern.appendChild(node('rect',{width:8,height:8,fill:'var(--accent-soft)'}));pattern.appendChild(node('path',{d:'M-2 2 L2 -2 M0 8 L8 0 M6 10 L10 6',stroke:'var(--accent)','stroke-width':1,opacity:.38}));defs.appendChild(pattern);
      var clipB=node('clipPath',{id:prefix+'-clip-b'});clipB.appendChild(circle({cx:375}));defs.appendChild(clipB);
      ['a','b'].forEach(function(which){var mask=node('mask',{id:prefix+'-not-'+which,maskUnits:'userSpaceOnUse',x:0,y:0,width:600,height:455});mask.appendChild(node('rect',{x:0,y:0,width:600,height:455,fill:'#fff'}));mask.appendChild(circle({cx:which==='a'?225:375,fill:'#000'}));defs.appendChild(mask);});svg.appendChild(defs);
      var fill=function(selected){return selected?'url(#'+prefix+'-selected)':'var(--surface)';};
      svg.appendChild(node('rect',{x:24,y:48,width:552,height:320,rx:4,fill:fill(o.mask[3]),stroke:'var(--text-2)','stroke-width':2,'data-universe-boundary':'U'}));
      svg.appendChild(circle({cx:225,fill:'var(--surface)'}));svg.appendChild(circle({cx:375,fill:'var(--surface)'}));
      svg.appendChild(circle({cx:225,fill:fill(o.mask[0]),mask:'url(#'+prefix+'-not-b)'}));svg.appendChild(circle({cx:375,fill:fill(o.mask[2]),mask:'url(#'+prefix+'-not-a)'}));svg.appendChild(circle({cx:225,fill:fill(o.mask[1]),'clip-path':'url(#'+prefix+'-clip-b)'}));
      [225,375].forEach(function(x){svg.appendChild(circle({cx:x,fill:'none',stroke:'var(--text-2)','stroke-width':2}));});
      textAt(svg,49,76,'U',20);textAt(svg,167,127,'A',20);textAt(svg,433,127,'B',20);
      var positions=[[167,211],[300,211],[433,211],[510,96]];
      positions.forEach(function(p,i){var g=node('g',{'data-venn-region':String(i),'data-selected':String(!!o.mask[i])});var values=m.regions[i],value=m.mode==='counts'?String(values)+'人':values.length?'{'+values.join(', ')+'}':'∅';
        textAt(g,p[0],p[1]-16,(o.mask[i]?'✓ ':'')+v.region_names[i],i===1?14:15);textAt(g,p[0],p[1]+13,value,19);svg.appendChild(g);});
      textAt(svg,300,26,o.label+' · '+m.label,17);textAt(svg,300,403,result(m,o),18);textAt(svg,300,434,'斜线+✓表示选区；图形面积不表示元素个数或人数',14);
      UI.clear(plot);plot.appendChild(svg);summary.textContent=m.description+' '+o.meaning+' '+result(m,o);modelButtons.forEach(function(b,i){b.setAttribute('aria-pressed',String(i===modelIndex));});operationButtons.forEach(function(b,i){b.setAttribute('aria-pressed',String(i===operationIndex));});
    }
    var modelControls=h('div.teaching-actions',{role:'group','aria-label':'选择有限集合或人数情境'},v.models.map(function(m,i){var b=h('button.btn',{type:'button',text:m.label,onclick:function(){modelIndex=i;draw();}});modelButtons.push(b);return b;}));
    var operationControls=h('div.teaching-actions',{role:'group','aria-label':'选择集合运算的区域'},v.operations.map(function(o,i){var b=h('button.btn',{type:'button',text:o.label,onclick:function(){operationIndex=i;draw();}});operationButtons.push(b);return b;}));
    draw();return h('div.set-venn-diagram',[h('p',{text:'两个情境使用相同四区域逻辑，但各自保留原来的全集与数据。'}),modelControls,operationControls,plot,summary,h('p.hint',{text:v.limitation}),h('p.hint',{text:'按钮只改变图示，不记录作答或掌握分。需要时可左右查看，图中选区同时以斜线、✓和文字标明。'})]);
  }
  var bisectionSerial=0;
  function bisectionWorkflow(v){
    // Deliberately a fixed teaching model, not an arbitrary numerical solver.
    if(v.function!=='x²−2'||v.a!==1||v.b!==2||v.epsilon!==1/32||v.max_halvings!==4)return null;
    var serial='bisection-'+(++bisectionSerial),mode='flow',selected=0,states=[],a=v.a,b=v.b,epsilon=v.epsilon;
    function f(x){return x*x-2;}
    for(var n=0;n<=v.max_halvings;n++){
      var c=(a+b)/2,fa=f(a),fb=f(b),fc=f(c),error=(b-a)/2,stop=fc===0?'exact':error<=epsilon?'width':'';
      states.push({n:n,a:a,b:b,c:c,fa:fa,fb:fb,fc:fc,width:b-a,error:error,stop:stop,side:fa*fc<0?'left':'right'});
      if(stop)break;if(fa*fc<0)b=c;else a=c;
    }
    var plot=h('div.bisection-scroll',{role:'region',tabindex:0,'aria-label':'二分法流程或区间图；窄屏可左右查看',style:{overflowX:'auto',maxWidth:'100%'}}),description=h('p',{'aria-live':'polite','aria-atomic':'true'}),modes=[],steps=[];
    function text(svg,x,y,lines,size,anchor){String(lines).split('\n').forEach(function(line,i){svg.appendChild(node('text',{x:x,y:y+i*(size+6),'text-anchor':anchor||'middle','font-size':size,'font-family':'sans-serif',fill:'var(--text)'},line));});}
    function svgBase(width,height,label,type){var s=node('svg',{viewBox:'0 0 '+width+' '+height,width:width,height:height,role:'img','aria-label':label,'data-bisection-panel':type,style:'display:block;width:100%;max-width:'+width+'px;min-width:'+Math.min(width,700)+'px;height:auto;background:var(--surface)'});s.appendChild(node('title',{},label));return s;}
    function flow(){
      var svg=svgBase(840,1005,'二分法程序框图：前提、精确根与误差停止分支','flow'),defs=node('defs'),marker=node('marker',{id:serial+'-arrow',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto-start-reverse'});marker.appendChild(node('path',{d:'M0 0 L10 5 L0 10 Z',fill:'var(--text-2)'}));defs.appendChild(marker);svg.appendChild(defs);
      function box(id,x,y,w,height,lines){svg.appendChild(node('rect',{x:x,y:y,width:w,height:height,rx:8,fill:'var(--accent-soft)',stroke:'var(--text-2)','stroke-width':1.5,'data-flow-node':id}));text(svg,x+w/2,y+25,lines,16);}
      function diamond(id,y,rx,lines){svg.appendChild(node('path',{d:'M420 '+(y-42)+' L'+(420+rx)+' '+y+' L420 '+(y+42)+' L'+(420-rx)+' '+y+' Z',fill:'var(--surface)',stroke:'var(--text-2)','stroke-width':1.5,'data-flow-node':id}));text(svg,420,y-(String(lines).includes('\n')?7:-5),lines,16);}
      function edge(id,d,label,x,y){svg.appendChild(node('path',{d:d,fill:'none',stroke:'var(--text-2)','stroke-width':1.8,'marker-end':'url(#'+serial+'-arrow)','data-flow-edge':id}));if(label)text(svg,x,y,label,15);}
      box('input',220,15,400,66,'输入 a<b、ε>0 与函数 f\n先核对函数与区间的前提');
      diamond('continuous',145,145,'已确认 f 在[a,b]上连续？');box('continuity-unconfirmed',620,111,195,70,'连续性未确认\n本方法不保证');edge('input-continuous','M420 81 V103');edge('continuous-no','M565 145 H620','否',592,135);edge('continuous-yes','M420 187 V213','是',443,204);
      diamond('endpoint-root',255,155,'f(a)=0 或 f(b)=0？');box('return-endpoint',625,220,190,70,'输出命中的端点\n精确根');edge('endpoint-yes','M575 255 H625','是',600,246);edge('endpoint-no','M420 297 V323','否',443,315);
      diamond('opposite-endpoints',365,140,'两端点函数值异号？');box('initialization-failed',625,327,190,78,'异号前提未满足\n此判据不能初始化');edge('sign-no','M560 365 H625','否',593,355);edge('sign-yes','M420 407 V443','是',443,429);
      box('midpoint',250,443,340,55,'计算 c=(a+b)/2 与 f(c)');edge('midpoint-exact','M420 498 V518');diamond('midpoint-root',560,135,'f(c)=0？');box('return-exact',625,525,190,70,'输出 c\n精确根');edge('midpoint-yes','M555 560 H625','是',590,550);edge('midpoint-no','M420 602 V623','否',443,619);
      diamond('width-stop',665,155,'(b−a)/2≤ε？');box('return-approximate',625,624,195,87,'输出 c：近似根\n误差≤(b−a)/2≤ε');edge('width-yes','M575 665 H625','是',600,653);edge('width-no','M420 707 V738','否',443,730);
      diamond('which-half',780,155,'f(a) 与 f(c)异号？');box('update-b',100,870,220,60,'令 b=c');box('update-a',520,870,220,60,'令 a=c');edge('half-left','M265 780 H210 V870','是',228,767);edge('half-right','M575 780 H630 V870','否',607,767);
      edge('loop-left','M210 930 V965 H55 V470 H250');edge('loop-right','M630 930 V965 H55');text(svg,124,703,'继续循环',16);text(svg,420,995,'前提未满足不等于方程无根；这里判断的是能否按此方法继续',15);
      return svg;
    }
    function trace(s){
      var svg=svgBase(760,330,'x²−2第'+s.n+'次折半后当前区间和停止依据','trace');svg.setAttribute('data-bisection-step',String(s.n));svg.setAttribute('data-bisection-stop',s.stop||'continue');
      text(svg,380,27,'已完成 '+s.n+' 次折半　f(x)=x²−2　目标 ε=1/32',18);
      text(svg,380,58,'当前区间 ['+s.a+', '+s.b+']；此行放大当前区间',17);
      var x1=105,x2=655,mid=380,y=143;
      svg.appendChild(node('line',{x1:x1,y1:y,x2:x2,y2:y,stroke:'var(--text-2)','stroke-width':3}));
      var start=s.stop?x1:s.side==='left'?x1:mid,end=s.stop?x2:s.side==='left'?mid:x2;
      svg.appendChild(node('rect',{x:start,y:y-8,width:end-start,height:16,fill:'var(--accent-soft)',stroke:'var(--accent)','stroke-width':2,'data-retained-side':s.stop?'output-current':s.side}));
      [[x1,'a='+s.a,s.fa],[mid,'c='+s.c,s.fc],[x2,'b='+s.b,s.fb]].forEach(function(p,i){svg.appendChild(node('circle',{cx:p[0],cy:y,r:i===1?6:4,fill:'var(--accent)','data-bisection-position':['a','c','b'][i]}));text(svg,p[0],105,p[1],17);text(svg,p[0],192,'f='+(p[2]>0?'+':'')+p[2],16);});
      text(svg,380,165,'着色为下一轮保留区间；达到误差目标时为最终区间',14);
      text(svg,380,231,'区间宽度 '+s.width+'；输出当前中点的误差界 '+s.error,17);
      var decision=s.stop==='exact'?'f(c)=0，输出精确根':s.stop==='width'?'半宽 '+s.error+'≤1/32，输出近似根 '+s.c:'半宽仍大于1/32；'+(s.side==='left'?'f(a)与f(c)异号，下一步令 b=c':'f(c)与f(b)异号，下一步令 a=c');
      text(svg,380,273,decision,16);text(svg,380,310,'示意线已放大；不同帧的实际宽度以数值为准',15);return svg;
    }
    function draw(){UI.clear(plot);plot.appendChild(mode==='flow'?flow():trace(states[selected]));var s=states[selected];description.textContent=mode==='flow'?'连续性需要先由函数性质确认，不能用几个取样点代替。端点命中、中点命中与区间足够短分别处理。':'当前已完成'+s.n+'次折半；区间['+s.a+','+s.b+']，中点'+s.c+'。'+(s.stop?'停止并输出近似值及误差界。':'继续按函数值符号选择一半。');modes.forEach(function(b,i){b.setAttribute('aria-pressed',String((i===0?'flow':'trace')===mode));});steps.forEach(function(b,i){b.setAttribute('aria-pressed',String(i===selected));});stepControls.hidden=mode!=='trace';}
    var modeControls=h('div.teaching-actions',{role:'group','aria-label':'选择二分法程序框图或逐步演示'},['先看程序框图','再看逐步折半'].map(function(label,i){var b=h('button.btn',{type:'button',text:label,onclick:function(){mode=i===0?'flow':'trace';draw();}});modes.push(b);return b;}));
    var stepControls=h('div.teaching-actions',{role:'group','aria-label':'选择已完成的区间折半次数'},states.map(function(s,i){var b=h('button.btn',{type:'button',text:s.n+' 次折半',onclick:function(){selected=i;draw();}});steps.push(b);return b;}));
    draw();return h('div.bisection-workflow',[h('p',{text:'先看判断顺序，再对照固定例子。按钮只改变图示，不记作答或掌握分。'}),modeControls,stepControls,plot,description,h('p.hint',{text:'固定教学演示：f(x)=x²−2在[1,2]连续且初始端点异号，使用前四次精确二进制分数。不是支持任意函数的求根器；实际计算器显示接近零不能代替精确命中判断。'})]);
  }
  var futureTimelineSerial=0;
  function relativeFutureTimeline(v){
    if(!Array.isArray(v.models)||v.models.length!==2||!v.models.every(function(m){return m&&[m.anchor,m.event,m.now].every(Number.isFinite)&&m.anchor<m.event&&m.anchor<m.now&&m.event!==m.now&&['label','sentence','meaning','anchor_label','event_label','now_label'].every(function(k){return typeof m[k]==='string'&&m[k].trim();});}))return null;
    var selected=0,buttons=[],serial='future-timeline-'+(++futureTimelineSerial),plot=h('div.future-timeline-scroll',{role:'region',tabindex:0,'aria-label':'过去参照点、当时预期时间与现在的关系，窄屏可左右查看',style:{overflowX:'auto',maxWidth:'100%'}}),sentence=h('p.course-english',{lang:'en'}),summary=h('p',{'aria-live':'polite','aria-atomic':'true'});
    function txt(svg,x,y,value,size,anchor){svg.appendChild(node('text',{x:x,y:y,'text-anchor':anchor||'middle','font-size':size||17,'font-family':'sans-serif',fill:'var(--text)'},value));}
    function draw(){
      var m=v.models[selected],max=Math.max(m.event,m.now),X=function(value){return 110+(value-m.anchor)/(max-m.anchor)*530;},a=X(m.anchor),e=X(m.event),now=X(m.now),relation=m.event<m.now?'预期时间早于现在':'预期时间晚于现在';
      var svg=node('svg',{viewBox:'0 0 760 345',role:'img','aria-label':m.meaning+' '+relation+'；实际是否发生，需其他证据。','data-future-model':m.key,'data-relative-now':m.event<m.now?'before':'after',style:'display:block;width:100%;max-width:760px;min-width:600px;height:auto;background:var(--surface)'});svg.appendChild(node('title',{},'从过去看未来，不等于事件一定在现在之前'));svg.appendChild(node('desc',{},m.sentence+' '+m.meaning));
      var defs=node('defs'),marker=node('marker',{id:serial+'-arrow',viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto'});marker.appendChild(node('path',{d:'M0 0 L10 5 L0 10 Z',fill:'var(--accent)'}));defs.appendChild(marker);svg.appendChild(defs);
      svg.appendChild(node('line',{x1:65,y1:180,x2:710,y2:180,stroke:'var(--text-2)','stroke-width':2}));svg.appendChild(node('path',{d:'M702 174 L710 180 L702 186',fill:'none',stroke:'var(--text-2)','stroke-width':2}));txt(svg,705,207,'时间推进',14,'end');
      svg.appendChild(node('line',{x1:a,y1:102,x2:a,y2:180,stroke:'var(--text-2)','stroke-width':1.5}));svg.appendChild(node('circle',{cx:a,cy:180,r:6,fill:'var(--accent)','data-time-role':'anchor','data-time-value':m.anchor}));txt(svg,a,47,'过去参照点',18);txt(svg,a,79,m.anchor_label,15);
      svg.appendChild(node('line',{x1:e,y1:102,x2:e,y2:220,stroke:'var(--accent)','stroke-width':2,'stroke-dasharray':'5 4','data-expected-event-line':'true'}));svg.appendChild(node('path',{d:'M'+e+' 171 L'+(e+9)+' 180 L'+e+' 189 L'+(e-9)+' 180 Z',fill:'var(--surface)',stroke:'var(--accent)','stroke-width':2,'data-time-role':'expected-event','data-time-value':m.event}));txt(svg,e,47,'当时预期的事件时间',18);txt(svg,e,79,m.event_label,15);
      svg.appendChild(node('path',{d:'M'+(a+12)+' 135 H'+(e-12),fill:'none',stroke:'var(--accent)','stroke-width':2.5,'marker-end':'url(#'+serial+'-arrow)','data-past-future-direction':'forward'}));txt(svg,(a+e)/2,120,'当时看向后续事件',15);
      svg.appendChild(node('line',{x1:now,y1:180,x2:now,y2:226,stroke:'var(--text-2)','stroke-width':1.5}));svg.appendChild(node('rect',{x:now-5,y:175,width:10,height:10,fill:'var(--text)','data-time-role':'now','data-time-value':m.now}));txt(svg,now,253,m.now_label,17);
      txt(svg,380,292,relation+'；仍然是相对于过去参照点的“将来”',16);txt(svg,380,327,'虚线只标预期时间；是否实际发生，另看上下文',15);
      UI.clear(plot);plot.appendChild(svg);sentence.textContent=m.sentence;summary.textContent=m.meaning+' '+relation+'，并不改变它晚于过去参照点的关系。';buttons.forEach(function(b,i){b.setAttribute('aria-pressed',String(i===selected));});
    }
    var controls=h('div.teaching-actions',{role:'group','aria-label':'比较现在与预期事件的两种先后关系'},v.models.map(function(m,i){var b=h('button.btn',{type:'button',text:m.label,onclick:function(){selected=i;draw();}});buttons.push(b);return b;}));draw();return h('div.relative-future-timeline',[controls,plot,sentence,summary,h('p.hint',{text:'两个按钮切换的是不同示范情境，不改原故事的事实。只改变图示，不生成作答或掌握分。'})]);
  }
  // Begin fixed sensor-control teaching visual.
  function sensorDividerControl(v){
    if(v.supply_volts!==6 || v.fixed_ohms!==2000 || v.threshold_volts!==3.5 || v.source!=='fixed-authored-teaching-model' || !Array.isArray(v.states) || v.states.length!==2 || !Array.isArray(v.inputs) || v.inputs.length!==2)return null;
    if(!v.states.concat(v.inputs).every(function(x){return x && typeof x==='object';}))return null;
    if(v.states[0].key!=='weak' || v.states[0].sensor_ohms!==4000 || v.states[1].key!=='strong' || v.states[1].sensor_ohms!==2000 || v.inputs[0].key!=='high-impedance' || v.inputs[0].input_ohms!==null || v.inputs[1].key!=='loaded' || v.inputs[1].input_ohms!==2000)return null;
    if(!v.states.concat(v.inputs).every(function(x){return typeof x.label==='string' && x.label.trim();}))return null;
    var selectedLight=0,selectedInput=0,selectedView='circuit',lightButtons=[],inputButtons=[],viewButtons=[];
    var plot=h('div.sensor-control-scroll',{role:'region',tabindex:0,'aria-label':'光敏分压与自动控制模型；窄屏可左右查看',style:{overflowX:'auto',maxWidth:'100%'}}),summary=h('p',{'aria-live':'polite','aria-atomic':'true'});
    function txt(svg,x,y,value,size,anchor,colour){svg.appendChild(node('text',{x:x,y:y,'text-anchor':anchor||'start','font-size':size||17,'font-family':'sans-serif',fill:colour||'var(--text)'},value));}
    function wire(svg,x1,y1,x2,y2,from,to,dashed){svg.appendChild(node('line',{x1:x1,y1:y1,x2:x2,y2:y2,stroke:'var(--text-2)','stroke-width':2,'stroke-dasharray':dashed?'6 4':'none','data-sensor-wire':from+'>'+to}));}
    function box(svg,x,y,w,ht,colour){svg.appendChild(node('rect',{x:x,y:y,width:w,height:ht,rx:9,fill:'var(--surface)',stroke:colour||'var(--text-2)','stroke-width':2}));}
    function resistor(svg,x,y,label,value,role){svg.appendChild(node('rect',{x:x-13,y:y,width:26,height:64,fill:'var(--surface)',stroke:'var(--text)','stroke-width':2,'data-sensor-resistor':role}));txt(svg,x+28,y+26,label,17);txt(svg,x+28,y+49,value,17);}
    function arrow(svg,x1,y1,x2,y2,kind){svg.appendChild(node('line',{x1:x1,y1:y1,x2:x2,y2:y2,stroke:'var(--accent)','stroke-width':2.5,'data-sensor-arrow':kind}));var horizontal=Math.abs(x2-x1)>=Math.abs(y2-y1),dx=horizontal?(x2>x1?1:-1):0,dy=horizontal?0:(y2>y1?1:-1);svg.appendChild(node('path',{d:'M'+(x2-dx*9-dy*5)+' '+(y2-dy*9+dx*5)+' L'+x2+' '+y2+' L'+(x2-dx*9+dy*5)+' '+(y2-dy*9-dx*5),fill:'none',stroke:'var(--accent)','stroke-width':2.5}));}
    function base(width,height,m){var s=node('svg',{viewBox:'0 0 '+width+' '+height,width:width,height:height,role:'img','aria-label':m.description,'data-sensor-view':selectedView,'data-sensor-light':m.light.key,'data-sensor-input':m.input.key,'data-sensor-output-volts':String(m.output),'data-sensor-indicator':m.on?'on':'off',style:'display:block;width:100%;max-width:'+width+'px;min-width:800px;height:auto;background:var(--surface)'});s.appendChild(node('title',{},m.description));s.appendChild(node('desc',{},'固定教学模型，非器件接线手册。输入负载与光敏电阻接同两个节点；模块驱动和指示灯从电源支路取能。'));return s;}
    function model(){var light=v.states[selectedLight],input=v.inputs[selectedInput],rs=light.sensor_ohms,rin=input.input_ohms,lower=rin===null?rs:rs*rin/(rs+rin),output=v.supply_volts*lower/(v.fixed_ohms+lower),on=output>=v.threshold_volts;return{light:light,input:input,rs:rs,rin:rin,lower:lower,output:output,on:on,description:light.label+'；'+input.label+'；输出'+output.toFixed(1)+' V；'+(on?'达到':'未达到')+'3.5 V阈值；指示灯'+(on?'亮':'灭')+'。'};}
    function circuit(m){
      var svg=base(900,560,m);txt(svg,24,34,'电路与取样：'+m.light.label+' · '+m.input.label,21);
      wire(svg,100,86,815,86,'supply','top-rail');wire(svg,100,420,815,420,'ground','bottom-rail');txt(svg,108,68,'+6.0 V',18);txt(svg,108,448,'公共0 V（电路参考端）',17);
      wire(svg,100,86,100,228,'top-rail','source-plus');wire(svg,100,282,100,420,'source-minus','bottom-rail');svg.appendChild(node('circle',{cx:100,cy:255,r:27,fill:'var(--surface)',stroke:'var(--text)','stroke-width':2}));txt(svg,100,261,'6 V',18,'middle');txt(svg,78,218,'＋',18,'middle');txt(svg,78,306,'－',18,'middle');
      [[270,86],[702,86],[270,420],[702,420]].forEach(function(p){svg.appendChild(node('circle',{cx:p[0],cy:p[1],r:3.5,fill:'var(--text-2)'}));});wire(svg,270,86,270,128,'top-rail','r0-top');resistor(svg,270,128,'固定 R₀','2.0 kΩ','fixed');wire(svg,270,192,270,250,'r0-bottom','output');
      wire(svg,270,250,270,306,'output','rs-top');resistor(svg,270,306,'光敏 Rₛ',(m.rs/1000).toFixed(1)+' kΩ','sensor');wire(svg,270,370,270,420,'rs-bottom','ground');
      svg.appendChild(node('circle',{cx:270,cy:250,r:5,fill:'var(--accent)','data-sensor-node':'output'}));txt(svg,292,235,'Uₒ = '+m.output.toFixed(1)+' V',20);wire(svg,270,250,590,250,'output','module-input');txt(svg,560,233,'信号输入',15,'end');
      if(m.rin!==null){wire(svg,460,250,460,306,'output','rin-top');svg.appendChild(node('circle',{cx:460,cy:250,r:4,fill:'var(--accent)'}));resistor(svg,460,306,'输入 Rᵢₙ','2.0 kΩ','input');wire(svg,460,370,460,420,'rin-bottom','ground');svg.appendChild(node('circle',{cx:460,cy:420,r:4,fill:'var(--text-2)'}));}
      else {txt(svg,438,340,'忽略输入电流',16,'middle');txt(svg,438,366,'此处无负载支路',15,'middle','var(--text-2)');}
      box(svg,590,168,225,190,'var(--accent)');txt(svg,702,200,'阈值判断＋驱动模块',18,'middle');txt(svg,702,231,'Uₒ ≥ 3.5 V 时亮',18,'middle');txt(svg,702,268,'指示灯包含在模块内',15,'middle','var(--text-2)');
      svg.appendChild(node('circle',{cx:644,cy:313,r:17,fill:m.on?'var(--accent)':'var(--surface)',stroke:'var(--text)','stroke-width':2,'data-sensor-lamp':m.on?'on':'off'}));if(m.on){[[-25,0],[25,0],[0,-25],[0,25]].forEach(function(d){wire(svg,644+d[0]*.8,313+d[1]*.8,644+d[0],313+d[1],'lamp','ray');});}txt(svg,681,320,m.on?'灯亮':'灯灭',22);
      wire(svg,702,86,702,168,'top-rail','module-power');wire(svg,702,358,702,420,'module-ground','ground');txt(svg,717,128,'供能支路',16);txt(svg,717,393,'回到0 V',15);
      txt(svg,450,480,m.rin===null?'下支路为Rₛ：Uₒ = 6Rₛ / (2 + Rₛ)':'下支路为Rₛ∥Rᵢₙ：先并联，再与R₀分压',18,'middle');txt(svg,450,510,m.output.toFixed(1)+' V '+(m.on?'≥':'<')+' 3.5 V → 灯'+(m.on?'亮':'灭'),20,'middle');
      txt(svg,450,540,m.rin===null?'本式电阻以kΩ代入；灯从模块供能支路取电':'Rᵢₙ是右侧模块输入的等效负载，跨Uₒ与公共0 V',15,'middle','var(--text-2)');return svg;
    }
    function flow(m){
      var svg=base(900,410,m);txt(svg,24,34,'控制流程：每一步都说清输入和结果',21);var rows=[{x:24,w:130,title:'光照条件',line:m.light.label},{x:184,w:148,title:'传感元件',line:'Rₛ = '+(m.rs/1000).toFixed(1)+' kΩ'},{x:362,w:148,title:'分压读出',line:'Uₒ = '+m.output.toFixed(1)+' V'},{x:540,w:148,title:'阈值判断',line:m.on?'达到3.5 V':'低于3.5 V'},{x:718,w:156,title:'驱动执行',line:'指示灯'+(m.on?'亮':'灭')}];
      rows.forEach(function(r,i){box(svg,r.x,90,r.w,100,i===4?'var(--accent)':null);txt(svg,r.x+r.w/2,124,r.title,18,'middle');txt(svg,r.x+r.w/2,162,r.line,18,'middle');if(i<rows.length-1)arrow(svg,r.x+r.w+4,141,rows[i+1].x-5,141,'information');});
      txt(svg,436,220,m.rin===null?'输入负载忽略':'读出时包含2 kΩ并联负载',16,'middle');box(svg,593,270,222,65);txt(svg,704,297,'6 V电源支路',18,'middle');txt(svg,704,320,'为模块和灯供能',16,'middle');arrow(svg,796,270,796,198,'power');
      txt(svg,28,286,'读取信号 → 判断是否触发',18);txt(svg,28,317,'执行能量另由电源支路提供',18);txt(svg,450,378,'最后还要改变真实输入、测电压并观察动作；看图不算已做完实验',17,'middle','var(--text-2)');return svg;
    }
    function draw(){var m=model();UI.clear(plot);plot.appendChild(selectedView==='circuit'?circuit(m):flow(m));summary.textContent=m.description+(m.rin===null?' 理想高阻模型：触发电阻Rₛ≥2.8 kΩ；照度阈值尚需标定。':' 2 kΩ负载模型：输出上限趋近3.0 V，不能达到3.5 V。');lightButtons.forEach(function(b,i){b.setAttribute('aria-pressed',String(i===selectedLight));});inputButtons.forEach(function(b,i){b.setAttribute('aria-pressed',String(i===selectedInput));});viewButtons.forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-sensor-view-button')===selectedView));});}
    var views=h('div.teaching-actions',{role:'group','aria-label':'选择电路或控制流程'},[['circuit','电路与取样'],['flow','控制流程']].map(function(row){var b=h('button.btn',{type:'button',text:row[1],'data-sensor-view-button':row[0],onclick:function(){selectedView=row[0];draw();}});viewButtons.push(b);return b;}));
    var lights=h('div.teaching-actions',{role:'group','aria-label':'选择给定的光照与阻值'},v.states.map(function(s,i){var b=h('button.btn',{type:'button',text:s.label+' · '+(s.sensor_ohms/1000)+' kΩ',onclick:function(){selectedLight=i;draw();}});lightButtons.push(b);return b;}));
    var inputs=h('div.teaching-actions',{role:'group','aria-label':'比较读取输入负载'},v.inputs.map(function(m,i){var b=h('button.btn',{type:'button',text:m.label,onclick:function(){selectedInput=i;draw();}});inputButtons.push(b);return b;}));draw();
    return h('div.sensor-divider-control',[h('p',{text:'按钮只切换给定教学模型，不记录作答、掌握或实物实验完成。'}),views,lights,inputs,plot,summary,h('p.hint',{text:'本图画出节点、输入等效负载与模块供能关系，省略模块内部驱动结构。实际连接须按器材规格与教师指导；本模型没有滞回或真实噪声。'})]);
  }
  // End fixed sensor-control teaching visual.
  // Fixed fictional biology data: treatment units and within-unit observations.
  function biologyExperimentalUnits(v){
    var leafSets=[[8,10,12],[9,11,13],[10,12,14],[9,10,11],[11,12,13]],counts=[[8,9,7],[5,7,6]];
    if(v.source!=='fixed-fictional-teaching-data'||v.germination_rule!=='第5天胚根至少2 mm'||!Array.isArray(v.plants)||v.plants.length!==5||!Array.isArray(v.dish_groups)||v.dish_groups.length!==2)return null;
    if(!v.plants.every(function(p,i){return p&&p.id==='P'+(i+1)&&JSON.stringify(p.leaf_areas_cm2)===JSON.stringify(leafSets[i]);})||!v.dish_groups.every(function(g,i){return g&&g.key===(i===0?'control':'salt')&&g.label===(i===0?'0%对照':'0.5% NaCl')&&Array.isArray(g.dishes)&&g.dishes.length===3&&g.dishes.every(function(d,j){return d&&d.id===(i===0?'C':'T')+(j+1)&&d.total===10&&d.germinated===counts[i][j];});}))return null;
    var current='plants',buttons=[],plot=h('div.conic-scroll',{role:'region',tabindex:'0','aria-label':'实验单位层级图，窄屏可左右查看'}),summary=h('p',{'aria-live':'polite','aria-atomic':'true'});
    function txt(svg,x,y,value,size,anchor,color){svg.appendChild(node('text',{x:x,y:y,'font-size':size||18,'text-anchor':anchor||'start',fill:color||'var(--text)'},value));}
    function box(svg,x,y,w,ht,attrs){svg.appendChild(node('rect',Object.assign({x:x,y:y,width:w,height:ht,rx:12,fill:'var(--surface)',stroke:'var(--accent)','stroke-width':2},attrs||{})));}
    function base(height,title,description){var svg=node('svg',{viewBox:'0 0 900 '+height,width:900,height:height,role:'img','aria-label':title+'。'+description,'data-biology-unit-view':current,style:'display:block;width:100%;max-width:900px;min-width:820px;height:auto;background:var(--surface)'});svg.appendChild(node('title',{},title));svg.appendChild(node('desc',{},description));txt(svg,24,34,title,22);txt(svg,24,64,'虚构教学数据 · 分组整理图，不代表实际随机摆放位置',17,'start','var(--text-2)');return svg;}
    function plants(){var svg=base(570,'一组5株植物：处理单位与叶片子样本分开数','每株独立接受处理，各测3片叶；每株均值10、11、12、10、12平方厘米，株间等权均值11平方厘米。');
      txt(svg,24,99,'题设：每株单独盆栽、不串流；按同一规则取叶、同一时间测量',17);
      v.plants.forEach(function(p,i){var x=25+i*174,g=node('g',{'data-treatment-unit':'plant','data-unit-id':p.id});box(g,x,125,154,235);txt(g,x+77,156,p.id+' · 1株',20,'middle');p.leaf_areas_cm2.forEach(function(a,j){var y=194+j*45;g.appendChild(node('ellipse',{cx:x+28,cy:y-5,rx:15,ry:9,fill:'var(--accent-soft)',stroke:'var(--accent)','stroke-width':1.5,'data-leaf-subsample':j+1,'data-area-cm2':a}));txt(g,x+52,y,a+' cm²',18);});var mean=p.leaf_areas_cm2.reduce(function(a,b){return a+b;},0)/3;txt(g,x+77,337,'株均值 '+mean,19,'middle');g.setAttribute('data-plant-mean',mean);svg.appendChild(g);});
      txt(svg,450,398,'5株处理单位  ×  每株3片叶  =  15片叶的读数',22,'middle');txt(svg,450,435,'按株等权平均：(10 + 11 + 12 + 10 + 12) ÷ 5 = 11 cm²',20,'middle');
      txt(svg,450,477,'11 cm²描述所取叶片的平均面积，不是整株总叶面积',18,'middle');txt(svg,450,513,'15个读数没有变成15个处理重复；5株也不是通用充分样本量',17,'middle','var(--text-2)');txt(svg,450,547,'这里只展示一组，不能据此比较处理效果或判断统计显著',17,'middle','var(--text-2)');return svg;
    }
    function dishes(){var svg=base(650,'两种处理各3皿：保留逐皿数据再汇总','每皿10粒种子。对照三皿达标8、9、7粒，盐组三皿5、7、6粒；皿均值80%和60%，相差20个百分点。');
      txt(svg,24,99,'统一标准：第5天胚根至少2 mm；实心=达标，空心=尚未达标（不等于死亡）',17);
      v.dish_groups.forEach(function(g,gi){var y=128+gi*203;txt(svg,28,y+33,g.label,20);txt(svg,28,y+61,'3个处理皿',17);txt(svg,28,y+89,'每皿10粒',17);var mean=g.dishes.reduce(function(n,d){return n+d.germinated/d.total;},0)/3*100;
        g.dishes.forEach(function(d,j){var x=194+j*175,group=node('g',{'data-treatment-unit':'dish','data-unit-id':d.id,'data-total':d.total,'data-germinated':d.germinated});box(group,x,y,153,167);txt(group,x+76,y+29,d.id,20,'middle');for(var k=0;k<10;k++){var yes=k<d.germinated;group.appendChild(node('circle',{cx:x+22+(k%5)*27,cy:y+62+Math.floor(k/5)*31,r:9,fill:yes?'var(--accent)':'var(--surface)',stroke:'var(--accent)','stroke-width':2,'data-seed-status':yes?'criterion-met':'not-yet-met'}));}txt(group,x+76,y+131,d.germinated+'/10 = '+(d.germinated*10)+'%',19,'middle');txt(group,x+76,y+154,'1皿处理单位',15,'middle','var(--text-2)');svg.appendChild(group);});txt(svg,808,y+68,'皿均值',18,'middle');txt(svg,808,y+107,Math.round(mean)+'%',26,'middle');
      });txt(svg,450,555,'虚构数据差异：80% − 60% = 20个百分点',21,'middle');txt(svg,450,592,'每组3皿，不是30个独立处理单位；均值差不自动等于统计显著',17,'middle');txt(svg,450,627,'随机分配须在真实设计中实施；本图只整理给定结果，不执行随机化',17,'middle','var(--text-2)');return svg;
    }
    function draw(){UI.clear(plot);plot.appendChild(current==='plants'?plants():dishes());summary.textContent=current==='plants'?'植物层：5个处理单位、15片株内叶样本。株均值10、11、12、10、12 cm²，按株等权汇总11 cm²。':'培养皿层：每组3皿、每皿10粒。虚构皿均值80%与60%，相差20个百分点；未达标准不等于死亡。';buttons.forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-unit-view-button')===current));});}
    var controls=h('div.teaching-actions',{role:'group','aria-label':'选择实验单位案例'},[['plants','植物与叶片'],['dishes','培养皿与种子']].map(function(r){var b=h('button.btn',{type:'button',text:r[1],'data-unit-view-button':r[0],onclick:function(){current=r[0];draw();}});buttons.push(b);return b;}));draw();
    return h('div.biology-experimental-units',[h('p',{text:'虚构数据用于讲解层级。按钮只切换示意，不记录作答、掌握或真实实验完成。'}),controls,plot,summary,h('p.hint',{text:'边框表示接受处理的单位，框内叶片或种子是子样本；图按组整理，不代表实际随机布局。示例3皿/5株不构成通用样本量建议。'})]);
  }
  // End fictional experimental-units teaching visual.
  // Fixed teaching scenarios; no actual preparation or measurement is performed.
  function solutionPreparationLedger(v){
    var keys=['target','wrong-hydrate','overfill','withdraw'],values=[['1/100','1/10','1/10'],['4/625','1/10','8/125'],['1/100','51/500','5/51'],['1/102','1/10','5/51']],p=v.procedure;
    if(v.source!=='fixed-teaching-model-not-measurement'||!p||p.solute!=='NaCl'||p.mass_g!=='2.925'||p.moles_mol!=='0.05000'||p.volume_ml!=='250.0'||p.concentration_mol_l!=='0.2000'||!Array.isArray(p.steps)||p.steps.length!==7||!p.steps.every(function(s){return s&&['label','action','reason','focus'].every(function(k){return typeof s[k]==='string'&&s[k].trim();});})||!Array.isArray(v.states)||v.states.length!==4)return null;
    if(!v.states.every(function(s,i){return s&&s.key===keys[i]&&s.moles===values[i][0]&&s.litres===values[i][1]&&s.concentration===values[i][2]&&['label','n_display','v_display','c_display','statement'].every(function(k){return typeof s[k]==='string'&&s[k].trim();});}))return null;
    function number(s){var a=s.split('/');return Number(a[0])/Number(a[1]);}
    var current='procedure',selected=0,viewButtons=[],stateButtons=[],plot=h('div.conic-scroll',{role:'region',tabindex:'0','aria-label':'配液步骤与物质的量/体积示意，窄屏可左右查看'}),summary=h('p',{'aria-live':'polite','aria-atomic':'true'}),statesControl;
    function txt(svg,x,y,text,size,anchor,color){svg.appendChild(node('text',{x:x,y:y,'font-size':size||18,'text-anchor':anchor||'start',fill:color||'var(--text)'},text));}
    function box(svg,x,y,w,ht,color,attrs){svg.appendChild(node('rect',Object.assign({x:x,y:y,width:w,height:ht,rx:10,fill:'var(--surface)',stroke:color||'var(--accent)','stroke-width':2},attrs||{})));}
    function base(height,title,description){var svg=node('svg',{viewBox:'0 0 940 '+height,width:940,height:height,role:'img','aria-label':title+'。'+description,'data-solution-view':current,style:'display:block;width:100%;max-width:940px;min-width:860px;height:auto;background:var(--surface)'});svg.appendChild(node('title',{},title));svg.appendChild(node('desc',{},description));txt(svg,24,35,title,22);txt(svg,24,65,'给定教学模型 · 看图不等于完成真实实验或核验实际浓度',17,'start','var(--text-2)');return svg;}
    function procedure(){var svg=base(766,'NaCl原例：按完整过程守住n、最终V与均匀性','按题给58.50 g/mol计算2.925 g，目标n为0.05000 mol，最终溶液250.0 mL。');txt(svg,24,100,'目标：0.2000 mol/L × 0.2500 L = 0.05000 mol；理论称取2.925 g',19);
      p.steps.forEach(function(s,i){var y=126+i*77,g=node('g',{'data-preparation-step':i+1,'data-preparation-focus':s.focus});box(g,24,y,892,63);g.appendChild(node('circle',{cx:50,cy:y+31,r:16,fill:'var(--accent-soft)',stroke:'var(--accent)'}));txt(g,50,y+37,String(i+1),18,'middle');txt(g,78,y+26,s.label,19);txt(g,78,y+50,s.focus,14,'start','var(--text-2)');txt(g,245,y+25,s.action,17);txt(g,245,y+50,s.reason,16,'start','var(--text-2)');svg.appendChild(g);if(i<6){svg.appendChild(node('path',{d:'M50 '+(y+65)+' L50 '+(y+73)+' M46 '+(y+69)+' L50 '+(y+73)+' L54 '+(y+69),fill:'none',stroke:'var(--accent)','stroke-width':2}));}});
      txt(svg,470,708,'容量瓶的单刻度用于标定体积；250.0 mL是最终溶液量',18,'middle');txt(svg,470,742,'真实实验需教师指导，并核验器具、试剂与操作条件',17,'middle','var(--text-2)');return svg;
    }
    function ledger(){var s=v.states[selected],n=number(s.moles),litres=number(s.litres),c=n/litres,svg=base(620,'五水晶体新例：'+s.label,s.statement+' '+s.n_display+'除以'+s.v_display+'对应'+s.c_display+'。');svg.setAttribute('data-solution-state',s.key);svg.setAttribute('data-solution-moles',n);svg.setAttribute('data-solution-litres',litres);svg.setAttribute('data-solution-concentration',c);txt(svg,24,102,'目标按CuSO₄化学式单位计；实际称CuSO₄·5H₂O，M=250.0 g/mol',18);txt(svg,24,135,s.statement,18);
      [{x:26,label:'实际目标溶质n',value:s.n_display,detail:'单位：mol',kind:'moles'},{x:356,label:'实际最终溶液V',value:litres.toFixed(4)+' L',detail:'即 '+s.v_display,kind:'volume'},{x:686,label:'均匀溶液浓度c',value:s.c_display,detail:'c = n ÷ V（V用L）',kind:'concentration'}].forEach(function(r){var g=node('g',{'data-solution-quantity':r.kind});box(g,r.x,176,228,142);txt(g,r.x+114,206,r.label,19,'middle');txt(g,r.x+114,252,r.value,21,'middle');txt(g,r.x+114,291,r.detail,16,'middle','var(--text-2)');svg.appendChild(g);});txt(svg,305,257,'÷',34,'middle');txt(svg,635,257,'=',34,'middle');
      var rows=s.key==='target'?['n=0.1000 × 0.1000 = 0.01000 mol','称晶体：m=0.01000 × 250.0 = 2.500 g','结晶水属于所称质量；仍定容到最终100.0 mL']:
        s.key==='wrong-hydrate'?['错把无水CuSO₄的1.600 g用于称五水晶体','实际n=1.600 ÷ 250.0 = 0.006400 mol','V相同而n不足：c=0.06400 mol/L']:
        s.key==='overfill'?['n正确，题给实际V=0.1020 L','c=0.01000 ÷ 0.1020 = 5/51 mol/L','102.0 mL来自题给可靠测量，不能从单刻度瓶读出']:
        ['剩余n=0.01000 × 100.0/102.0 = 1/102 mol','剩余V=0.1000 L；c仍为5/51 mol/L','取走均匀溶液同时带走溶质，不是只取走水'];
      rows.forEach(function(t,i){txt(svg,470,375+i*41,t,19,'middle');});box(svg,26,510,888,77,'var(--text-2)');txt(svg,470,541,'比较原因：A少了目标n；B先加大V，再取走同浓度溶液',18,'middle');txt(svg,470,570,'模型解释配制与误差；实际超刻度按实验要求重新配制',17,'middle','var(--text-2)');return svg;
    }
    function draw(){UI.clear(plot);plot.appendChild(current==='procedure'?procedure():ledger());statesControl.hidden=current!=='ledger';summary.textContent=current==='procedure'?'原NaCl例：计算2.925 g，完全溶解、定量转移、定容与混匀。未洗烧杯使n损失；少量纯水不具有相同作用。':v.states[selected].statement+' '+v.states[selected].n_display+' / '+number(v.states[selected].litres).toFixed(4)+' L → '+v.states[selected].c_display+'。';viewButtons.forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-solution-view-button')===current));});stateButtons.forEach(function(b,i){b.setAttribute('aria-pressed',String(i===selected));});}
    var views=h('div.teaching-actions',{role:'group','aria-label':'选择配液步骤或浓度比较'},[['procedure','完整配液步骤'],['ledger','比较实际n与V']].map(function(r){var b=h('button.btn',{type:'button',text:r[1],'data-solution-view-button':r[0],onclick:function(){current=r[0];draw();}});viewButtons.push(b);return b;}));
    statesControl=h('div.teaching-actions',{role:'group','aria-label':'选择题给配液情境'},v.states.map(function(s,i){var b=h('button.btn',{type:'button',text:s.label,onclick:function(){selected=i;draw();}});stateButtons.push(b);return b;}));draw();return h('div.solution-preparation-ledger',[h('p',{text:'按钮只切换给定分析情境，不执行实验、不记录作答或掌握。'}),views,statesControl,plot,summary,h('p.hint',{text:'步骤图使用原NaCl题；浓度图使用独立的五水晶体新例。A与B是两种独立错误，B取液前已经充分混匀，各体积在同一参考温度下比较。'})]);
  }
  // End fixed solution-preparation teaching visual.
  // Finite nonzero geometric models; columns are formal exponent positions.
  function finiteGeometricCancellation(v){
    if(v.source!=='fixed-finite-nonzero-geometric-model'||v.first_term!==3||v.definition!=='nonzero-terms-and-nonzero-real-ratio'||v.difference_order!=='qS-minus-S'||JSON.stringify(v.ratios)!=='[2,1,-1]'||JSON.stringify(v.lengths)!=='[1,4,5]')return null;
    var ratio=2,length=4,qButtons=[],nButtons=[],plot=h('div.conic-scroll',{role:'region',tabindex:'0','aria-label':'有限等比和逐列对齐图，窄屏可左右查看'}),summary=h('p',{'aria-live':'polite','aria-atomic':'true'});
    function txt(svg,x,y,text,size,anchor,color){svg.appendChild(node('text',{x:x,y:y,'font-size':size||18,'text-anchor':anchor||'start',fill:color||'var(--text)'},text));}
    function signed(x){return x<0?'−'+Math.abs(x):String(x);}
    function draw(){var n=length,q=ratio,terms=Array.from({length:n},function(_,k){return 3*Math.pow(q,k);}),sum=terms.reduce(function(a,b){return a+b;},0),original=terms.concat([null]),shifted=[null].concat(terms.map(function(x){return q*x;})),differences=original.map(function(x,k){return (shifted[k]===null?0:shifted[k])-(x===null?0:x);}),factor=q-1,diff=3*(Math.pow(q,n)-1),svg=node('svg',{viewBox:'0 0 940 720',width:940,height:720,role:'img','aria-label':'首项3，公比'+q+'，前'+n+'项。按幂次位置对齐，qS减S；首尾差'+diff+'，有限和'+sum+'。','data-geometric-q':q,'data-geometric-n':n,'data-geometric-sum':sum,'data-geometric-factor':factor,'data-geometric-difference':diff,style:'display:block;width:100%;max-width:940px;min-width:860px;height:auto;background:var(--surface)'});
      svg.appendChild(node('title',{},'有限等比和：按幂次位置逐列配对'));svg.appendChild(node('desc',{},'空列表示这一行没有该位置的项。只配对同一幂次列，中间'+(n-1)+'列相消，首尾分开保留。'+(q===1?'公比1的差式只是0等于0，直接累加n个3求和。':'公比不为1，先保留首尾差再除以q减1。')));
      txt(svg,24,35,'首项a₁=3 · q='+signed(q)+' · n='+n+'（有限项）',23);txt(svg,24,67,'列号是q的幂次位置；数值碰巧相同的不同列不能随意配对',17,'start','var(--text-2)');
      var start=248,w=660/(n+1);txt(svg,24,113,'按同一列做第二行−第一行',16);for(var k=0;k<=n;k++){var x=start+k*w;txt(svg,x+w/2,112,'q^'+k,18,'middle');txt(svg,x+w/2,140,k===0?'首项边界':k===n?'末端边界':'同列配对',14,'middle',k===0||k===n?'var(--accent)':'var(--text-2)');}
      [{label:'第一行：Sₙ',y:174,values:original,role:'original'},{label:'第二行：qSₙ',y:280,values:shifted,role:'shifted'},{label:'逐列差：qSₙ−Sₙ',y:386,values:differences,role:'difference'}].forEach(function(row){txt(svg,24,row.y+43,row.label,19);row.values.forEach(function(value,k){var x=start+k*w,g=node('g',{'data-geometric-row':row.role,'data-geometric-exponent':k,'data-term-present':String(value!==null)});if(value!==null)g.setAttribute('data-geometric-value',value);g.appendChild(node('rect',{x:x+4,y:row.y,width:w-8,height:76,rx:9,fill:k===0||k===n?'var(--accent-soft)':'var(--surface)',stroke:k===0||k===n?'var(--accent)':'var(--text-2)','stroke-width':k===0||k===n?2:1.5}));txt(g,x+w/2,row.y+38,value===null?'无项':signed(value),23,'middle',value===null?'var(--text-2)':'var(--text)');txt(g,x+w/2,row.y+64,value===null?'空列 ≠ 新增零项':row.role==='difference'?(k===0||k===n?'保留边界':'同列相减=0'):'幂次列 '+k,Math.min(14,w/9),'middle','var(--text-2)');svg.appendChild(g);});});
      for(var j=1;j<n;j++){var cx=start+(j+.5)*w;svg.appendChild(node('path',{d:'M'+cx+' 253 L'+cx+' 273 M'+(cx-4)+' 269 L'+cx+' 273 L'+(cx+4)+' 269',fill:'none',stroke:'var(--accent)','stroke-width':2,'data-cancel-by-exponent':j}));}
      txt(svg,470,503,'首尾差：−3 + ('+signed(3*Math.pow(q,n))+') = '+signed(diff),21,'middle');txt(svg,470,540,'(q−1)Sₙ = '+signed(factor)+' × Sₙ = '+signed(diff),21,'middle');
      if(q===1){txt(svg,470,583,'q=1：0=0不能据此求和；直接Sₙ=3×'+n+'='+sum,21,'middle');txt(svg,470,617,'这里不除以0，也不说有限和不存在',18,'middle','var(--text-2)');}
      else {txt(svg,470,583,'q≠1：Sₙ = '+signed(diff)+' ÷ ('+signed(factor)+') = '+signed(sum),21,'middle');txt(svg,470,617,'一般式：Sₙ=3(q^n−1)/(q−1)；本图仅展示给定的三种q',18,'middle','var(--text-2)');}
      txt(svg,470,662,n===1?'n=1没有中间配对列，仍保留首尾差':'共有'+(n-1)+'个中间配对列；消去由幂次位置决定',18,'middle');txt(svg,470,698,'本课q≠0；有限和不要求|q|<1，项非零也不保证和非零',17,'middle','var(--text-2)');
      UI.clear(plot);plot.appendChild(svg);summary.textContent='q='+q+'，n='+n+'：原项为'+terms.map(signed).join('、')+'；有限和'+sum+'。'+(q===1?'qS−S只给0=0，改由n个3直接累计。':'同幂次配对后(q−1)S='+diff+'，再除以'+factor+'。')+(n===1?'没有中间项可消去。':'首尾单独保留。');qButtons.forEach(function(b){b.setAttribute('aria-pressed',String(Number(b.getAttribute('data-geometric-ratio-button'))===ratio));});nButtons.forEach(function(b){b.setAttribute('aria-pressed',String(Number(b.getAttribute('data-geometric-length-button'))===length));});
    }
    var qs=h('div.teaching-actions',{role:'group','aria-label':'选择给定的非零公比'},v.ratios.map(function(q){var b=h('button.btn',{type:'button',text:'q = '+q,'data-geometric-ratio-button':q,onclick:function(){ratio=q;draw();}});qButtons.push(b);return b;}));
    var ns=h('div.teaching-actions',{role:'group','aria-label':'选择正整数项数'},v.lengths.map(function(n){var b=h('button.btn',{type:'button',text:'n = '+n,'data-geometric-length-button':n,onclick:function(){length=n;draw();}});nButtons.push(b);return b;}));draw();return h('div.finite-geometric-cancellation',[h('p',{text:'先看列指数，再看同列两项。按钮只切换给定示意，不记录作答或掌握。'}),qs,ns,plot,summary,h('p.hint',{text:'qSₙ表示同一前n项和乘q，不是S_(qn)。图按形式幂次对齐，q=1或−1出现重复数值时也不跨列乱消；空列与相减后得到的零各有含义。'})]);
  }
  // End finite geometric cancellation visual.
  // Two finite weighted-geometric models; terms are not ordinary geometric sequences.
  function weightedGeometricCancellation(v){
    if(v.source!=='fixed-linear-coefficient-finite-models'||v.difference_order!=='qS-minus-S'||JSON.stringify(v.lengths)!=='[1,4,5]'||!Array.isArray(v.models)||v.models.length!==2)return null;
    var expected=[['linear-double','S',1,0,2],['odd-alternating','T',2,-1,-1]];
    if(!v.models.every(function(m,i){return m&&m.key===expected[i][0]&&m.symbol===expected[i][1]&&m.coefficient_slope===expected[i][2]&&m.coefficient_intercept===expected[i][3]&&m.ratio===expected[i][4]&&typeof m.label==='string'&&m.label.trim();}))return null;
    var selected=0,length=4,modelButtons=[],nButtons=[],plot=h('div.conic-scroll',{role:'region',tabindex:'0','aria-label':'复杂错位相减的系数与实际值，窄屏可左右查看'}),summary=h('p',{'aria-live':'polite','aria-atomic':'true'});
    function signed(x){return x<0?'−'+Math.abs(x):String(x);}
    function txt(svg,x,y,text,size,anchor,color){svg.appendChild(node('text',{x:x,y:y,'font-size':size||18,'text-anchor':anchor||'start',fill:color||'var(--text)'},text));}
    function draw(){var m=v.models[selected],n=length,q=m.ratio,a=m.coefficient_slope,b=m.coefficient_intercept,symbol=m.symbol+'ₙ',coeff=Array.from({length:n},function(_,i){return a*(i+1)+b;}),terms=coeff.map(function(c,i){return c*Math.pow(q,i);}),sum=terms.reduce(function(x,y){return x+y;},0),original=terms.concat([null]),shifted=[null].concat(terms.map(function(x){return q*x;})),difference=original.map(function(x,k){return (shifted[k]===null?0:shifted[k])-(x===null?0:x);}),origCoeff=coeff.concat([null]),shiftCoeff=[null].concat(coeff),diffCoeff=origCoeff.map(function(x,k){return (shiftCoeff[k]===null?0:shiftCoeff[k])-(x===null?0:x);}),diff=difference.reduce(function(x,y){return x+y;},0),factor=q-1;
      var svg=node('svg',{viewBox:'0 0 940 760',width:940,height:760,role:'img','aria-label':m.label+'，n='+n+'；逐列系数差，中间为'+(-a)+'；首尾保留；有限和'+sum+'。','data-weighted-model':m.key,'data-weighted-n':n,'data-weighted-q':q,'data-weighted-sum':sum,'data-weighted-factor':factor,'data-weighted-difference':diff,style:'display:block;width:100%;max-width:940px;min-width:860px;height:auto;background:var(--surface)'});svg.appendChild(node('title',{},'复杂错位相减：系数差先算，幂次位置保留'));svg.appendChild(node('desc',{},'第一行为原和，第二行为乘等比因子q后的和，第三行做第二行减第一行。中间'+(n-1)+'列的系数差是'+(-a)+'，不是零；末端项符号包含q的幂次。'));
      txt(svg,24,35,m.label+' · n='+n,22);txt(svg,24,67,'等比因子的公比q='+signed(q)+'；整列还含随下标变化的线性系数',17,'start','var(--text-2)');
      var start=248,w=660/(n+1);txt(svg,24,113,'按幂次列：第二行−第一行',16);for(var k=0;k<=n;k++){var x=start+k*w;txt(svg,x+w/2,112,'q^'+k,18,'middle');txt(svg,x+w/2,140,k===0?'首项保留':k===n?'末端保留':'先算系数差',14,'middle',k===0||k===n?'var(--accent)':'var(--text-2)');}
      [{label:'第一行：'+symbol,y:174,values:original,coefficients:origCoeff,role:'original'},{label:'第二行：q'+symbol,y:286,values:shifted,coefficients:shiftCoeff,role:'shifted'},{label:'逐列差：q'+symbol+'−'+symbol,y:398,values:difference,coefficients:diffCoeff,role:'difference'}].forEach(function(row){txt(svg,24,row.y+42,row.label,18);row.values.forEach(function(value,k){var x=start+k*w,g=node('g',{'data-weighted-row':row.role,'data-weighted-exponent':k,'data-term-present':String(value!==null)});if(value!==null){g.setAttribute('data-weighted-value',value);g.setAttribute('data-weighted-coefficient',row.coefficients[k]);}g.appendChild(node('rect',{x:x+4,y:row.y,width:w-8,height:80,rx:9,fill:k===0||k===n?'var(--accent-soft)':'var(--surface)',stroke:k===0||k===n?'var(--accent)':'var(--text-2)','stroke-width':k===0||k===n?2:1.5}));txt(g,x+w/2,row.y+35,value===null?'无项':signed(value),23,'middle',value===null?'var(--text-2)':'var(--text)');txt(g,x+w/2,row.y+58,value===null?'空列 ≠ 新增零项':(row.role==='difference'?'差后系数 ':'系数 ')+signed(row.coefficients[k]),Math.min(14,w/9),'middle','var(--text-2)');if(value!==null)txt(g,x+w/2,row.y+75,'乘 q^'+k,12,'middle','var(--text-2)');svg.appendChild(g);});});
      for(var j=1;j<n;j++){var cx=start+(j+.5)*w;svg.appendChild(node('path',{d:'M'+cx+' 257 L'+cx+' 279 M'+(cx-4)+' 275 L'+cx+' 279 L'+(cx+4)+' 275',fill:'none',stroke:'var(--accent)','stroke-width':2,'data-subtract-by-exponent':j}));}
      txt(svg,470,516,'差行合计：'+difference.map(function(x,i){return (i?(x<0?' − ':' + '):(x<0?'−':''))+Math.abs(x);}).join('')+' = '+signed(diff),20,'middle');txt(svg,470,551,'(q−1)'+symbol+' = '+signed(factor)+' × '+symbol+' = '+signed(diff),21,'middle');
      if(m.key==='linear-double'){txt(svg,470,590,'Sₙ=n·2^n−(1+2+…+2^(n−1))',20,'middle');txt(svg,470,625,'Sₙ=(n−1)2^n+1；当前Sₙ='+sum,20,'middle');}
      else {txt(svg,470,590,'−2Tₙ=2n(−1)^n；Tₙ=n(−1)^(n−1)',20,'middle');txt(svg,470,625,'n为'+(n%2?'奇数：Tₙ=n':'偶数：Tₙ=−n')+'；当前Tₙ='+signed(sum),20,'middle');}
      txt(svg,470,669,n===1?'n=1无中间列，只保留两个边界差':'中间'+(n-1)+'列的系数差为'+signed(-a)+'；实际差值还要乘各列q的幂',18,'middle');txt(svg,470,708,'末端实际值 = 末端系数 × q^n；负因子时不能只抄正的系数',17,'middle','var(--text-2)');txt(svg,470,741,'固定有限模型，用于解释；按钮不记录作答或掌握',16,'middle','var(--text-2)');UI.clear(plot);plot.appendChild(svg);
      summary.textContent=m.label+'，n='+n+'；原项'+terms.map(signed).join('、')+'。逐列差'+difference.map(signed).join('、')+'；左边为'+factor+'倍原和，因此原和为'+sum+'。'+(n===1?'此时没有中间项。':'中间留下系数差，不能全部当成0。');modelButtons.forEach(function(btn,i){btn.setAttribute('aria-pressed',String(i===selected));});nButtons.forEach(function(btn){btn.setAttribute('aria-pressed',String(Number(btn.getAttribute('data-weighted-length-button'))===length));});
    }
    var models=h('div.teaching-actions',{role:'group','aria-label':'选择线性系数与等比因子模型'},v.models.map(function(m,i){var btn=h('button.btn',{type:'button',text:m.label,onclick:function(){selected=i;draw();}});modelButtons.push(btn);return btn;}));var ns=h('div.teaching-actions',{role:'group','aria-label':'选择有限正整数项数'},v.lengths.map(function(n){var btn=h('button.btn',{type:'button',text:'n = '+n,'data-weighted-length-button':n,onclick:function(){length=n;draw();}});nButtons.push(btn);return btn;}));draw();return h('div.weighted-geometric-cancellation',[h('p',{text:'大字是该列实际带号数；小字把线性系数与q的幂次分开。原题已讲内容按参考接触处理。'}),models,ns,plot,summary,h('p.hint',{text:'两图都做第二行减第一行。首尾没有配对项，中间的系数差是−1或−2；相同方法可以留下不同的有限等比段。'})]);
  }
  // End finite weighted-geometric cancellation visual.
  // Begin fixed spring data and coordinate visual.
  function springForceLength(v){
    if(v.source!=='fixed-authored-teaching-model' || !Array.isArray(v.cases) || v.cases.length!==2 || !v.followup)return null;
    var expected=[{key:'a',k:50,l0:10,f:[1,3],l:[12,16],unload:false},{key:'b',k:40,l0:9,f:[0,.8,1.6,2.4],l:[9,11,13,15],unload:true}];
    if(!v.cases.every(function(c,i){var e=expected[i];return c && c.key===e.key && c.stiffness_N_m===e.k && c.zero_length_cm===e.l0 && c.has_unloading===e.unload && JSON.stringify(c.forces_N)===JSON.stringify(e.f) && JSON.stringify(c.lengths_cm)===JSON.stringify(e.l) && typeof c.label==='string' && c.label.trim();}))return null;
    if(JSON.stringify(v.followup.forces_N)!=='[0,0.8]' || JSON.stringify(v.followup.lengths_cm)!=='[9.4,11.4]' || v.followup.previous_peak_N!==4 || v.followup.observed_repeat_range_cm!==.1)return null;
    var scenario=0,axis='length',caseButtons=[],axisButtons=[];
    var plot=h('div.spring-data-scroll',{role:'region',tabindex:0,'aria-label':'弹簧给定数据与坐标；窄屏可左右查看',style:{overflowX:'auto',maxWidth:'100%'}}),summary=h('p',{'aria-live':'polite','aria-atomic':'true'});
    function txt(svg,x,y,value,size,anchor,color){svg.appendChild(node('text',{x:x,y:y,'text-anchor':anchor||'start','font-size':size||17,'font-family':'sans-serif',fill:color||'var(--text)'},value));}
    function segment(svg,x1,y1,x2,y2,color,width,dash,attrs){var a={x1:x1,y1:y1,x2:x2,y2:y2,stroke:color||'var(--text-2)','stroke-width':width||1.5};if(dash)a['stroke-dasharray']=dash;Object.keys(attrs||{}).forEach(function(k){a[k]=attrs[k];});svg.appendChild(node('line',a));}
    function one(n){return Number(n).toFixed(1);}
    function clean(n){return Math.round(n*1e8)/1e8;}
    function draw(){
      var m=v.cases[scenario===0?0:1],after=scenario===2,length=axis==='length',xMax=length?18:8,yMin=length?-6:-.5,yMax=4;
      var left=85,top=145,width=585,height=420,X=function(cm){return left+cm/xMax*width;},Y=function(force){return top+height-(force-yMin)/(yMax-yMin)*height;},xval=function(L){return length?L:clean(L-m.zero_length_cm);};
      var records=m.forces_N.map(function(f,i){return{id:scenario===0?'A'+(i+1):'P'+i,kind:scenario===0?'given':'first-cycle',f:f,L:m.lengths_cm[i],x:clean(m.lengths_cm[i]-m.zero_length_cm)};});
      if(after)v.followup.forces_N.forEach(function(f,i){records.push({id:'R'+i,kind:'followup',f:f,L:v.followup.lengths_cm[i],x:clean(v.followup.lengths_cm[i]-m.zero_length_cm)});});
      var description=(scenario===0?m.label:after?'B · 后续记录与第一轮对照':m.label)+'；'+(length?'F-L总长图':'F-x伸长图')+'；'+(after?'第一轮参考k=':'k=')+m.stiffness_N_m+' N/m；第一基准L₀='+one(m.zero_length_cm)+' cm。';
      var svg=node('svg',{viewBox:'0 0 1040 760',width:1040,height:760,role:'img','aria-label':description,'data-spring-scenario':scenario,'data-spring-axis':axis,'data-spring-k':m.stiffness_N_m,'data-spring-zero-cm':m.zero_length_cm,'data-spring-intercept-n':length?-m.stiffness_N_m*m.zero_length_cm/100:0,style:'display:block;width:100%;max-width:1040px;min-width:960px;height:auto;background:var(--surface)'});
      svg.appendChild(node('title',{},description));svg.appendChild(node('desc',{},'圆点只表示题设或虚构第一轮记录，方点表示后续虚构记录。全部虚线为模型，包括代数外推；没有实测负力。后续记录的伸长仍使用第一轮零长，不重新归零。'));
      txt(svg,24,34,scenario===0?'A · 题设已给线性前提的两点':after?'B · 保留后续偏移，先核模型':'B · 第一轮虚构多点记录',23);
      txt(svg,24,65,(after?'第一轮模型：k = ':'k = ')+m.stiffness_N_m+' N/m；L₀ = '+one(m.zero_length_cm)+' cm；本图为教学数据，不是实验完成记录',18);
      txt(svg,24,95,(after?'第一轮参考线：':'')+(length?'横轴L以cm标记：F/N = '+(m.stiffness_N_m/100).toFixed(2)+' × (L/cm) − '+one(m.stiffness_N_m*m.zero_length_cm/100):'横轴x以cm标记：F/N = '+(m.stiffness_N_m/100).toFixed(2)+' × (x/cm)；x = L − '+one(m.zero_length_cm)+' cm'),18);
      txt(svg,24,120,length?'虚线延长到负截距只是代数表示；不能当作真实悬挂负力。':'横坐标平移后模型经过零伸长原点；k的单位仍为N/m。',16,'start','var(--text-2)');
      var yticks=length?[-6,-4,-2,0,2,4]:[0,1,2,3,4],xticks=length?[0,3,6,9,12,15,18]:[0,2,4,6,8];
      yticks.forEach(function(f){segment(svg,left,Y(f),left+width,Y(f),'var(--text-2)',.6,'2 6');txt(svg,left-12,Y(f)+5,String(f),15,'end');});
      xticks.forEach(function(x){segment(svg,X(x),top,X(x),top+height,'var(--text-2)',.6,'2 6');txt(svg,X(x),Y(0)+23,String(x),15,'middle');});
      segment(svg,left,Y(0),left+width+9,Y(0),'var(--text)',2);segment(svg,left,top+height,left,top-6,'var(--text)',2);txt(svg,39,139,'F/N',18);txt(svg,left+width+8,Y(0)+49,length?'L/cm':'x/cm',18,'end');
      var modelStart=length?-m.stiffness_N_m*m.zero_length_cm/100:0,modelEnd=m.stiffness_N_m*(length?xMax-m.zero_length_cm:xMax)/100;
      segment(svg,X(0),Y(modelStart),X(xMax),Y(modelEnd),'var(--accent)',2.5,'8 6',{'data-spring-model':'given-or-first-cycle','data-not-observed':'true'});
      if(length){svg.appendChild(node('rect',{x:96,y:Y(modelStart)+7,width:204,height:27,rx:4,fill:'var(--surface)'}));txt(svg,104,Y(modelStart)+26,'代数截距 '+one(modelStart)+' N',16,'start','var(--text-2)');}
      if(scenario===0){var zx=X(length?m.zero_length_cm:0),zy=Y(0);svg.appendChild(node('path',{d:'M'+zx+' '+(zy-7)+' L'+(zx+7)+' '+zy+' L'+zx+' '+(zy+7)+' L'+(zx-7)+' '+zy+' Z',fill:'var(--surface)',stroke:'var(--text)','stroke-width':2,'data-spring-derived-zero':'true'}));txt(svg,zx+12,zy+48,'推得零点',15);}
      records.forEach(function(r){var x=X(xval(r.L)),y=Y(r.f),attrs={'data-spring-record':r.kind,'data-spring-id':r.id,'data-force-n':r.f,'data-length-cm':r.L,'data-extension-cm':r.x};
        var shape;if(r.kind==='followup'){shape=node('rect',Object.assign({x:x-6,y:y-6,width:12,height:12,fill:'var(--surface)',stroke:'var(--text)','stroke-width':2.4},attrs));}
        else {shape=node('circle',Object.assign({cx:x,cy:y,r:5.5,fill:'var(--accent)',stroke:'var(--text)','stroke-width':1.5},attrs));}
        svg.appendChild(shape);if(r.kind==='first-cycle'){segment(svg,x-8,y-8,x+8,y+8,'var(--text)',1.3);segment(svg,x-8,y+8,x+8,y-8,'var(--text)',1.3);}
        txt(svg,x+(r.kind==='followup'?12:-12),y+(r.kind==='followup'?(r.f===0?46:24):-13),r.id,15,r.kind==='followup'?'start':'end');
      });
      txt(svg,738,157,'逐项保留的数据',19);txt(svg,738,183,'编号',15);txt(svg,822,183,'F/N',15,'end');txt(svg,907,183,'L/cm',15,'end');txt(svg,1009,183,'x/cm',15,'end');
      records.forEach(function(r,i){var y=214+i*31;if(r.kind==='followup')svg.appendChild(node('rect',{x:727,y:y-22,width:292,height:29,rx:4,fill:'var(--accent-soft)',stroke:'var(--text-2)','stroke-width':1}));txt(svg,738,y,r.id+(r.kind==='followup'?' 后续':''),15);txt(svg,822,y,one(r.f),15,'end');txt(svg,907,y,one(r.L),15,'end');txt(svg,1009,y,one(r.x),15,'end');});
      var noteY=238+records.length*31;txt(svg,738,noteY,scenario===0?'A1/A2：原例题设点':'P0–P3：第一轮虚构数据',15);if(scenario!==0){txt(svg,738,noteY+28,'圆与叉叠记：加载/卸载一致',15);txt(svg,738,noteY+56,after?'R0/R1：另列后续记录':'只说明该轮所给范围',15);}
      txt(svg,24,611,'○ 题设/第一轮点　 □ 后续点　 ◇ 推得零点　 虚线：模型或代数外推',17);
      txt(svg,24,641,after?'后续两点均比第一轮同载荷总长多0.4 cm；x仍使用9.0 cm原基准。':scenario===0?'两个条件点在已给线性前提下定直线，不能据此完成真实线性检验。':'第一轮只覆盖0–2.4 N；共线/恢复不等于已确定全部范围或弹性限度。',17);
      txt(svg,24,672,after?'不新增第二条拟合线，也不把前后点平均；原因需检查，不能唯一归因。':'坐标换成m时斜率数值为'+m.stiffness_N_m+' N/m；用cm时为'+(m.stiffness_N_m/100).toFixed(2)+' N/cm。',17);
      txt(svg,24,704,after?'4.0 N是题设记录中的既往峰值，不是本课建议的加载上限。':'真实测量须合理拟合并看偏离，不能把理想化教学数字填作实测结果。',16,'start','var(--text-2)');
      txt(svg,24,736,'按钮只切换给定坐标/记录，不保存作答、掌握或实际实验完成。',16,'start','var(--text-2)');
      UI.clear(plot);plot.appendChild(svg);summary.textContent=description+(after?' 后续点相对第一轮偏移0.4 cm；分别保留，不平均，也不认定唯一原因。':scenario===0?' 负纵截距属于代数外推，没有实测负力点。':' 第一轮加载/卸载数据一致，只支持所示范围。');
      caseButtons.forEach(function(b,i){b.setAttribute('aria-pressed',String(i===scenario));});axisButtons.forEach(function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-spring-axis-button')===axis));});
    }
    var scenarios=h('div.teaching-actions',{role:'group','aria-label':'选择独立弹簧及记录组'},['A · 原例模型','B · 第一轮记录','B · 后续偏移'].map(function(label,i){var b=h('button.btn',{type:'button',text:label,'data-spring-scenario-button':i,onclick:function(){scenario=i;draw();}});caseButtons.push(b);return b;}));
    var axes=h('div.teaching-actions',{role:'group','aria-label':'选择横坐标物理量'},[['length','F-L：总长'],['extension','F-x：伸长']].map(function(a){var b=h('button.btn',{type:'button',text:a[1],'data-spring-axis-button':a[0],onclick:function(){axis=a[0];draw();}});axisButtons.push(b);return b;}));draw();
    return h('div.spring-force-length',[h('p',{text:'先认清题设点与虚构记录，再比较总长/伸长坐标。已讲原题内容按参考接触保存。'}),scenarios,axes,plot,summary,h('p.hint',{text:'同一坐标单位下，L改为x只是平移；更换cm与m时斜率数值随单位改变。后续数据没有被重新归零或重新拟合。'})]);
  }
  // End fixed spring data and coordinate visual.
  // Begin fixed discrete sequence and prefix-sum visual.
  function sequenceDiscreteRepresentations(v){
    if(v.source!=='fixed-positive-integer-sequence-models' || v.domain!=='positive-integers' || JSON.stringify(v.indices)!=='[1,2,3,4,5]' || v.initial_index!==4 || !Array.isArray(v.models) || v.models.length!==2)return null;
    var expected=[{key:'odd',terms:[1,3,5,7,9],sums:[1,4,9,16,25]},{key:'first-special',terms:[3,2,4,8,16],sums:[3,5,9,17,33]}];
    if(!v.models.every(function(m,i){var e=expected[i];return m && m.key===e.key && typeof m.label==='string' && m.label.trim() && JSON.stringify(m.indices)===JSON.stringify(v.indices) && JSON.stringify(m.terms)===JSON.stringify(e.terms) && JSON.stringify(m.prefix_sums)===JSON.stringify(e.sums);}))return null;
    var selectedModel=0,selectedIndex=v.initial_index,modelButtons=[],indexButtons=[];
    var plot=h('div.sequence-discrete-scroll',{role:'region',tabindex:0,'aria-label':'单项与前项和的离散点及列表；窄屏可左右查看',style:{overflowX:'auto',maxWidth:'100%'}}),summary=h('p',{'aria-live':'polite','aria-atomic':'true'});
    function txt(svg,x,y,text,size,anchor,color){svg.appendChild(node('text',{x:x,y:y,'text-anchor':anchor||'start','font-size':size||17,'font-family':'sans-serif',fill:color||'var(--text)'},text));}
    function line(svg,x1,y1,x2,y2,width,dash){var a={x1:x1,y1:y1,x2:x2,y2:y2,stroke:'var(--text-2)','stroke-width':width||1,'data-sequence-auxiliary':'true'};if(dash)a['stroke-dasharray']=dash;svg.appendChild(node('line',a));}
    function draw(){
      var m=v.models[selectedModel],pos=v.indices.indexOf(selectedIndex),term=m.terms[pos],sum=m.prefix_sums[pos],special=m.key==='first-special',max=special?40:30;
      var left=85,top=175,width=585,height=350,X=function(n){return left+n/6*width;},Y=function(y){return top+height-y/max*height;};
      var description=m.label+'；当前下标n='+selectedIndex+'，单项aₙ='+term+'，前项和Sₙ='+sum+'。只显示前5个正整数下标。';
      var svg=node('svg',{viewBox:'0 0 1040 760',width:1040,height:760,role:'img','aria-label':description,'data-sequence-model':m.key,'data-sequence-index':selectedIndex,'data-sequence-term':term,'data-sequence-sum':sum,style:'display:block;width:100%;max-width:1040px;min-width:960px;height:auto;background:var(--surface)'});
      svg.appendChild(node('title',{},description));svg.appendChild(node('desc',{},'实心圆点是a_n，空心方框是S_n。仅在正整数下标标点，不用连接线补成实数函数曲线。n=1的单项和累计重合；坐标轴0不是本题的观测数据点。'));
      txt(svg,24,34,special?'给定前项和：先恢复首项，再恢复后续项':'给定通项：把单项与累计分成两列',23);
      txt(svg,24,65,special?'Sₙ=2^n+1（n≥1）；a₁=3，n≥2时aₙ=2^(n−1)':'aₙ=2n−1；有限和配对得到Sₙ=n²（n为正整数）',19);
      txt(svg,24,96,'横坐标n是下标；纵坐标分清aₙ或Sₙ。当前n='+selectedIndex+'：aₙ='+term+'，Sₙ='+sum,18);
      txt(svg,24,125,'只画给定正整数输入的离散点，不填a₁.₅，也不把只展示前5项当作完整定义域。',16,'start','var(--text-2)');
      svg.appendChild(node('rect',{x:X(selectedIndex)-20,y:top,width:40,height:height,fill:'var(--accent-soft)','data-sequence-selection-band':selectedIndex}));
      var yticks=special?[0,10,20,30,40]:[0,5,10,15,20,25,30];yticks.forEach(function(y){line(svg,left,Y(y),left+width,Y(y),.6,'2 6');txt(svg,left-12,Y(y)+5,String(y),15,'end');});
      [0,1,2,3,4,5].forEach(function(n){line(svg,X(n),top,X(n),top+height,.6,'2 6');txt(svg,X(n),top+height+23,String(n),16,'middle');});
      line(svg,left,top+height,left+width+9,top+height,2);line(svg,left,top+height,left,top-7,2);txt(svg,42,166,'数值',17);txt(svg,left+width+13,top+height+15,'n',18);
      v.indices.forEach(function(n,i){var active=n===selectedIndex,a=m.terms[i],s=m.prefix_sums[i];
        svg.appendChild(node('rect',{x:X(n)-(active?10:7),y:Y(s)-(active?10:7),width:active?20:14,height:active?20:14,fill:'none',stroke:'var(--text)','stroke-width':active?2.7:1.8,'data-sequence-point':'sum','data-sequence-n':n,'data-sequence-value':s,'data-sequence-selected':String(active)}));
        svg.appendChild(node('circle',{cx:X(n),cy:Y(a),r:active?7:5.5,fill:'var(--accent)',stroke:'var(--text)','stroke-width':active?1.8:1,'data-sequence-point':'term','data-sequence-n':n,'data-sequence-value':a,'data-sequence-selected':String(active)}));
        if(active){if(a===s)txt(svg,X(n)+14,Y(a)-19,'重合',17);else {txt(svg,X(n)+14,Y(a)+5,'a'+n+'='+a,17);txt(svg,X(n)+14,Y(s)+5,'S'+n+'='+s,17);}}
      });
      txt(svg,739,161,'同一下标，两列含义',19);txt(svg,758,193,'n',17,'middle');txt(svg,862,193,'aₙ 单项',17,'middle');txt(svg,976,193,'Sₙ 累计',17,'middle');
      v.indices.forEach(function(n,i){var y=230+i*39;if(n===selectedIndex)svg.appendChild(node('rect',{x:730,y:y-27,width:287,height:35,rx:5,fill:'var(--accent-soft)',stroke:'var(--accent)','stroke-width':1.5}));txt(svg,758,y,String(n),18,'middle');txt(svg,862,y,String(m.terms[i]),18,'middle');txt(svg,976,y,String(m.prefix_sums[i]),18,'middle');});
      txt(svg,739,453,'○ 实心圆：第n项aₙ',17);txt(svg,739,483,'□ 空心方：前n项和Sₙ',17);txt(svg,739,513,'首项处两种符号叠合',16,'start','var(--text-2)');
      txt(svg,24,588,'当前累计：'+m.terms.slice(0,pos+1).join(' + ')+' = '+sum+'；第'+selectedIndex+'项本身是'+term,20);
      txt(svg,24,621,selectedIndex===1?'n=1：a₁=S₁='+term+'，单项与累计在同一点；不是丢了一类数据。':'n='+selectedIndex+'：Sₙ−Sₙ₋₁ = '+sum+' − '+m.prefix_sums[pos-1]+' = '+term+'，恢复本项。',18);
      txt(svg,24,654,special?'可约定空和S₀=0；题给2^n+1不能机械代0来覆盖该约定。':'一般式Sₙ=n²由有限项配对支持；画出前5点本身不能证明全部下标。',17);
      txt(svg,24,687,special?'本例累计递增，单项却先由3降为2；两种变化不能混为一谈。':'原题的S₄=16与a₄=7是两个问题；先核图例和列名再读数。',17);
      txt(svg,24,730,'按钮只选择要观察的下标；不新增项，不保存作答或正式掌握。',16,'start','var(--text-2)');
      UI.clear(plot);plot.appendChild(svg);summary.textContent=description+(selectedIndex===1?' 首项两种符号明确重合。':' 前项和包含首项至当前项，不是当前项本身。')+(special?' S₀空和约定与仅对正整数成立的题给公式分开。':' 有限显示用于核对，一般公式另由代数说明。');
      modelButtons.forEach(function(b,i){b.setAttribute('aria-pressed',String(i===selectedModel));});indexButtons.forEach(function(b){b.setAttribute('aria-pressed',String(Number(b.getAttribute('data-sequence-index-button'))===selectedIndex));});
    }
    var models=h('div.teaching-actions',{role:'group','aria-label':'选择给定的数列模型'},v.models.map(function(m,i){var b=h('button.btn',{type:'button',text:m.label,'data-sequence-model-button':m.key,onclick:function(){selectedModel=i;draw();}});modelButtons.push(b);return b;}));
    var indices=h('div.teaching-actions',{role:'group','aria-label':'选择正整数下标'},v.indices.map(function(n){var b=h('button.btn',{type:'button',text:'看 n = '+n,'data-sequence-index-button':n,onclick:function(){selectedIndex=n;draw();}});indexButtons.push(b);return b;}));draw();
    return h('div.sequence-discrete-representations',[h('p',{text:'圆点看单项，方框看累计；正整数下标逐个选择，图不连成实数曲线。'}),models,indices,plot,summary,h('p.hint',{text:'表与图仅展示前5个下标，题设数列仍按其定义域理解。第二模型的(0,2)不是已给累计点；没有用外推值替换空和。'})]);
  }
  // End fixed discrete sequence and prefix-sum visual.
  // Begin fixed reviewed ester-hydrolysis SVG; no caller-controlled URL or markup.
  function esterHydrolysisStructure(v){
    if(v.source!=='fixed-collaborator-svg-86856ab' || v.asset!=='assets/diagrams/chem-ester-hydrolysis.svg')return null;
    var img=h('img',{src:'assets/diagrams/chem-ester-hydrolysis.svg',alt:'酯水解结构与耗碱计量：A乙酸苯酯两份，B苯甲酸甲酯一份，C三个独立基团三份；完整文字说明见本图前后正文。',width:390,height:2779,style:{width:'390px',minWidth:'390px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.ester-hydrolysis-structure',[h('p.hint',{text:'结构图保持390像素宽；窄屏可在图内左右滑动。图片无法加载时，完整条件、反应式与推导仍在正文中。'}),h('div',{role:'region',tabindex:0,'aria-label':'酯水解结构图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
  // End fixed reviewed ester-hydrolysis SVG.
  // Begin fixed reviewed organic-structure SVG registry; never render caller URLs or markup.
  function organicStructureEvidence(v){
    var registry={
      'CHEM-ORGC-0001':{asset:'assets/diagrams/organic-structure-evidence-CHEM-ORGC-0001.svg',height:1066,alt:'有机结构表达与官能团：乙醇和二甲醚逐原子补氢、键线式与羧基连接；完整文字说明见正文。'},
      'CHEM-ORGC-0003':{asset:'assets/diagrams/organic-structure-evidence-CHEM-ORGC-0003.svg',height:1037,alt:'不饱和度：氢当量参照、两种同式结构与含氯分子的逐原子核对；完整文字说明见正文。'},
      'CHEM-ORGC-0004':{asset:'assets/diagrams/organic-structure-evidence-CHEM-ORGC-0004.svg',height:1009,alt:'构造异构：醇与醚分类、三种连接及反向编号去重；完整文字说明见正文。'},
      'CHEM-ORGC-0005':{asset:'assets/diagrams/organic-structure-evidence-CHEM-ORGC-0005.svg',height:1120,alt:'等效氢与取代计数：正丁烷反转、新戊烷固定第一处氯后的两类氢和两种二氯连接；完整文字说明见正文。'},
      'CHEM-ORGC-0029':{asset:'assets/diagrams/organic-structure-evidence-CHEM-ORGC-0029.svg',height:990,alt:'质谱、红外与核磁证据职责：乙醇与二甲醚的简化氢环境和基峰、分子离子峰区别；不是实测谱，完整文字说明见正文。'},
      'CHEM-ORGC-0030':{asset:'assets/diagrams/organic-structure-evidence-CHEM-ORGC-0030.svg',height:1235,alt:'燃烧守恒：碳氢氧计算、外加氧气的原子账、产物回代与同式不同连接反例；完整文字说明见正文。'}
    };
    if(v.source!=='fixed-collaborator-organic-structure-evidence' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];
    if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:400,height:item.height,style:{width:'400px',minWidth:'400px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.organic-structure-evidence',[h('p.hint',{text:'结构图保持400像素宽；窄屏可在图内左右滑动。图片无法加载时，完整条件、原子账、计算与证据边界仍可从正文阅读。'}),h('div',{role:'region',tabindex:0,'aria-label':'有机结构与证据链图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
  // End fixed reviewed organic-structure SVG registry.
  // Begin fixed reviewed organic-functional SVG registry; never render caller URLs or markup.
  function organicFunctionalReactions(v){
    var registry= {
      'CHEM-ORGC-0013':{asset:'assets/diagrams/organic-functional-reactions-CHEM-ORGC-0013.svg',height:1602,alt:'官能团反应条件与守恒图，完整文字说明见正文。'},
      'CHEM-ORGC-0014':{asset:'assets/diagrams/organic-functional-reactions-CHEM-ORGC-0014.svg',height:1510,alt:'官能团反应条件与守恒图，完整文字说明见正文。'},
      'CHEM-ORGC-0015':{asset:'assets/diagrams/organic-functional-reactions-CHEM-ORGC-0015.svg',height:2052,alt:'官能团反应条件与守恒图，完整文字说明见正文。'},
      'CHEM-ORGC-0016':{asset:'assets/diagrams/organic-functional-reactions-CHEM-ORGC-0016.svg',height:2039,alt:'官能团反应条件与守恒图，完整文字说明见正文。'},
      'CHEM-ORGC-0017':{asset:'assets/diagrams/organic-functional-reactions-CHEM-ORGC-0017.svg',height:2388,alt:'官能团反应条件与守恒图，完整文字说明见正文。'},
      'CHEM-ORGC-0018':{asset:'assets/diagrams/organic-functional-reactions-CHEM-ORGC-0018.svg',height:1664,alt:'官能团反应条件与守恒图，完整文字说明见正文。'},
      'CHEM-ORGC-0019':{asset:'assets/diagrams/organic-functional-reactions-CHEM-ORGC-0019.svg',height:2049,alt:'官能团反应条件与守恒图，完整文字说明见正文。'},
      'CHEM-ORGC-0020':{asset:'assets/diagrams/organic-functional-reactions-CHEM-ORGC-0020.svg',height:1501,alt:'官能团反应条件与守恒图，完整文字说明见正文。'}
    };
    if(v.source!=='fixed-collaborator-organic-functional-reactions' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];
    if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:400,height:item.height,style:{width:'400px',minWidth:'400px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.organic-functional-reactions',[h('p.hint',{text:'结构图保持400像素宽；窄屏可在图内左右滑动。图片无法加载时，完整条件、原子账、计算与证据边界仍可从正文阅读。'}),h('div',{role:'region',tabindex:0,'aria-label':'有机结构与证据链图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
  // End fixed reviewed organic-functional SVG registry.
  // Fixed accepted twelve-lesson registry: no caller URL or markup is rendered.
  function organicAcceptedBatch(v){
    var registry={"CHEM-ORGC-0002": {"asset": "assets/diagrams/organic-accepted-batch-CHEM-ORGC-0002.svg", "height": 667, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0006": {"asset": "assets/diagrams/organic-accepted-batch-CHEM-ORGC-0006.svg", "height": 796, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0007": {"asset": "assets/diagrams/organic-accepted-batch-CHEM-ORGC-0007.svg", "height": 782, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0008": {"asset": "assets/diagrams/organic-accepted-batch-CHEM-ORGC-0008.svg", "height": 831, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0009": {"asset": "assets/diagrams/organic-accepted-batch-CHEM-ORGC-0009.svg", "height": 1058, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0010": {"asset": "assets/diagrams/organic-accepted-batch-CHEM-ORGC-0010.svg", "height": 960, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0011": {"asset": "assets/diagrams/organic-accepted-batch-CHEM-ORGC-0011.svg", "height": 1167, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0012": {"asset": "assets/diagrams/organic-accepted-batch-CHEM-ORGC-0012.svg", "height": 1410, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0023": {"asset": "assets/diagrams/organic-accepted-batch-CHEM-ORGC-0023.svg", "height": 680, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0024": {"asset": "assets/diagrams/organic-accepted-batch-CHEM-ORGC-0024.svg", "height": 729, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0025": {"asset": "assets/diagrams/organic-accepted-batch-CHEM-ORGC-0025.svg", "height": 907, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0026": {"asset": "assets/diagrams/organic-accepted-batch-CHEM-ORGC-0026.svg", "height": 791, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}};
    if(v.source!=='fixed-accepted-organic-batch' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:400,height:item.height,style:{width:'400px',minWidth:'400px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.organic-accepted-batch',[h('p.hint',{text:'图保持400像素宽；窄屏可在图内左右滑动。完整可读文字说明同时列在本区，图片无法加载时仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'有机化学图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
  // Fixed accepted ester/polymers three-lesson registry: no caller URL or markup is rendered.
  function organicEsterPolymersThree(v){
    var registry={"CHEM-ORGC-0021": {"asset": "assets/diagrams/organic-ester-polymers-three-CHEM-ORGC-0021.svg", "height": 556, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0027": {"asset": "assets/diagrams/organic-ester-polymers-three-CHEM-ORGC-0027.svg", "height": 493, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0028": {"asset": "assets/diagrams/organic-ester-polymers-three-CHEM-ORGC-0028.svg", "height": 587, "alt": "有机化学结构与推导图，完整文字说明同时显示在本区域。"}};
    if(v.source!=='fixed-accepted-ester-polymers-three' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:400,height:item.height,style:{width:'400px',minWidth:'400px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.organic-ester-polymers-three',[h('p.hint',{text:'图保持400像素宽；窄屏可在图内左右滑动。完整可读文字说明同时列在本区，图片无法加载时仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'有机化学图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
  // Fixed accepted synthesis/separation five-lesson registry: no caller URL or markup is rendered.
  function organicSynthesisSeparationFive(v){
    var registry={"CHEM-ORGC-0031": {"asset": "assets/diagrams/organic-synthesis-separation-five-CHEM-ORGC-0031.svg", "height": 729, "alt": "有机合成与分离结构和推导图，完整文字说明同时显示在本区域。"}, "CHEM-ORGC-0032": {"asset": "assets/diagrams/organic-synthesis-separation-five-CHEM-ORGC-0032.svg", "height": 747, "alt": "有机合成与分离结构和推导图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0017": {"asset": "assets/diagrams/organic-synthesis-separation-five-CHEM-EXPT-0017.svg", "height": 733, "alt": "有机合成与分离结构和推导图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0018": {"asset": "assets/diagrams/organic-synthesis-separation-five-CHEM-EXPT-0018.svg", "height": 684, "alt": "有机合成与分离结构和推导图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0019": {"asset": "assets/diagrams/organic-synthesis-separation-five-CHEM-EXPT-0019.svg", "height": 751, "alt": "有机合成与分离结构和推导图，完整文字说明同时显示在本区域。"}};
    if(v.source!=='fixed-accepted-synthesis-separation-five' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:400,height:item.height,style:{width:'400px',minWidth:'400px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.organic-synthesis-separation-five',[h('p.hint',{text:'图保持400像素宽；窄屏可在图内左右滑动。完整可读文字说明同时列在本区，图片无法加载时仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'有机合成与分离图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
  // Fixed accepted experiment/quantitative eleven-lesson registry: no caller URLs or markup.
  function experimentEleven(v){
    var registry={"CHEM-EXPT-0009": {"asset": "assets/diagrams/experiment-eleven-CHEM-EXPT-0009.svg", "height": 1644, "alt": "化学实验与定量分析图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0010": {"asset": "assets/diagrams/experiment-eleven-CHEM-EXPT-0010.svg", "height": 1911, "alt": "化学实验与定量分析图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0011": {"asset": "assets/diagrams/experiment-eleven-CHEM-EXPT-0011.svg", "height": 2044, "alt": "化学实验与定量分析图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0012": {"asset": "assets/diagrams/experiment-eleven-CHEM-EXPT-0012.svg", "height": 1956, "alt": "化学实验与定量分析图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0013": {"asset": "assets/diagrams/experiment-eleven-CHEM-EXPT-0013.svg", "height": 1856, "alt": "化学实验与定量分析图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0014": {"asset": "assets/diagrams/experiment-eleven-CHEM-EXPT-0014.svg", "height": 2189, "alt": "化学实验与定量分析图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0020": {"asset": "assets/diagrams/experiment-eleven-CHEM-EXPT-0020.svg", "height": 564, "alt": "化学实验与定量分析图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0021": {"asset": "assets/diagrams/experiment-eleven-CHEM-EXPT-0021.svg", "height": 600, "alt": "化学实验与定量分析图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0022": {"asset": "assets/diagrams/experiment-eleven-CHEM-EXPT-0022.svg", "height": 649, "alt": "化学实验与定量分析图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0023": {"asset": "assets/diagrams/experiment-eleven-CHEM-EXPT-0023.svg", "height": 631, "alt": "化学实验与定量分析图，完整文字说明同时显示在本区域。"}, "CHEM-EXPT-0024": {"asset": "assets/diagrams/experiment-eleven-CHEM-EXPT-0024.svg", "height": 671, "alt": "化学实验与定量分析图，完整文字说明同时显示在本区域。"}};
    if(v.source!=='fixed-accepted-experiment-eleven' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:400,height:item.height,style:{width:'400px',minWidth:'400px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.experiment-eleven',[h('p.hint',{text:'图保持400像素宽；窄屏可在图内左右滑动。完整可读文字说明同时列在本区，图片无法加载时仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'化学实验与定量分析图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
  // Fixed accepted chemistry-ten SVGs: no caller-controlled URL or markup.
  function chemistryTen(v){
    var registry={"CHEM-EXPT-0003": {"asset": "assets/diagrams/chemistry-ten-CHEM-EXPT-0003.svg", "height": 1480, "alt": "化学实验基础、气体与晶体后处理图；本区同时显示完整文字说明。"}, "CHEM-EXPT-0004": {"asset": "assets/diagrams/chemistry-ten-CHEM-EXPT-0004.svg", "height": 1480, "alt": "化学实验基础、气体与晶体后处理图；本区同时显示完整文字说明。"}, "CHEM-EXPT-0005": {"asset": "assets/diagrams/chemistry-ten-CHEM-EXPT-0005.svg", "height": 1740, "alt": "化学实验基础、气体与晶体后处理图；本区同时显示完整文字说明。"}, "CHEM-EXPT-0006": {"asset": "assets/diagrams/chemistry-ten-CHEM-EXPT-0006.svg", "height": 1810, "alt": "化学实验基础、气体与晶体后处理图；本区同时显示完整文字说明。"}, "CHEM-EXPT-0007": {"asset": "assets/diagrams/chemistry-ten-CHEM-EXPT-0007.svg", "height": 3040, "alt": "化学实验基础、气体与晶体后处理图；本区同时显示完整文字说明。"}, "CHEM-EXPT-0001": {"asset": "assets/diagrams/chemistry-ten-CHEM-EXPT-0001.svg", "height": 907, "alt": "化学实验基础、气体与晶体后处理图；本区同时显示完整文字说明。"}, "CHEM-EXPT-0002": {"asset": "assets/diagrams/chemistry-ten-CHEM-EXPT-0002.svg", "height": 907, "alt": "化学实验基础、气体与晶体后处理图；本区同时显示完整文字说明。"}, "CHEM-EXPT-0015": {"asset": "assets/diagrams/chemistry-ten-CHEM-EXPT-0015.svg", "height": 1033, "alt": "化学实验基础、气体与晶体后处理图；本区同时显示完整文字说明。"}, "CHEM-EXPT-0016": {"asset": "assets/diagrams/chemistry-ten-CHEM-EXPT-0016.svg", "height": 947, "alt": "化学实验基础、气体与晶体后处理图；本区同时显示完整文字说明。"}, "CHEM-FLOW-0005": {"asset": "assets/diagrams/chemistry-ten-CHEM-FLOW-0005.svg", "height": 1007, "alt": "化学实验基础、气体与晶体后处理图；本区同时显示完整文字说明。"}};
    if(v.source!=='fixed-accepted-chemistry-ten' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:600,height:item.height,style:{width:'600px',minWidth:'600px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-ten',[h('p.hint',{text:'图保持600像素宽；窄屏可在图内左右滑动。本区同时列出完整可读文字说明，图片无法加载时仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'化学实验与晶体后处理图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
  // Fixed accepted process/cycles SVGs: no caller-controlled URL or markup.
  function chemistryProcess(v){
    var registry={"CHEM-FLOW-0001": {"asset": "assets/diagrams/chemistry-process-CHEM-FLOW-0001.svg", "height": 1087, "alt": "已接纳化学流程、物料循环与电化学图；本区同时显示完整文字说明。"}, "CHEM-FLOW-0002": {"asset": "assets/diagrams/chemistry-process-CHEM-FLOW-0002.svg", "height": 980, "alt": "已接纳化学流程、物料循环与电化学图；本区同时显示完整文字说明。"}, "CHEM-FLOW-0003": {"asset": "assets/diagrams/chemistry-process-CHEM-FLOW-0003.svg", "height": 1093, "alt": "已接纳化学流程、物料循环与电化学图；本区同时显示完整文字说明。"}, "CHEM-FLOW-0004": {"asset": "assets/diagrams/chemistry-process-CHEM-FLOW-0004.svg", "height": 1160, "alt": "已接纳化学流程、物料循环与电化学图；本区同时显示完整文字说明。"}, "CHEM-FLOW-0007": {"asset": "assets/diagrams/chemistry-process-CHEM-FLOW-0007.svg", "height": 1220, "alt": "已接纳化学流程、物料循环与电化学图；本区同时显示完整文字说明。"}, "CHEM-FLOW-0006": {"asset": "assets/diagrams/chemistry-process-CHEM-FLOW-0006.svg", "height": 821, "alt": "已接纳化学流程、物料循环与电化学图；本区同时显示完整文字说明。"}, "CHEM-FLOW-0008": {"asset": "assets/diagrams/chemistry-process-CHEM-FLOW-0008.svg", "height": 789, "alt": "已接纳化学流程、物料循环与电化学图；本区同时显示完整文字说明。"}, "CHEM-FLOW-0009": {"asset": "assets/diagrams/chemistry-process-CHEM-FLOW-0009.svg", "height": 1042, "alt": "已接纳化学流程、物料循环与电化学图；本区同时显示完整文字说明。"}, "CHEM-FLOW-0010": {"asset": "assets/diagrams/chemistry-process-CHEM-FLOW-0010.svg", "height": 924, "alt": "已接纳化学流程、物料循环与电化学图；本区同时显示完整文字说明。"}, "CHEM-FLOW-0011": {"asset": "assets/diagrams/chemistry-process-CHEM-FLOW-0011.svg", "height": 971, "alt": "已接纳化学流程、物料循环与电化学图；本区同时显示完整文字说明。"}, "CHEM-FLOW-0012": {"asset": "assets/diagrams/chemistry-process-CHEM-FLOW-0012.svg", "height": 1129, "alt": "已接纳化学流程、物料循环与电化学图；本区同时显示完整文字说明。"}, "CHEM-PRIN-0036": {"asset": "assets/diagrams/chemistry-process-CHEM-PRIN-0036.svg", "height": 995, "alt": "已接纳化学流程、物料循环与电化学图；本区同时显示完整文字说明。"}, "CHEM-PRIN-0040": {"asset": "assets/diagrams/chemistry-process-CHEM-PRIN-0040.svg", "height": 884, "alt": "已接纳化学流程、物料循环与电化学图；本区同时显示完整文字说明。"}};
    if(v.source!=='fixed-accepted-chemistry-process' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:600,height:item.height,style:{width:'600px',minWidth:'600px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-process',[h('p.hint',{text:'图保持600像素宽；窄屏可在图内左右滑动。本区同时列出完整可读文字说明，图片无法加载时仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'化学流程与电化学图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
  // Four fixed physics foundations assets; caller-controlled URLs are rejected.
  function physicsFoundationsFour(v){
    var registry={"PHY-BASE-0001": {"asset": "assets/diagrams/physics-foundations-PHY-BASE-0001.svg", "height": 760, "alt": "列车过桥的两帧位置图。地面参考系、向右为正；桥从x=0到x=800 m，车长200 m。初态车头在x=0，末态车尾在x=800 m、车头在x=1000 m。以20 m/s匀速行驶，跟踪车头的位移为1000 m，历时50 s。"}, "PHY-BASE-0002": {"asset": "assets/diagrams/physics-foundations-PHY-BASE-0002.svg", "height": 925, "alt": "上图两支10 N力矢量夹120°，平行四边形对角线沿内角平分线，合力为10 N。下图取东为正，以共同的速度坐标标出初速度+5 m/s和末速度−3 m/s；变化矢量从初速度箭头端指向末速度箭头端，Δv=−8 m/s，即向西8 m/s。"}, "PHY-BASE-0003": {"asset": "assets/diagrams/physics-foundations-PHY-BASE-0003.svg", "height": 883, "alt": "错误式x=v₀t+at中，v₀t是长度而at是速度，不能相加。at²具有长度量纲；恒加速度且从x=0起算时正确式x=v₀t+½at²，但量纲不能确定系数½。单位消去图把72 km/h换为20 m/s，匀速运行5 s的路程为100 m。"}, "PHY-BASE-0004": {"asset": "assets/diagrams/physics-foundations-PHY-BASE-0004.svg", "height": 1120, "alt": "上图U–I直线经过(0,3.0 V)和(1.0 A,2.5 V)，纵截距3.0 V，斜率−0.5 Ω；对照U=ℰ−Ir，内阻0.5 Ω。下图v–t前2 s为+3 m/s，后2 s为−1 m/s，t=2 s是理想阶跃，未作斜连。正面积+6 m、负面积−2 m，位移4 m、路程8 m。"}};
    if(v.source!=='fixed-physics-foundations-four' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:600,height:item.height,style:{width:'600px',minWidth:'600px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.physics-foundations-four',[h('p.hint',{text:'固定教学图保持600像素宽，窄屏可在图内左右查看。本区同时给出完整文字说明；图片不可用时文字仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'物理基础固定示意图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }
  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryMatterParticles(v){
    var registry={"CHEM-BASE-0001": {"asset": "assets/diagrams/matter-particles-foundations-five-CHEM-BASE-0001.svg", "width": 900, "height": 1575, "alt": "物质与微粒基础完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0002": {"asset": "assets/diagrams/matter-particles-foundations-five-CHEM-BASE-0002.svg", "width": 900, "height": 1670, "alt": "物质与微粒基础完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0003": {"asset": "assets/diagrams/matter-particles-foundations-five-CHEM-BASE-0003.svg", "width": 900, "height": 1615, "alt": "物质与微粒基础完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0004": {"asset": "assets/diagrams/matter-particles-foundations-five-CHEM-BASE-0004.svg", "width": 900, "height": 1520, "alt": "物质与微粒基础完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0005": {"asset": "assets/diagrams/matter-particles-foundations-five-CHEM-BASE-0005.svg", "width": 900, "height": 1670, "alt": "物质与微粒基础完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-matter-particles' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-matter-particles',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'物质与微粒完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryMolarConcentration(v){
    var registry={"CHEM-BASE-0006": {"asset": "assets/diagrams/molar-gas-concentration-five-CHEM-BASE-0006.svg", "width": 900, "height": 1660, "alt": "摩尔、气体与溶液浓度完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0007": {"asset": "assets/diagrams/molar-gas-concentration-five-CHEM-BASE-0007.svg", "width": 900, "height": 1670, "alt": "摩尔、气体与溶液浓度完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0008": {"asset": "assets/diagrams/molar-gas-concentration-five-CHEM-BASE-0008.svg", "width": 900, "height": 1720, "alt": "摩尔、气体与溶液浓度完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0009": {"asset": "assets/diagrams/molar-gas-concentration-five-CHEM-BASE-0009.svg", "width": 900, "height": 1710, "alt": "摩尔、气体与溶液浓度完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0010": {"asset": "assets/diagrams/molar-gas-concentration-five-CHEM-BASE-0010.svg", "width": 900, "height": 1700, "alt": "摩尔、气体与溶液浓度完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-molar-concentration' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-molar-concentration',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'摩尔与浓度完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistrySolutionIonic(v){
    var registry={"CHEM-BASE-0011": {"asset": "assets/diagrams/solution-ionic-evidence-five-CHEM-BASE-0011.svg", "width": 900, "height": 1760, "alt": "溶液、离子反应与证据完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0014": {"asset": "assets/diagrams/solution-ionic-evidence-five-CHEM-BASE-0014.svg", "width": 900, "height": 1770, "alt": "溶液、离子反应与证据完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0015": {"asset": "assets/diagrams/solution-ionic-evidence-five-CHEM-BASE-0015.svg", "width": 900, "height": 1860, "alt": "溶液、离子反应与证据完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0016": {"asset": "assets/diagrams/solution-ionic-evidence-five-CHEM-BASE-0016.svg", "width": 900, "height": 1840, "alt": "溶液、离子反应与证据完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0017": {"asset": "assets/diagrams/solution-ionic-evidence-five-CHEM-BASE-0017.svg", "width": 900, "height": 1800, "alt": "溶液、离子反应与证据完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-solution-ionic' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-solution-ionic',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'溶液与离子证据完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryConservationRedox(v){
    var registry={"CHEM-BASE-0018": {"asset": "assets/diagrams/conservation-redox-methods-four-CHEM-BASE-0018.svg", "width": 900, "height": 1790, "alt": "守恒与氧化还原方法完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0019": {"asset": "assets/diagrams/conservation-redox-methods-four-CHEM-BASE-0019.svg", "width": 900, "height": 1810, "alt": "守恒与氧化还原方法完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0020": {"asset": "assets/diagrams/conservation-redox-methods-four-CHEM-BASE-0020.svg", "width": 900, "height": 1850, "alt": "守恒与氧化还原方法完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0021": {"asset": "assets/diagrams/conservation-redox-methods-four-CHEM-BASE-0021.svg", "width": 900, "height": 1860, "alt": "守恒与氧化还原方法完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-conservation-redox' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-conservation-redox',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'守恒与氧化还原方法完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryCompositionSodium(v){
    var registry={"CHEM-BASE-0022": {"asset": "assets/diagrams/composition-counting-sodium-five-CHEM-BASE-0022.svg", "width": 900, "height": 1840, "alt": "组成、微粒计数与钠完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0023": {"asset": "assets/diagrams/composition-counting-sodium-five-CHEM-BASE-0023.svg", "width": 900, "height": 1910, "alt": "组成、微粒计数与钠完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-BASE-0024": {"asset": "assets/diagrams/composition-counting-sodium-five-CHEM-BASE-0024.svg", "width": 900, "height": 1980, "alt": "组成、微粒计数与钠完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0001": {"asset": "assets/diagrams/composition-counting-sodium-five-CHEM-ELEM-0001.svg", "width": 900, "height": 1920, "alt": "组成、微粒计数与钠完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0002": {"asset": "assets/diagrams/composition-counting-sodium-five-CHEM-ELEM-0002.svg", "width": 900, "height": 2190, "alt": "组成、微粒计数与钠完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-composition-sodium' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-composition-sodium',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'组成计数与钠完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryCarbonateAluminium(v){
    var registry={"CHEM-ELEM-0003": {"asset": "assets/diagrams/carbonate-magnesium-aluminium-five-CHEM-ELEM-0003.svg", "width": 900, "height": 1910, "alt": "碳酸盐、镁与铝完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0004": {"asset": "assets/diagrams/carbonate-magnesium-aluminium-five-CHEM-ELEM-0004.svg", "width": 900, "height": 1930, "alt": "碳酸盐、镁与铝完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0005": {"asset": "assets/diagrams/carbonate-magnesium-aluminium-five-CHEM-ELEM-0005.svg", "width": 900, "height": 2130, "alt": "碳酸盐、镁与铝完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0006": {"asset": "assets/diagrams/carbonate-magnesium-aluminium-five-CHEM-ELEM-0006.svg", "width": 900, "height": 2150, "alt": "碳酸盐、镁与铝完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0007": {"asset": "assets/diagrams/carbonate-magnesium-aluminium-five-CHEM-ELEM-0007.svg", "width": 900, "height": 2250, "alt": "碳酸盐、镁与铝完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-carbonate-aluminium' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-carbonate-aluminium',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'碳酸盐镁与铝完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryIronCopper(v){
    var registry={"CHEM-ELEM-0008": {"asset": "assets/diagrams/iron-states-copper-five-CHEM-ELEM-0008.svg", "width": 900, "height": 2130, "alt": "铁的价态、证据与铜完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0009": {"asset": "assets/diagrams/iron-states-copper-five-CHEM-ELEM-0009.svg", "width": 900, "height": 2260, "alt": "铁的价态、证据与铜完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0010": {"asset": "assets/diagrams/iron-states-copper-five-CHEM-ELEM-0010.svg", "width": 900, "height": 2180, "alt": "铁的价态、证据与铜完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0011": {"asset": "assets/diagrams/iron-states-copper-five-CHEM-ELEM-0011.svg", "width": 900, "height": 2180, "alt": "铁的价态、证据与铜完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0012": {"asset": "assets/diagrams/iron-states-copper-five-CHEM-ELEM-0012.svg", "width": 900, "height": 2180, "alt": "铁的价态、证据与铜完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-iron-copper' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-iron-copper',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'铁价态与铜完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryHalogensSulfur(v){
    var registry={"CHEM-ELEM-0013": {"asset": "assets/diagrams/halogens-sulfur-states-five-CHEM-ELEM-0013.svg", "width": 900, "height": 2230, "alt": "卤素、含氯物种与硫价态完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0014": {"asset": "assets/diagrams/halogens-sulfur-states-five-CHEM-ELEM-0014.svg", "width": 900, "height": 2460, "alt": "卤素、含氯物种与硫价态完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0015": {"asset": "assets/diagrams/halogens-sulfur-states-five-CHEM-ELEM-0015.svg", "width": 900, "height": 2870, "alt": "卤素、含氯物种与硫价态完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0016": {"asset": "assets/diagrams/halogens-sulfur-states-five-CHEM-ELEM-0016.svg", "width": 900, "height": 2260, "alt": "卤素、含氯物种与硫价态完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0017": {"asset": "assets/diagrams/halogens-sulfur-states-five-CHEM-ELEM-0017.svg", "width": 900, "height": 2300, "alt": "卤素、含氯物种与硫价态完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-halogens-sulfur' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-halogens-sulfur',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'卤素与硫价态完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistrySulfurNitrogen(v){
    var registry={"CHEM-ELEM-0018": {"asset": "assets/diagrams/sulfur-nitrogen-reaction-stages-five-CHEM-ELEM-0018.svg", "width": 900, "height": 2790, "alt": "硫氮物种与反应阶段完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0019": {"asset": "assets/diagrams/sulfur-nitrogen-reaction-stages-five-CHEM-ELEM-0019.svg", "width": 900, "height": 2800, "alt": "硫氮物种与反应阶段完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0020": {"asset": "assets/diagrams/sulfur-nitrogen-reaction-stages-five-CHEM-ELEM-0020.svg", "width": 900, "height": 2760, "alt": "硫氮物种与反应阶段完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0021": {"asset": "assets/diagrams/sulfur-nitrogen-reaction-stages-five-CHEM-ELEM-0021.svg", "width": 900, "height": 2780, "alt": "硫氮物种与反应阶段完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0022": {"asset": "assets/diagrams/sulfur-nitrogen-reaction-stages-five-CHEM-ELEM-0022.svg", "width": 900, "height": 2850, "alt": "硫氮物种与反应阶段完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-sulfur-nitrogen' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-sulfur-nitrogen',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'硫氮反应阶段完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryAmmoniaNitricSilicon(v){
    var registry={"CHEM-ELEM-0023": {"asset": "assets/diagrams/ammonia-nitric-silicon-five-CHEM-ELEM-0023.svg", "width": 900, "height": 3280, "alt": "氨、硝酸与硅完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0024": {"asset": "assets/diagrams/ammonia-nitric-silicon-five-CHEM-ELEM-0024.svg", "width": 900, "height": 2790, "alt": "氨、硝酸与硅完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0025": {"asset": "assets/diagrams/ammonia-nitric-silicon-five-CHEM-ELEM-0025.svg", "width": 900, "height": 2930, "alt": "氨、硝酸与硅完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0026": {"asset": "assets/diagrams/ammonia-nitric-silicon-five-CHEM-ELEM-0026.svg", "width": 900, "height": 2830, "alt": "氨、硝酸与硅完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0027": {"asset": "assets/diagrams/ammonia-nitric-silicon-five-CHEM-ELEM-0027.svg", "width": 900, "height": 2950, "alt": "氨、硝酸与硅完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-ammonia-nitric-silicon' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-ammonia-nitric-silicon',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'氨硝酸与硅完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistrySilicaCarbonMetallurgy(v){
    var registry={"CHEM-ELEM-0028": {"asset": "assets/diagrams/silica-carbon-metallurgy-five-CHEM-ELEM-0028.svg", "width": 900, "height": 3200, "alt": "硅酸盐、碳与冶金完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0029": {"asset": "assets/diagrams/silica-carbon-metallurgy-five-CHEM-ELEM-0029.svg", "width": 900, "height": 3020, "alt": "硅酸盐、碳与冶金完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0030": {"asset": "assets/diagrams/silica-carbon-metallurgy-five-CHEM-ELEM-0030.svg", "width": 900, "height": 3010, "alt": "硅酸盐、碳与冶金完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0031": {"asset": "assets/diagrams/silica-carbon-metallurgy-five-CHEM-ELEM-0031.svg", "width": 900, "height": 3160, "alt": "硅酸盐、碳与冶金完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-ELEM-0032": {"asset": "assets/diagrams/silica-carbon-metallurgy-five-CHEM-ELEM-0032.svg", "width": 900, "height": 3140, "alt": "硅酸盐、碳与冶金完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-silica-carbon-metallurgy' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-silica-carbon-metallurgy',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'硅酸盐碳与冶金完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryReactionEnergy(v){
    var registry={"CHEM-PRIN-0001": {"asset": "assets/diagrams/reaction-energy-models-five-CHEM-PRIN-0001.svg", "width": 900, "height": 3130, "alt": "反应能量模型完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0002": {"asset": "assets/diagrams/reaction-energy-models-five-CHEM-PRIN-0002.svg", "width": 900, "height": 3020, "alt": "反应能量模型完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0003": {"asset": "assets/diagrams/reaction-energy-models-five-CHEM-PRIN-0003.svg", "width": 900, "height": 3040, "alt": "反应能量模型完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0004": {"asset": "assets/diagrams/reaction-energy-models-five-CHEM-PRIN-0004.svg", "width": 900, "height": 3020, "alt": "反应能量模型完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0005": {"asset": "assets/diagrams/reaction-energy-models-five-CHEM-PRIN-0005.svg", "width": 900, "height": 3180, "alt": "反应能量模型完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-reaction-energy' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-reaction-energy',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'反应能量模型完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryReactionRates(v){
    var registry={"CHEM-PRIN-0006": {"asset": "assets/diagrams/reaction-rates-catalysis-five-CHEM-PRIN-0006.svg", "width": 900, "height": 3350, "alt": "反应速率与催化完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0007": {"asset": "assets/diagrams/reaction-rates-catalysis-five-CHEM-PRIN-0007.svg", "width": 900, "height": 3760, "alt": "反应速率与催化完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0008": {"asset": "assets/diagrams/reaction-rates-catalysis-five-CHEM-PRIN-0008.svg", "width": 900, "height": 3860, "alt": "反应速率与催化完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0009": {"asset": "assets/diagrams/reaction-rates-catalysis-five-CHEM-PRIN-0009.svg", "width": 900, "height": 3690, "alt": "反应速率与催化完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0010": {"asset": "assets/diagrams/reaction-rates-catalysis-five-CHEM-PRIN-0010.svg", "width": 900, "height": 3370, "alt": "反应速率与催化完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-reaction-rates' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-reaction-rates',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'反应速率与催化完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryEquilibriumFoundations(v){
    var registry={"CHEM-PRIN-0011": {"asset": "assets/diagrams/equilibrium-foundations-five-CHEM-PRIN-0011.svg", "width": 900, "height": 2980, "alt": "化学平衡基础完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0012": {"asset": "assets/diagrams/equilibrium-foundations-five-CHEM-PRIN-0012.svg", "width": 900, "height": 3300, "alt": "化学平衡基础完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0013": {"asset": "assets/diagrams/equilibrium-foundations-five-CHEM-PRIN-0013.svg", "width": 900, "height": 3150, "alt": "化学平衡基础完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0014": {"asset": "assets/diagrams/equilibrium-foundations-five-CHEM-PRIN-0014.svg", "width": 900, "height": 3550, "alt": "化学平衡基础完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0015": {"asset": "assets/diagrams/equilibrium-foundations-five-CHEM-PRIN-0015.svg", "width": 900, "height": 3560, "alt": "化学平衡基础完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-equilibrium-foundations' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-equilibrium-foundations',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'化学平衡基础完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryEquilibriumMeasures(v){
    var registry={"CHEM-PRIN-0018": {"asset": "assets/diagrams/equilibrium-measures-ionization-five-CHEM-PRIN-0018.svg", "width": 900, "height": 2920, "alt": "平衡量度与电离完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0019": {"asset": "assets/diagrams/equilibrium-measures-ionization-five-CHEM-PRIN-0019.svg", "width": 900, "height": 2540, "alt": "平衡量度与电离完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0020": {"asset": "assets/diagrams/equilibrium-measures-ionization-five-CHEM-PRIN-0020.svg", "width": 900, "height": 3450, "alt": "平衡量度与电离完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0021": {"asset": "assets/diagrams/equilibrium-measures-ionization-five-CHEM-PRIN-0021.svg", "width": 900, "height": 2890, "alt": "平衡量度与电离完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0022": {"asset": "assets/diagrams/equilibrium-measures-ionization-five-CHEM-PRIN-0022.svg", "width": 900, "height": 2740, "alt": "平衡量度与电离完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-equilibrium-measures' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-equilibrium-measures',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'平衡量度与电离完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // The accepted whole SVG is evidence only. Each resource contains exactly one
  // source group; captions, alt and fallback use only that same stage.
  function biologyFoundationsStage(v) {
    if (v.source !== 'biology-foundations-five-v1' || !/^BIO-CELL-000[1-5]$/.test(v.knowledge_id) || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-foundations-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'stage-e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-foundations-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryAcidHydrolysis(v){
    var registry={"CHEM-PRIN-0023": {"asset": "assets/diagrams/acid-hydrolysis-titration-five-CHEM-PRIN-0023.svg", "width": 900, "height": 2460, "alt": "酸碱、水解与滴定完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0025": {"asset": "assets/diagrams/acid-hydrolysis-titration-five-CHEM-PRIN-0025.svg", "width": 900, "height": 2520, "alt": "酸碱、水解与滴定完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0026": {"asset": "assets/diagrams/acid-hydrolysis-titration-five-CHEM-PRIN-0026.svg", "width": 900, "height": 2580, "alt": "酸碱、水解与滴定完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0027": {"asset": "assets/diagrams/acid-hydrolysis-titration-five-CHEM-PRIN-0027.svg", "width": 900, "height": 2480, "alt": "酸碱、水解与滴定完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0028": {"asset": "assets/diagrams/acid-hydrolysis-titration-five-CHEM-PRIN-0028.svg", "width": 900, "height": 2870, "alt": "酸碱、水解与滴定完整讲解图，含两道原题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-acid-hydrolysis' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-acid-hydrolysis',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'酸碱、水解与滴定完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  function biologyMoleculesStage(v) {
    if (v.source !== 'biology-molecules-membranes-five-v1' || ['BIO-CELL-0006','BIO-CELL-0007','BIO-CELL-0009','BIO-CELL-0010','BIO-CELL-0011'].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-molecules-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-molecules-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryBatch17(v){
    var registry={"CHEM-PRIN-0029": {"asset": "assets/diagrams/buffer-solubility-electrodes-five-CHEM-PRIN-0029.svg", "width": 900, "height": 1810, "alt": "共轭伙伴怎样承受有限的酸碱扰动完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0030": {"asset": "assets/diagrams/buffer-solubility-electrodes-five-CHEM-PRIN-0030.svg", "width": 900, "height": 1880, "alt": "溶解度怎样由物料和平衡共同决定完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0032": {"asset": "assets/diagrams/buffer-solubility-electrodes-five-CHEM-PRIN-0032.svg", "width": 900, "height": 2110, "alt": "自由离子怎样联系沉淀、转化和络合完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0033": {"asset": "assets/diagrams/buffer-solubility-electrodes-five-CHEM-PRIN-0033.svg", "width": 900, "height": 2350, "alt": "把电极界面与两条通路连成闭合电池完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0034": {"asset": "assets/diagrams/buffer-solubility-electrodes-five-CHEM-PRIN-0034.svg", "width": 900, "height": 2260, "alt": "介质补项后用原子、电荷和总式三次核验完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-batch17' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-batch17',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'本批课程完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryBatch18(v){
    var registry={"CHEM-PRIN-0035": {"asset": "assets/diagrams/electrochemistry-atomic-bridge-five-CHEM-PRIN-0035.svg", "width": 900, "height": 2760, "alt": "燃料电子当量：从碳终态到氧气需求完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0038": {"asset": "assets/diagrams/electrochemistry-atomic-bridge-five-CHEM-PRIN-0038.svg", "width": 900, "height": 2480, "alt": "充放电方向与活性材料比容量完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-PRIN-0039": {"asset": "assets/diagrams/electrochemistry-atomic-bridge-five-CHEM-PRIN-0039.svg", "width": 900, "height": 2690, "alt": "腐蚀与防护：让目标金属成为阴极完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0001": {"asset": "assets/diagrams/electrochemistry-atomic-bridge-five-CHEM-STRC-0001.svg", "width": 900, "height": 2800, "alt": "元素、核素与离子：分别记三种身份完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0002": {"asset": "assets/diagrams/electrochemistry-atomic-bridge-five-CHEM-STRC-0002.svg", "width": 900, "height": 2600, "alt": "同位素平均质量：先确定权重类型完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-batch18' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-batch18',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'本批课程完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryBatch19(v){
    var registry={"CHEM-STRC-0003": {"asset": "assets/diagrams/orbitals-config-spectra-periodicity-five-CHEM-STRC-0003.svg", "width": 900, "height": 1760, "alt": "电子层、亚层与轨道容量完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0004": {"asset": "assets/diagrams/orbitals-config-spectra-periodicity-five-CHEM-STRC-0004.svg", "width": 900, "height": 1760, "alt": "泡利限制与洪特基态分布完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0005": {"asset": "assets/diagrams/orbitals-config-spectra-periodicity-five-CHEM-STRC-0005.svg", "width": 900, "height": 1760, "alt": "铁铜离子的电子排布与计数完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0006": {"asset": "assets/diagrams/orbitals-config-spectra-periodicity-five-CHEM-STRC-0006.svg", "width": 900, "height": 1760, "alt": "光子能量、波长与离散跃迁完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0007": {"asset": "assets/diagrams/orbitals-config-spectra-periodicity-five-CHEM-STRC-0007.svg", "width": 900, "height": 1760, "alt": "电子排布与周期族位置完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-batch19' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-batch19',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'本批课程完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryBatch20(v){
    var registry={"CHEM-STRC-0008": {"asset": "assets/diagrams/radii-ionization-bonding-five-native-20261006-CHEM-STRC-0008.svg", "width": 900, "height": 1760, "alt": "可比半径与等电子离子完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0009": {"asset": "assets/diagrams/radii-ionization-bonding-five-native-20261006-CHEM-STRC-0009.svg", "width": 900, "height": 1760, "alt": "逐级电离跳跃与氮氧异常完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0010": {"asset": "assets/diagrams/radii-ionization-bonding-five-native-20261006-CHEM-STRC-0010.svg", "width": 900, "height": 1760, "alt": "键极性与整体分子偶极完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0011": {"asset": "assets/diagrams/radii-ionization-bonding-five-native-20261006-CHEM-STRC-0011.svg", "width": 900, "height": 1760, "alt": "逐键清点σ与π完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0013": {"asset": "assets/diagrams/radii-ionization-bonding-five-native-20261006-CHEM-STRC-0013.svg", "width": 900, "height": 1760, "alt": "电子域、杂化与原子构型完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-batch20' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-batch20',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'本批课程完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryBatch21(v){
    var registry={"CHEM-STRC-0014": {"asset": "assets/diagrams/polarity-hydrogen-coordination-five-native-20261006-CHEM-STRC-0014.svg", "width": 900, "height": 1760, "alt": "键偶极合成与分子对称性完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0015": {"asset": "assets/diagrams/polarity-hydrogen-coordination-five-native-20261006-CHEM-STRC-0015.svg", "width": 900, "height": 1760, "alt": "氢键供受体与分子内外联系完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0016": {"asset": "assets/diagrams/polarity-hydrogen-coordination-five-native-20261006-CHEM-STRC-0016.svg", "width": 900, "height": 1760, "alt": "分子间作用与溶解的边界完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0017": {"asset": "assets/diagrams/polarity-hydrogen-coordination-five-native-20261006-CHEM-STRC-0017.svg", "width": 900, "height": 1760, "alt": "配位原子计数与氧化数记账完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0018": {"asset": "assets/diagrams/polarity-hydrogen-coordination-five-native-20261006-CHEM-STRC-0018.svg", "width": 900, "height": 1760, "alt": "游离配体、结合计量与耦合平衡完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-batch21' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-batch21',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'本批课程完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryBatch22(v){
    var registry={"CHEM-STRC-0019": {"asset": "assets/diagrams/crystal-network-metals-five-native-20261006-CHEM-STRC-0019.svg", "width": 900, "height": 1760, "alt": "从粒子和连接判断晶体模型完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0020": {"asset": "assets/diagrams/crystal-network-metals-five-native-20261006-CHEM-STRC-0020.svg", "width": 900, "height": 1760, "alt": "离子晶格的载流子与静电线索完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0021": {"asset": "assets/diagrams/crystal-network-metals-five-native-20261006-CHEM-STRC-0021.svg", "width": 900, "height": 1760, "alt": "分子晶体相变时改变什么完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0022": {"asset": "assets/diagrams/crystal-network-metals-five-native-20261006-CHEM-STRC-0022.svg", "width": 900, "height": 1760, "alt": "网络结构的两端与单侧计数完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0023": {"asset": "assets/diagrams/crystal-network-metals-five-native-20261006-CHEM-STRC-0023.svg", "width": 900, "height": 1760, "alt": "金属与合金：分清载流和性能证据完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-batch22' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-batch22',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'本批课程完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  // Fixed accepted full explanation SVGs. Never used as question-preview figures.
  function chemistryBatch23(v){
    var registry={"CHEM-STRC-0024": {"asset": "assets/diagrams/unitcell-packing-materials-four-native-20261006-CHEM-STRC-0024.svg", "width": 900, "height": 2250, "alt": "晶胞共享、坐标与组成完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0025": {"asset": "assets/diagrams/unitcell-packing-materials-four-native-20261006-CHEM-STRC-0025.svg", "width": 900, "height": 2250, "alt": "立方晶胞接触方向与堆积率完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0027": {"asset": "assets/diagrams/unitcell-packing-materials-four-native-20261006-CHEM-STRC-0027.svg", "width": 900, "height": 2250, "alt": "空隙占位、组成与局部配位完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}, "CHEM-STRC-0028": {"asset": "assets/diagrams/unitcell-packing-materials-four-native-20261006-CHEM-STRC-0028.svg", "width": 900, "height": 2250, "alt": "结构与性质：把证据连成解释完整讲解图，含两题分析和结论；完整备用文字与图共同受保存门控。"}};
    if(v.source!=='fixed-accepted-chemistry-batch23' || !Object.prototype.hasOwnProperty.call(registry,v.knowledge_id))return null;
    var item=registry[v.knowledge_id];if(v.asset!==item.asset)return null;
    var img=h('img',{src:item.asset,alt:item.alt,width:item.width,height:item.height,style:{width:item.width+'px',minWidth:item.width+'px',maxWidth:'none',height:'auto',display:'block'}});
    return h('div.chemistry-batch23',[h('p.hint',{text:'完整讲解图包含两题分析与结论，保存接触记录后显示。窄屏可在图内左右滑动；图片失败时完整文字说明仍保留。'}),h('div',{role:'region',tabindex:0,'aria-label':'本批课程完整讲解图，窄屏可左右查看',style:{maxWidth:'100%',overflowX:'auto'}},[img])]);
  }

  function biologyOrganellesTransportStage(v) {
    if (v.source !== 'biology-organelles-transport-five-v1' || ["BIO-CELL-0012","BIO-CELL-0013","BIO-CELL-0014","BIO-CELL-0015","BIO-CELL-0017"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-organelles-transport-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-organelles-transport-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyEnzymesAtpRespirationStage(v) {
    if (v.source !== 'biology-enzymes-atp-respiration-five-v1' || ["BIO-CELL-0018","BIO-CELL-0019","BIO-CELL-0020","BIO-CELL-0016","BIO-CELL-0021"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-enzymes-atp-respiration-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-enzymes-atp-respiration-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyRespirationPhotosynthesisStage(v) {
    if (v.source !== 'biology-respiration-photosynthesis-five-v1' || ["BIO-CELL-0022","BIO-CELL-0023","BIO-CELL-0024","BIO-CELL-0025","BIO-CELL-0026"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-respiration-photosynthesis-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-respiration-photosynthesis-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyDynamicsCellCycleStage(v) {
    if (v.source !== 'biology-dynamics-cell-cycle-five-v1' || ["BIO-CELL-0027","BIO-CELL-0029","BIO-CELL-0030","BIO-CELL-0031","BIO-CELL-0032"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-dynamics-cell-cycle-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-dynamics-cell-cycle-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyDifferentiationFateStage(v) {
    if (v.source !== 'biology-differentiation-fate-four-v1' || ["BIO-CELL-0033","BIO-CELL-0034","BIO-CELL-0035","BIO-CELL-0036"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-differentiation-fate-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-differentiation-fate-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyMeiosisInheritanceStage(v) {
    if (v.source !== 'biology-meiosis-inheritance-five-v1' || ["BIO-GENE-0001","BIO-GENE-0003","BIO-GENE-0004","BIO-GENE-0005","BIO-GENE-0007"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-meiosis-inheritance-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-meiosis-inheritance-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyInteractionsPedigreesStage(v) {
    if (v.source !== 'biology-interactions-pedigrees-five-v1' || ["BIO-GENE-0008","BIO-GENE-0009","BIO-GENE-0010","BIO-GENE-0012","BIO-GENE-0013"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-interactions-pedigrees-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-interactions-pedigrees-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyGeneticsEvidenceStage(v) {
    if (v.source !== 'biology-genetics-evidence-five-v1' || ["BIO-GENE-0014","BIO-GENE-0015","BIO-GENE-0016","BIO-GENE-0017","BIO-GENE-0018"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-genetics-evidence-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-genetics-evidence-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyReplicationExpressionStage(v) {
    if (v.source !== 'biology-replication-expression-five-v1' || ["BIO-GENE-0019","BIO-GENE-0020","BIO-GENE-0021","BIO-GENE-0022","BIO-GENE-0023"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-replication-expression-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-replication-expression-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyRegulationVariationStage(v) {
    if (v.source !== 'biology-regulation-variation-five-v1' || ["BIO-GENE-0024","BIO-GENE-0025","BIO-GENE-0026","BIO-GENE-0027","BIO-GENE-0028"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-regulation-variation-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-regulation-variation-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyBreedingPopulationStage(v) {
    if (v.source !== 'biology-breeding-population-five-v1' || ["BIO-GENE-0029","BIO-GENE-0030","BIO-GENE-0031","BIO-GENE-0032","BIO-GENE-0033"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-breeding-population-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-breeding-population-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyEvolutionComplementationStage(v) {
    if (v.source !== 'biology-evolution-complementation-five-v1' || ["BIO-GENE-0034","BIO-GENE-0035","BIO-GENE-0036","BIO-GENE-0037","BIO-GENE-0038"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-evolution-complementation-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-evolution-complementation-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyHomeostasisNeuralStage(v) {
    if (v.source !== 'biology-homeostasis-neural-five-v1' || ["BIO-HOME-0001","BIO-HOME-0002","BIO-HOME-0003","BIO-HOME-0004","BIO-HOME-0005"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-homeostasis-neural-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-homeostasis-neural-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyNeuralHormonalStage(v) {
    if (v.source !== 'biology-neural-hormonal-five-v1' || ["BIO-HOME-0006","BIO-HOME-0007","BIO-HOME-0008","BIO-HOME-0009","BIO-HOME-0010"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-neural-hormonal-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-neural-hormonal-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyEndocrineHomeostasisStage(v) {
    if (v.source !== 'biology-endocrine-homeostasis-five-v1' || ["BIO-HOME-0011","BIO-HOME-0012","BIO-HOME-0013","BIO-HOME-0014","BIO-HOME-0015"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-endocrine-homeostasis-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-endocrine-homeostasis-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyImmunityStage(v) {
    if (v.source !== 'biology-immunity-five-v1' || ["BIO-HOME-0016","BIO-HOME-0017","BIO-HOME-0018","BIO-HOME-0019","BIO-HOME-0020"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-immunity-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-immunity-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyPlantSignalingStage(v) {
    if (v.source !== 'biology-plant-signaling-five-v1' || ["BIO-HOME-0021","BIO-HOME-0022","BIO-HOME-0023","BIO-HOME-0024","BIO-HOME-0025"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-plant-signaling-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-plant-signaling-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyPlantExperimentsEcologyStage(v) {
    if (v.source !== 'biology-plant-experiments-ecology-five-v1' || ["BIO-HOME-0026","BIO-HOME-0027","BIO-HOME-0028","BIO-ECO-0001","BIO-ECO-0002"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-plant-experiments-ecology-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-plant-experiments-ecology-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyPopulationCommunityStage(v) {
    if (v.source !== 'biology-population-community-five-v1' || ["BIO-ECO-0003","BIO-ECO-0004","BIO-ECO-0006","BIO-ECO-0007","BIO-ECO-0008"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-population-community-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-population-community-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }


  function biologySuccessionEnergyStage(v) {
    if (v.source !== 'biology-succession-energy-five-v1' || ["BIO-ECO-0009","BIO-ECO-0010","BIO-ECO-0011","BIO-ECO-0013","BIO-ECO-0014"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-succession-energy-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-succession-energy-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }



  function biologyCyclesStabilityStage(v) {
    if (v.source !== 'biology-cycles-stability-five-v1' || ["BIO-ECO-0015","BIO-ECO-0016","BIO-ECO-0017","BIO-ECO-0018","BIO-ECO-0019"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-cycles-stability-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-cycles-stability-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyConservationFermentationStage(v) {
    if (v.source !== 'biology-conservation-fermentation-five-v1' || ["BIO-ECO-0020","BIO-ECO-0021","BIO-ECO-0022","BIO-TECH-0001","BIO-TECH-0002"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-conservation-fermentation-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-conservation-fermentation-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyMicrobiologyEvidenceStage(v) {
    if (v.source !== 'biology-microbiology-evidence-five-v1' || ["BIO-TECH-0003","BIO-TECH-0004","BIO-TECH-0005","BIO-TECH-0006","BIO-TECH-0008"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-microbiology-evidence-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-microbiology-evidence-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyCellEngineeringStage(v) {
    if (v.source !== 'biology-cell-engineering-five-v1' || ["BIO-TECH-0009","BIO-TECH-0010","BIO-TECH-0011","BIO-TECH-0012","BIO-TECH-0013"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-cell-engineering-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-cell-engineering-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyEmbryosDnaToolsStage(v) {
    if (v.source !== 'biology-embryos-dna-tools-five-v1' || ["BIO-TECH-0014","BIO-TECH-0015","BIO-TECH-0016","BIO-TECH-0017","BIO-TECH-0018"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-embryos-dna-tools-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-embryos-dna-tools-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyExpressionVerificationStage(v) {
    if (v.source !== 'biology-expression-verification-five-v1' || ["BIO-TECH-0019","BIO-TECH-0021","BIO-TECH-0022","BIO-TECH-0023","BIO-TECH-0024"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-expression-verification-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-expression-verification-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyBiosafetyMicroscopyStage(v) {
    if (v.source !== 'biology-biosafety-microscopy-five-v1' || ["BIO-TECH-0025","BIO-TECH-0026","BIO-TECH-0027","BIO-TECH-0028","BIO-EXPT-0001"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-biosafety-microscopy-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-biosafety-microscopy-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyObservationControlsStage(v) {
    if (v.source !== 'biology-observation-controls-five-v1' || ["BIO-EXPT-0002","BIO-EXPT-0003","BIO-EXPT-0004","BIO-EXPT-0005","BIO-EXPT-0006"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-observation-controls-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-observation-controls-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyQuantitativeExperimentsStage(v) {
    if (v.source !== 'biology-quantitative-experiments-five-v1' || ["BIO-EXPT-0008","BIO-EXPT-0009","BIO-EXPT-0010","BIO-EXPT-0011","BIO-EXPT-0012"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-quantitative-experiments-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-quantitative-experiments-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  function biologyCalibrationEvidenceStage(v) {
    if (v.source !== 'biology-calibration-evidence-four-v1' || ["BIO-EXPT-0013","BIO-EXPT-0014","BIO-EXPT-0015","BIO-EXPT-0016"].indexOf(v.knowledge_id) < 0 || [0,1].indexOf(v.example_index) < 0 || ['question','analysis','conclusion'].indexOf(v.stage) < 0) return null;
    var expected = 'assets/diagrams/biology-calibration-evidence-' + v.knowledge_id + '-e' + (v.example_index + 1) + '-' + v.stage + '.svg';
    if (v.asset !== expected || v.source_stage !== 'e' + (v.example_index + 1) + '-' + v.stage) return null;
    var img = h('img', { src: expected, alt: v.title + '。' + v.description, width: 900, loading: 'eager', style: { display: 'block', width: '100%', minWidth: '0', maxWidth: '900px', height: 'auto' } });
    return h('figure.biology-calibration-evidence-stage', { 'data-biology-stage': v.stage, 'data-biology-example': String(v.example_index) }, [
      h('figcaption', { text: v.title }), h('p', { text: v.description, style: { whiteSpace: 'pre-wrap' } }),
      h('div', { role: 'region', tabindex: 0, 'aria-label': v.title + '，窄屏可左右查看', style: { maxWidth: '100%', overflowX: 'auto' } }, [img]),
      h('p.hint', { text: '原创教学示意；非显微照片，不按真实比例。图片无法加载时，上方本阶段文字仍可阅读。' })]);
  }

  // BEGIN GENERATED BIOLOGY VISUAL INVENTORY
  var biologyRegisteredVisuals = [{"kind":"biology-organelles-transport-stage","source":"biology-organelles-transport-five-v1"},{"kind":"biology-enzymes-atp-respiration-stage","source":"biology-enzymes-atp-respiration-five-v1"},{"kind":"biology-succession-energy-stage","source":"biology-succession-energy-five-v1"},{"kind":"biology-cycles-stability-stage","source":"biology-cycles-stability-five-v1"},{"kind":"biology-conservation-fermentation-stage","source":"biology-conservation-fermentation-five-v1"},{"kind":"biology-microbiology-evidence-stage","source":"biology-microbiology-evidence-five-v1"},{"kind":"biology-cell-engineering-stage","source":"biology-cell-engineering-five-v1"},{"kind":"biology-embryos-dna-tools-stage","source":"biology-embryos-dna-tools-five-v1"},{"kind":"biology-expression-verification-stage","source":"biology-expression-verification-five-v1"},{"kind":"biology-biosafety-microscopy-stage","source":"biology-biosafety-microscopy-five-v1"},{"kind":"biology-observation-controls-stage","source":"biology-observation-controls-five-v1"},{"kind":"biology-quantitative-experiments-stage","source":"biology-quantitative-experiments-five-v1"},{"kind":"biology-calibration-evidence-stage","source":"biology-calibration-evidence-four-v1"}];
  // END GENERATED BIOLOGY VISUAL INVENTORY
  global.TeachingDiagrams={render:function(v){if(!v)return null;if(biologyRegisteredVisuals.some(function(p){return p.kind===v.kind||p.source===v.source;})&&(!global.ContentPackages||typeof ContentPackages.biologyVisualValid!=='function'||!ContentPackages.biologyVisualValid(v)))return null;if(v.kind==='biology-succession-energy-stage')return biologySuccessionEnergyStage(v);if(v.kind==='biology-cycles-stability-stage')return biologyCyclesStabilityStage(v);if(v.kind==='biology-conservation-fermentation-stage')return biologyConservationFermentationStage(v);if(v.kind==='biology-microbiology-evidence-stage')return biologyMicrobiologyEvidenceStage(v);if(v.kind==='biology-cell-engineering-stage')return biologyCellEngineeringStage(v);if(v.kind==='biology-embryos-dna-tools-stage')return biologyEmbryosDnaToolsStage(v);if(v.kind==='biology-expression-verification-stage')return biologyExpressionVerificationStage(v);if(v.kind==='biology-biosafety-microscopy-stage')return biologyBiosafetyMicroscopyStage(v);if(v.kind==='biology-observation-controls-stage')return biologyObservationControlsStage(v);if(v.kind==='biology-quantitative-experiments-stage')return biologyQuantitativeExperimentsStage(v);if(v.kind==='biology-calibration-evidence-stage')return biologyCalibrationEvidenceStage(v);if(v.kind==='biology-population-community-stage')return biologyPopulationCommunityStage(v);if(v.kind==='biology-plant-experiments-ecology-stage')return biologyPlantExperimentsEcologyStage(v);if(v.kind==='biology-plant-signaling-stage')return biologyPlantSignalingStage(v);if(v.kind==='biology-immunity-stage')return biologyImmunityStage(v);if(v.kind==='biology-endocrine-homeostasis-stage')return biologyEndocrineHomeostasisStage(v);if(v.kind==='biology-neural-hormonal-stage')return biologyNeuralHormonalStage(v);if(v.kind==='biology-homeostasis-neural-stage')return biologyHomeostasisNeuralStage(v);if(v.kind==='biology-evolution-complementation-stage')return biologyEvolutionComplementationStage(v);if(v.kind==='biology-breeding-population-stage')return biologyBreedingPopulationStage(v);if(v.kind==='biology-regulation-variation-stage')return biologyRegulationVariationStage(v);if(v.kind==='biology-replication-expression-stage')return biologyReplicationExpressionStage(v);if(v.kind==='biology-genetics-evidence-stage')return biologyGeneticsEvidenceStage(v);if(v.kind==='biology-interactions-pedigrees-stage')return biologyInteractionsPedigreesStage(v);if(v.kind==='biology-meiosis-inheritance-stage')return biologyMeiosisInheritanceStage(v);if(v.kind==='biology-differentiation-fate-stage')return biologyDifferentiationFateStage(v);if(v.kind==='biology-dynamics-cell-cycle-stage')return biologyDynamicsCellCycleStage(v);if(v.kind==='biology-respiration-photosynthesis-stage')return biologyRespirationPhotosynthesisStage(v);if(v.kind==='biology-enzymes-atp-respiration-stage')return biologyEnzymesAtpRespirationStage(v);if(v.kind==='biology-organelles-transport-stage')return biologyOrganellesTransportStage(v);if(v.kind==='biology-molecules-stage')return biologyMoleculesStage(v);if(v.kind==='biology-foundations-stage')return biologyFoundationsStage(v);if(v.kind==='physics-foundations-four')return physicsFoundationsFour(v);if(v.kind==='chemistry-batch17')return chemistryBatch17(v);if(v.kind==='chemistry-batch18')return chemistryBatch18(v);if(v.kind==='chemistry-batch19')return chemistryBatch19(v);if(v.kind==='chemistry-batch20')return chemistryBatch20(v);if(v.kind==='chemistry-batch21')return chemistryBatch21(v);if(v.kind==='chemistry-batch22')return chemistryBatch22(v);if(v.kind==='chemistry-batch23')return chemistryBatch23(v);if(v.kind==='chemistry-acid-hydrolysis')return chemistryAcidHydrolysis(v);if(v.kind==='chemistry-equilibrium-measures')return chemistryEquilibriumMeasures(v);if(v.kind==='chemistry-equilibrium-foundations')return chemistryEquilibriumFoundations(v);if(v.kind==='chemistry-reaction-rates')return chemistryReactionRates(v);if(v.kind==='chemistry-reaction-energy')return chemistryReactionEnergy(v);if(v.kind==='chemistry-silica-carbon-metallurgy')return chemistrySilicaCarbonMetallurgy(v);if(v.kind==='chemistry-ammonia-nitric-silicon')return chemistryAmmoniaNitricSilicon(v);if(v.kind==='chemistry-sulfur-nitrogen')return chemistrySulfurNitrogen(v);if(v.kind==='chemistry-halogens-sulfur')return chemistryHalogensSulfur(v);if(v.kind==='chemistry-iron-copper')return chemistryIronCopper(v);if(v.kind==='chemistry-carbonate-aluminium')return chemistryCarbonateAluminium(v);if(v.kind==='chemistry-composition-sodium')return chemistryCompositionSodium(v);if(v.kind==='chemistry-conservation-redox')return chemistryConservationRedox(v);if(v.kind==='chemistry-solution-ionic')return chemistrySolutionIonic(v);if(v.kind==='chemistry-molar-concentration')return chemistryMolarConcentration(v);if(v.kind==='chemistry-matter-particles')return chemistryMatterParticles(v);if(v.kind==='chemistry-process')return chemistryProcess(v);if(v.kind==='chemistry-ten')return chemistryTen(v);if(v.kind==='experiment-eleven')return experimentEleven(v);if(v.kind==='organic-synthesis-separation-five')return organicSynthesisSeparationFive(v);if(v.kind==='organic-ester-polymers-three')return organicEsterPolymersThree(v);if(v.kind==='organic-accepted-batch')return organicAcceptedBatch(v);if(v.kind==='organic-functional-reactions')return organicFunctionalReactions(v);if(v.kind==='organic-structure-evidence')return organicStructureEvidence(v);if(v.kind==='ester-hydrolysis-structure')return esterHydrolysisStructure(v);if(v.kind==='sequence-discrete-representations')return sequenceDiscreteRepresentations(v);if(v.kind==='spring-force-length')return springForceLength(v);if(v.kind==='weighted-geometric-cancellation')return weightedGeometricCancellation(v);if(v.kind==='finite-geometric-cancellation')return finiteGeometricCancellation(v);if(v.kind==='solution-preparation-ledger')return solutionPreparationLedger(v);if(v.kind==='biology-experimental-units')return biologyExperimentalUnits(v);if(v.kind==='sensor-divider-control')return sensorDividerControl(v);if(v.kind==='relative-future-timeline')return relativeFutureTimeline(v);if(v.kind==='bisection-workflow')return bisectionWorkflow(v);if(v.kind==='set-venn-regions')return setVennRegions(v);if(v.kind==='nucleic-chemical-connections')return nucleicChemicalConnections(v);if(v.kind==='conic-line-intersections')return conicIntersections(v);if(v.kind==='linkage-phase-products')return linkagePhaseProducts(v);return null;}};
})(window);
