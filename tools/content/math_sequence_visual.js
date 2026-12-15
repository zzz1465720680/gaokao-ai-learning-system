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
