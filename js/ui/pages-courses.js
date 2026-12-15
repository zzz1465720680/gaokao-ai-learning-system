/* Local learning pages: concrete content, hidden solutions and persistent trial evidence. */
(function(global){
 'use strict';
 var C=global.CourseContent;if(!C)return;var D=C.data,h=UI.h,Pages=global.Pages;
 var names={grammar:'语法基础',filling:'语法填空',cloze:'完形填空',reading:'阅读理解',writing:'写作',vocabulary:'词汇与搭配',listening:'听力',strategy:'学习与考试策略',comprehensive:'综合训练',gapfill:'七选五',continuation:'读后续写'};
 function btn(s,fn,primary){return h('button.btn'+(primary?'.primary':''),{text:s,onclick:fn});}
 function para(s,cls){return h('p'+(cls?'.'+cls:''),{text:s,style:{whiteSpace:'pre-wrap'}});}
 function detail(s,children){return h('details.course-detail',[h('summary',{text:s}),h('div',children)]);}
 function text(x){if(typeof x==='string')return x;if(Array.isArray(x))return x.map(text).join('\n');if(x && typeof x==='object')return Object.keys(x).map(function(k){return k+'：'+text(x[k]);}).join('\n');return x==null?'':String(x);}
 function notify(r){if(!r || !r.ok){UI.toast(r && (r.reason || r.error) || '操作失败',6000);return false;}return true;}
 function bindMaterialPanel(panel,record,beforeShow){return ReferencePanels.bind(panel,record,{beforeShow:beforeShow});}
 function materialEvidence(id,mid,onHint){
   if(/^DAY:/.test(id || ''))return Store.transaction(function(){var review=C.materialReview(mid);if(!review.ok)return review;if(!onHint || onHint()===false)return {ok:false,reason:'每日材料的学习位置已变化'};return review.mapped?C.exposeMaterial('M:'+mid,mid):{ok:true};});
   var key=/^(K:|M:)/.test(id || '')?id:'M:'+mid;
   var result=C.exposeMaterial(key,mid);
   if(!result.ok)return result;
   if(onHint && onHint()===false)return {ok:false,reason:'当前学习位置的参考记录未保存'};
   return result;
 }
 function revisionNote(q,response){
   var update=C.revisionInfo(q,response);if(!update)return null;
   var explanation=update.acceptsPreviousAnswer?'这条记录中的答案，在当前版本中也可以接受。原作答和当时判定仍保留，便于回看。':'这里保留你当时的作答与判定；复习时可以对照更新后的说明。';
   var fingerprint=JSON.stringify(update.question);
   function current(){var latest=C.revisionInfo(q,response);return latest && JSON.stringify(latest.question)===fingerprint;}
   var panel=detail('查看更新后的参考与理由',[para(explanation),update.note?para('修订说明：'+update.note):null,update.contextRevision?para('材料也有修订：'+update.contextRevision.correction_note+'\n原片段：'+update.contextRevision.previous_fragment+'\n更新后：'+update.contextRevision.replacement_fragment):null,para('当前参考：'+update.answer),para(update.explain)]);
   bindMaterialPanel(panel,function(){if(!current())return {ok:false,reason:'修订内容已变化，请重新进入'};return C.exposeQuestion('K:'+(update.question.knowledge_id || update.question.primary_knowledge_id),update.question.id || update.question.question_id);},current);
   return h('div.teaching-callout.caution.course-revision-note',[h('strong',{text:'这道题的答案说明已更新'}),
     para('当时记录保持原样。展开后可对照当前版本的参考与理由。'),
     panel]);
 }

 function open(id){if(global.Subjects)Subjects.select('english');Store.get().ui.contentContext=id;Store.save();App.go('courseStudy');}
 function audio(m,id,onHint){
   var status=para('合成英音练习 · 可重复播放；不是高考真题录音。','hint');
   var a=h('audio',{controls:true,preload:'none',src:m.audio,'aria-label':m.title,style:{width:'100%',maxWidth:'640px'}});
   var event=function(k){C.audioEvent(id,m.id,k);var s=C.audioState(id,m.id);status.textContent='本学习位置已播放 '+(s.plays || 0)+' 次，完整播放 '+(s.ended || 0)+' 次。合成语音，仅作练习。';};
   a.addEventListener('play',function(){event('play');});a.addEventListener('ended',function(){event('ended');});
   a.addEventListener('error',function(){status.textContent='音频未能加载。请确认完整解压后 assets/audio 文件夹存在；文字稿可阅读，但不计作听力完成。';status.setAttribute('role','alert');});
   var transcript=detail('播放并作答后，再展开文字稿',[para(m.transcript || '')]);
   transcript.addEventListener('toggle',function(){if(transcript.open && onHint)onHint();});
   var speeds=h('select',{'aria-label':'播放速度',onchange:function(e){a.playbackRate=Number(e.target.value);}},[.85,1,1.15].map(function(x){return h('option',{value:String(x),selected:x===1,text:x+' 倍速'});}));
   return h('section.course-audio',[h('h3',{text:m.title}),a,h('label',[h('span',{text:'速度　'}),speeds]),status,transcript]);
 }
 function content(c,id,onHint){
   if(c.type==='audio'){var m=D.materials[c.material_id] || c;return audio(m,id || 'DAILY',onHint);}
   if(c.type==='reference'){
     // Only CW-09 opts into lazy material text; preserve other reference/history flows.
     var lazy=c.material_id==='CW-09',el=detail(c.title || '参考内容',lazy?[]:[para(c.body || '')]);
     var material=c.material_id && D.materials[c.material_id],fingerprint=material?JSON.stringify(material):'';
     var mapped=c.material_id && C.materialReview(c.material_id),reviewSignature=JSON.stringify(mapped);
     function current(){if(mapped && (mapped.mapped || !mapped.ok)){var live=C.materialReview(c.material_id);if(!live.ok || JSON.stringify(live)!==reviewSignature)return false;}return onHint && onHint.current?onHint.current():!material || JSON.stringify(D.materials[c.material_id])===fingerprint;}
     return bindMaterialPanel(el,function(){
       if(!current())return {ok:false,reason:'参考材料已变化，请重新进入'};
       if(c.material_id)return materialEvidence(id,c.material_id,onHint);
       return Store.transaction(function(){if(onHint && onHint()===false)return {ok:false,reason:'参考使用记录未保存'};return {ok:true};});
     },function(){
       if(!current())return false;
       if(lazy){var body=el.children[1];UI.clear(body);body.appendChild(para(c.body || ''));}
       return true;
     });
   }
   if(c.type==='example')return h('div.course-example',[para(c.en,'course-english'),para(c.zh),c.analysis?h('div.teaching-callout',[h('span.keypoint-label',{text:'例句分析'}),para(c.analysis)]):null]);
   if(c.items)return h('section',[c.title?h('h3',{text:c.title}):null,h('ul',(c.items || []).filter(Boolean).map(function(x){return h('li',{text:text(x)});}))]);
   return h('section.course-prose',[c.title?h('h3',{text:c.title}):null,para(c.body || c.text || '')]);
 }
 function material(m,id,hideModel){return h('div',C.materialContent(m).filter(function(c){return !hideModel || c.type!=='reference';}).map(function(c){return content(c,id);}));}
 function practice(id,q,index){
   var c=C.context(id),r=c.responses[q.id],v=c.drafts[q.id] || '',seen=C.exposed(q.id),input;
   var round=c.round,fingerprint=JSON.stringify(LearningEvidence.exposureSnapshot(q));
   var save=function(x){v=x;C.context(id).drafts[q.id]=x;Store.save();};
   if(q.type==='mcq')input=h('fieldset.course-options',[h('legend',{text:'请选择一项'})].concat(q.options.map(function(opt,i){var key=q.option_ids[i];return h('label.answer-option',[h('input',{type:'radio',name:id+':'+q.id,value:key,checked:(r?r.value:v)===key,disabled:!!r,onchange:function(){save(key);}}),h('span',{text:key+' · '+opt})]);})));
   else {input=h('textarea',{rows:q.type==='open'?7:2,'aria-label':'第 '+index+' 题答案',placeholder:q.type==='open'?'独立写出依据或正文；提交后对照评价维度，不自动评分。':'填写答案（不含题号）',disabled:!!r});input.value=r?r.value:v;input.addEventListener('input',function(){save(input.value);});}
   var result;
   if(r){
     var old=C.revisionInfo(q,r),label=r.correct===null?'已提交 · 开放题未自动评分，可自行对照参考':r.correct?'本题答对 · 仅计练习':'本题需巩固 · 已进入错题与复习队列';
     result=detail('作答结果与参考',[h('strong',{text:(old?'当时记录：':'')+label}),detail('查看参考答案和解析',[para('参考：'+C.answerLabel(q)),para(q.explain || ''),q.rubric?h('ul',q.rubric.map(function(s){return h('li',{text:s});})):null]),revisionNote(q,r)]);
     result.open=true;
     function current(){var latest=C.context(id),response=latest.responses[q.id],live=C.questions(id).find(function(x){return x.id===q.id;});return latest.round===round && response && response.value===r.value && response.at===r.at && live && JSON.stringify(LearningEvidence.exposureSnapshot(live))===fingerprint;}
     bindMaterialPanel(result,function(){if(!current())return {ok:false,reason:'作答记录已变化，请重新进入'};return C.exposeQuestion('K:'+q.knowledge_id,q.id);},current);
   }else {result=btn('提交第 '+index+' 题',function(){if(notify(C.submit(id,q.id,v)))App.rerender();},true);if(q.type==='mcq'){result.setAttribute('data-k7-submit','mcq');result.setAttribute('title','提交本题（可按 K7 / Alt+Enter 快速提交）');}}
   return h('section.course-question',{'data-question-id':q.id},[para('第 '+index+' 题 · '+(q.type==='mcq'?'选择':q.type==='fill'?'填空':'开放输出')+' · '+(seen?'已接触／复习':'本地原创练习')+' · '+q.id,'hint'),para(q.prompt,'course-prompt'),input,result]);
 }
 Pages.courses={title:'课程内容',sub:'讲解、例题、完整材料与作答记录，都在这里。',render:function(){
   var s=Store.get(),tab=s.ui.contentTab || 'lessons',filter=s.ui.contentModule || '',search=s.ui.contentSearch || '';
   var done=Object.keys((s.contentLearning || {}).contexts || {}).filter(function(k){return k.indexOf('K:')===0 && s.contentLearning.contexts[k].completedAt;}).length;
   var results=h('div.course-grid'),stats=para('','hint'),searchbox=h('input',{type:'search',placeholder:'搜索知识点、题型或标题','aria-label':'搜索课程'});searchbox.value=search;
   var select=h('select',{'aria-label':'筛选课程模块'},[h('option',{value:'',text:'全部模块'})].concat(Object.keys(names).map(function(k){return h('option',{value:k,text:names[k],selected:filter===k});})));
   function draw(){UI.clear(results);var list=tab==='lessons'?D.lessons:Object.values(D.materials);var q=searchbox.value.trim().toLowerCase(),f=select.value;list=list.filter(function(x){return (!f || (x.module || x.type)===f) && (!q || [x.id,x.title,names[x.module || x.type],x.what || ''].join(' ').toLowerCase().indexOf(q)>=0);});stats.textContent='显示 '+list.length+' 项 · 点击后直接学习，不需要生成或调用 API。';
     list.forEach(function(x){var id=(tab==='lessons'?'K:':'M:')+x.id,c=(s.contentLearning || {}).contexts && s.contentLearning.contexts[id],n=x.question_ids.length;var isV4=tab==='lessons' && global.Subjects && (typeof Subjects.isV4==='function'?Subjects.isV4('english',x.id):(typeof Subjects.practiceVersion==='function' && Subjects.practiceVersion('english',x.id)==='v4'));UI.append(results,h('article.course-tile',[h('p.course-eyebrow',isV4?[(names[x.module || x.type] || x.module || x.type)+' / '+x.id+' ',h('span.v4-mark',{text:'V4',title:'V4 新标课程'})]:{text:(names[x.module || x.type] || x.module || x.type)+' / '+x.id}),h('h3',{text:x.title}),para(tab==='lessons'?x.what.slice(0,98):(x.type==='listening'?'可离线播放 · '+Math.ceil(x.audio_meta.duration_seconds)+' 秒 · 隐藏文字稿':x.type==='writing' || x.type==='continuation'?'完整题干、写作支架、参考范文与评价维度':'完整篇章 · '+x.word_count+' 词 · 附逐题解析')),h('div.course-tile-foot',[h('span',{text:n+' 道练习'+(c && c.completedAt?' · 已完成':c && Object.keys(c.responses || {}).length?' · 学习中':'')}),btn(c && c.completedAt?'回看与复习':'开始学习',function(){open(id);},true)])]));});
     if(!list.length)UI.append(results,para('没有匹配项，请更换筛选条件。'));}
   searchbox.addEventListener('input',function(){s.ui.contentSearch=searchbox.value;Store.save();draw();});select.addEventListener('change',function(){s.ui.contentModule=select.value;Store.save();draw();});draw();
   return h('div.course-page',[
     h('section.course-hero',[h('p.course-eyebrow',{text:'LOCAL COURSE LIBRARY'}),h('h2',{text:'从“学什么”到真正开始学'}),para('242 个知识点课程已接入本地讲解和练习。读规则、看例句、独立作答，再对照解析；不再只有任务标题。'),h('div.course-metrics',[h('div',[h('strong',{text:'242'}),h('span',{text:'知识点课程'})]),h('div',[h('strong',{text:'518'}),h('span',{text:'新增原创题'})]),h('div',[h('strong',{text:'40'}),h('span',{text:'离线音频'})]),h('div',[h('strong',{text:String(done)}),h('span',{text:'已完成学习'})])])]),
     para('保留原有知识库并补充练习；原创内容与合成音频未经过独立人工审校。开放题只记录提交，不自动给高考分数。','hint'),
     h('div.course-toolbar',[btn('知识点课程',function(){s.ui.contentTab='lessons';s.ui.contentModule='';Store.save();App.rerender();},tab==='lessons'),btn('完整篇章与听力',function(){s.ui.contentTab='materials';s.ui.contentModule='';Store.save();App.rerender();},tab==='materials'),searchbox,select]),stats,results]);
 }};
 Pages.courseStudy={title:function(){var id=Store.get().ui.contentContext || 'K:GRAM-0001',obj=id.indexOf('K:')===0?C.lesson(id.slice(2)):D.materials[id.slice(2)];return obj?obj.title:'课程学习';},sub:'先理解，再作答；已提交答案与草稿自动保存。',render:function(){
   var id=Store.get().ui.contentContext || 'K:GRAM-0001',isLesson=id.indexOf('K:')===0,obj=isLesson?C.lesson(id.slice(2)):D.materials[id.slice(2)];if(!obj)return UI.card('课程不存在',null,[btn('返回课程内容',function(){App.go('courses');})]);
   var c=C.context(id),qs=C.questions(id),mats=C.materials(id),submitted=qs.filter(function(q){return !!c.responses[q.id];}).length;
   var onHint=function(){c.hintUsed=true;Store.save();};
   var lessonBody=isLesson?h('div',[UI.card('01 · 学习目标与方法',null,[para(obj.practice_goal),h('ul',obj.objectives.map(function(x){return h('li',{text:text(x)});})),obj.prerequisites.length?para('建议先学：'+obj.prerequisites.map(function(k){var l=C.lesson(k);return l?l.title:k;}).join('、'),'hint'):null]),UI.card('02 · 讲解与例题',null,C.lessonContent(obj).map(function(x){return content(x,id,onHint);})),obj.comparisons.length?detail('与相似用法比较',[para(text(obj.comparisons))]):null]):UI.card('01 · 完整材料',null,[material(obj,id,true)]);
   var contextSection=isLesson && mats.length?UI.card('03 · 本课题目所需材料',null,mats.map(function(m){return material(m,id,true);})):null;
   var check=h('input',{type:'checkbox',checked:c.readDone,onchange:function(e){C.context(id).readDone=e.target.checked;Store.save();}});
   var reflection=h('textarea',{rows:4,'aria-label':'本课复盘',placeholder:isLesson?obj.reflection_prompt:'选择一题写出判断依据，再记录一个下次需要核对的点（至少10字）。'});reflection.value=c.reflection;reflection.addEventListener('input',function(){C.context(id).reflection=reflection.value;Store.save();});
   var body=[h('div.course-toolbar',[btn('← 返回课程内容',function(){App.go('courses');}),para((names[obj.module || obj.type] || '')+' · '+obj.id+' · 第 '+c.round+' 轮','hint')]),UI.card('本次学习',null,[para(submitted+' / '+qs.length+' 题已提交'+(c.completedAt?' · 学习输出已完成':'')+'。已做过的题按复习看待，不冒充独立测评。'),h('progress',{value:submitted,max:Math.max(1,qs.length),'aria-label':'作答进度',style:{width:'100%'}})]),lessonBody,contextSection,h('label.course-read',[check,h('span',{text:'我已阅读讲解／完整材料，准备独立作答。'})]),UI.card('独立练习 · 提交后查看答案',null,qs.map(function(q,i){return practice(id,q,i+1);})),
     UI.card('复盘与完成',null,[reflection,para('客观题可即时核对；开放题显示“待评价”。课程学习完成不等于正式掌握达标。','hint'),btn(c.completedAt?'再次确认学习输出':'提交本课学习输出',function(){if(notify(C.finish(id))){UI.toast('本课学习输出已记录；请留意页面底部的保存状态。',4500);App.rerender();}},true),c.completedAt?btn('新开一轮复习（保留历史）',function(){UI.modal('新一轮复习',h('div',[para('本轮作答会完整保留在历史记录中，新一轮从空白答案开始。原有错题与学习记录不会删除。'),btn('确认开始复习',function(){if(notify(C.retry(id))){UI.closeModal();App.rerender();}},true)]));}):null]),
     detail('历史学习轮次（不删除原始作答）',[para(c.history.length?c.history.map(function(x){return '第 '+x.round+' 轮：'+Object.keys(x.responses || {}).length+' 道已提交；复盘：'+(x.reflection || '未填写');}).join('\n'):'当前是第一轮。')])];
   if(!isLesson && obj.model)body.splice(body.length-2,0,content({type:'reference',material_id:obj.id,title:submitted===qs.length?'参考范文与自评':'参考范文（查看后按已接触记录）',body:obj.model+'\n'+text(obj.rubric || [])},id));
   if(isLesson && obj.extension_material_ids.length)body.push(UI.card('接着做完整篇章',null,obj.extension_material_ids.map(function(mid){var m=D.materials[mid];return m?btn(m.title,function(){open('M:'+mid);}):null;})));
   return h('div.course-study',body);
 }};
 global.CourseUI={open:open,content:content,audio:audio,revisionNote:revisionNote,bindMaterialPanel:bindMaterialPanel};
})(window);
