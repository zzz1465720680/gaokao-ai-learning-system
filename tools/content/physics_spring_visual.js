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
