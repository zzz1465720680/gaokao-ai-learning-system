(function(global) {
  'use strict';
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function fromBank(q) {
    var keys=Object.keys(q.options || {});
    var out={id:q.question_id,question_id:q.question_id,version:q.version,
      family_id:q.family_id || q.duplicate_group || q.question_id,material_id:q.material_id || '',
      content_hash:q.content_hash,primary_knowledge_id:q.primary_knowledge_id,knowledge_id:q.primary_knowledge_id,
      word_id:q.word_id || '',
      type:q.question_type==='MCQ'?'mcq':q.question_type==='FILL'?'fill':'open',
      prompt:q.stem,options:keys.map(function(k) {return k+' · '+q.options[k];}),
      option_ids:keys,answer_id:q.correct_answer,
      answer:q.question_type==='MCQ'?q.correct_answer:q.correct_answer,
      accepted:q.accepted_answers || [],answer_rules:q.answer_rules || {},rubric:q.rubric || [],
      explain:q.explanation+'\n'+Object.keys(q.option_explanations || {}).map(function(k) {return k+': '+q.option_explanations[k];}).join('\n'),
      source:q.source_type+':'+q.source_ref,verification_status:q.verification_status,
      review:q.review || null,purpose:q.purpose};
    if(q.correction_note)out.correction_note=q.correction_note;
    if(q.candidate_notice)out.candidate_notice=q.candidate_notice;
    if(q.candidate_review)out.candidate_review=clone(q.candidate_review);
    if(q.foundation_condition_revisions)out.foundation_condition_revisions=clone(q.foundation_condition_revisions);
    if(q.foundation_condition_version)out.foundation_condition_version=q.foundation_condition_version;
    return out;
  }
  function makeStep(t,n,title,content,questions,type,minutes) {
    return {step_id:t.task_id+'-S'+n,title:title,instruction:title,step_type:type,
      content:content || [],questions:questions || [],tier:'core',status:'READY',
      response:null,estimated_minutes:minutes,completion_condition:questions && questions.length ? 'all_questions_answered':'read'};
  }
  function buildTask(day,block,source,index,exclude,families) {
    var c=clone((global.TASK_CONTRACTS || {})[source.id] || {});
    var t=Object.assign(c,{task_id:'TASK-D'+String(day.day).padStart(3,'0')+'-'+String(index+1).padStart(2,'0'),
      source_task_id:source.id,title:source.text,block:block.name,block_kind:block.kind,
      task_type:c.task_type || 'external',task_type_cn:'学习任务',knowledge_ids:c.knowledge_ids || [],
      estimated_minutes:source.minutes,core_minutes:0,status:'NOT_STARTED',readiness:'BLOCKED',steps:[],
      lesson_version:'2.0',date:day.date,actual_seconds:0});
    if(c.generation_method==='explicit_word_rows' || c.generation_method==='due_word_review' || c.generation_method==='vocab_probe') {
      var byWord={};(global.WORD_LIST && WORD_LIST.words || []).forEach(function(w){byWord[w.word_id]=w;});
      (global.WORD_LIST_3500 && WORD_LIST_3500.words || []).forEach(function(w){byWord[w.word_id]=w;});
      var isReview=c.generation_method==='due_word_review';
      if(c.generation_method==='vocab_probe'){
        var probePool=(global.WORD_LIST_3500 && WORD_LIST_3500.words || []).filter(function(w){return !Store.get().wordState[w.word_id];});
        var probeCount=Math.min(c.max_probe_count||80,Math.floor(t.estimated_minutes/0.5));
        t.word_ids=probePool.slice(0,probeCount).map(function(w){return w.word_id;});
        if(!t.word_ids.length){t.gap_reason='3500 词库词条均已作答过，本项无需再抽样；不会重复凑数。';return t;}
        var pcount=t.word_ids.length;
        var pqs=t.word_ids.map(function(id){var w=byWord[id];return {
          question_id:'Q-'+id+'-PROBE-v1',word_id:id,knowledge_ids:[],version:'1',family_id:id,
          material_id:'WORDLIST-GAOKAO3500',question_type:'FILL',purpose:'DIAGNOSTIC',difficulty:2,
          stem:'词库释义：'+w.meaning+'。写出对应的英语单词。',
          correct_answer:w.headword,accepted_answers:[w.headword],
          explanation:w.headword+' — '+w.meaning+'；来源：'+(w.source_label||w.source_file),
          source_type:'PUBLIC_WORD_BOOK',source_ref:'gaokao3500:'+w.word_id,verification_status:'STRUCTURE_OK'
        };});
        QuestionEngine.registerCandidates(pqs);
        var probed=QuestionEngine.pick({wordIds:t.word_ids,includeIds:pqs.map(function(q){return q.question_id;}),count:pcount,allowTrial:true});
        var pchosen={};probed.forEach(function(q){pchosen[q.word_id]=q;});
        if(probed.length!==pcount){t.gap_reason='抽样词条不足 '+pcount+'，暂停发布';return t;}
        t.steps=t.word_ids.map(function(id,i){var w=byWord[id],st=makeStep(t,i+1,'词条 '+(i+1)+' / '+pcount,
          [{type:'text',title:w.headword,body:w.meaning+(w.phonetic_us?('\n音标：/'+w.phonetic_us+'/'):'')},
           {type:'text',body:'来源：'+(w.source_label||w.source_file)}],
          [Object.assign(fromBank(pchosen[id]),{purpose:'DIAGNOSTIC'})],'recall',0.5);st.word_id=id;return st;});
        t.core_minutes=pcount*0.5;t.unallocated_minutes=Math.max(0,t.estimated_minutes-t.core_minutes);
        t.question_ids=pqs.map(function(q){return q.question_id;});t.required_steps=t.steps.map(function(st){return st.step_id;});
        t.readiness='TRIAL_READY';
        t.gap_reason='3500 核心词抽样复现可试用（本轮 '+pcount+' 条，取未作答过的词条）；700 表词条已全部排入新词计划，为不破坏「新词未曝光」约束，抽样仅取自 3500 词库；词义复现不是标准词汇量测评，未经独立审校。';
        return t;
      }
      if(isReview){
        t.word_ids=Object.keys(Store.get().wordState).filter(function(id){var r=Store.get().wordState[id];return byWord[id] && r.due_date<=day.date;})
          .sort(function(a,b){var x=Store.get().wordState[a],y=Store.get().wordState[b];return Number(x.correct)-Number(y.correct) || x.due_date.localeCompare(y.due_date) || a.localeCompare(b);})
          .slice(0,Math.min(c.max_word_count,Math.floor(t.estimated_minutes/0.5)));
        if(!t.word_ids.length){t.gap_reason='没有到期词条，本项无需学习；不会用重复题凑足 80 条。';return t;}
        t.title='到期词汇复习 '+t.word_ids.length+' 条（错词优先，原计划上限 80）';
      }else if(t.word_ids.length!==c.required_word_count){t.gap_reason=c.gap_reason;return t;}
      var previouslySeen=t.word_ids.filter(function(id){return Store.get().wordState[id];});
      if(!isReview && previouslySeen.length){t.gap_reason='本组有 '+previouslySeen.length+' 条已有作答记录，不能再冒充新词；请使用到期复习。';return t;}
      var count=t.word_ids.length;
      var qs=t.word_ids.map(function(id){var w=byWord[id];return {
        question_id:'Q-'+id+'-RECALL-v1',word_id:id,knowledge_ids:[],version:'1',family_id:id,
        material_id:'USER-PDF-BASIC700',question_type:'FILL',purpose:isReview?'REVIEW':'LEARN',difficulty:1,
        stem:'源词表释义：'+w.meaning+'。'+(w.source_label?'写出对应的英语单词。':'写出该行对应的英语表达（并列收录时可写其中一个）。'),
        correct_answer:w.headword,accepted_answers:w.headword.split(/\s*\/\s*/),
        explanation:w.headword+' — '+w.meaning+'；'+(w.source_label||('原 PDF 第 '+w.source_page+' 页，第 '+w.source_row+' 行。')),
        source_type:'USER_PROVIDED_PDF',source_ref:'basic700:p'+w.source_page,verification_status:'STRUCTURE_OK'
      };});
      QuestionEngine.registerCandidates(qs);
      var picked=QuestionEngine.pick({wordIds:t.word_ids,includeIds:qs.map(function(q){return q.question_id;}),count:count,allowTrial:true});
      var chosen={};picked.forEach(function(q){chosen[q.word_id]=q;});
      if(picked.length!==count){t.gap_reason='词表复现题不足 '+count+'，暂停发布';return t;}
      t.steps=t.word_ids.map(function(id,i){var w=byWord[id],st=makeStep(t,i+1,'词条 '+(i+1)+' / '+count,
        [{type:'text',title:w.headword,body:w.meaning+(w.related?'\n相关形式：'+w.related:'')},
         {type:'text',body:'来源：'+(w.source_label||('实际 700 词表 PDF 第 '+w.source_page+' 页 / '+w.group+' 第 '+w.source_row+' 行。'))}],
        [Object.assign(fromBank(chosen[id]),{purpose:isReview?'REVIEW':'LEARN'})],isReview?'review':'recall',0.5);st.word_id=id;return st;});
      t.core_minutes=count*0.5;t.unallocated_minutes=Math.max(0,t.estimated_minutes-t.core_minutes);
      t.question_ids=qs.map(function(q){return q.question_id;});t.required_steps=t.steps.map(function(st){return st.step_id;});
      t.readiness='TRIAL_READY';t.gap_reason=count+' 条实际词表词义对象已绑定；'+(isReview?'到期复习，不是新词或独立测评。':'当前为词义/拼写复现，不代表语境运用已掌握。');
      return t;
    }
    var material=(global.TASK_MATERIALS || {})[source.id];
    if(material) {
      t.knowledge_ids=material.knowledge_ids.slice();t.task_type=material.task_type;
      t.material_ids=material.material_ids.slice();t.content_hash=material.content_hash;
      t.steps=clone(material.steps);
      t.steps.forEach(function(st) {
        var candidates=st.questions.map(function(q) {
          var options={};q.options.forEach(function(opt,i){options[String.fromCharCode(65+i)]=opt;});
          return {question_id:q.question_id,version:q.version,family_id:q.family_id,material_id:q.material_id,
            primary_knowledge_id:q.primary_knowledge_id,knowledge_ids:[q.primary_knowledge_id],
            question_type:'MCQ',stem:q.prompt,options:options,
            correct_answer:Object.keys(options).find(function(k){return options[k]===q.answer;}),
            explanation:q.explain,difficulty:3,purpose:'PRACTICE',verification_status:material.review_status || 'STRUCTURE_OK',
            review:material.review_status==='PILOT_APPROVED'?{reviewer:'owner',mode:'waiver',date:'2026-09-20',verdict:'PILOT_APPROVED',note:'用户指示免审放行；未经独立人工审校'}:null,
            source_type:'AI_GENERATED',source_ref:'ORIGINAL-20260916'};
        });
        QuestionEngine.registerCandidates(candidates);
        if(candidates.length)st.questions=QuestionEngine.pick({knowledgeIds:t.knowledge_ids,
          includeIds:candidates.map(function(q){return q.question_id;}),count:candidates.length,allowTrial:true}).map(fromBank);
      });
      t.question_ids=t.steps.reduce(function(a,st){return a.concat(st.questions.map(function(q){return q.question_id;}));},[]);
      t.required_steps=t.steps.map(function(st){return st.step_id;});
      t.core_minutes=t.steps.reduce(function(n,st){return n+st.estimated_minutes;},0);
      t.unallocated_minutes=Math.max(0,t.estimated_minutes-t.core_minutes);
      var mQs=t.steps.reduce(function(a,st){return a.concat(st.questions || []);},[]);
      var mReviewed=mQs.every(function(q){return ['CONTENT_REVIEWED','PILOT_APPROVED'].indexOf(q.verification_status)>=0 && !!q.review;});
      t.readiness=mReviewed ? 'READY' : 'TRIAL_READY';
      t.gap_reason=(mReviewed ?
        (mQs.length ? '正式就绪：材料包题目带免审放行记录（waiver，未经独立人工审校）。' : '正式就绪：流程包不含自创题目，材料由学生提供（USER_PAPER），系统不伪装真题。')
        : '原创材料试用；尚未独立审校，不计可信掌握分。')+material.review_note;
      return t;
    }
    if (!t.knowledge_ids.length) return t;
    var entries=t.knowledge_ids.map(Engine.kbGet).filter(Boolean);
    if(entries.length!==t.knowledge_ids.length){t.gap_reason='知识点不存在';return t;}
    // The unified selector is the only source of scored questions.
    // exclude / families：同一天前面任务已用过的题号与题目家族，避免同日重复题、
    // 也避免退出检测题与练习题同族（发布校验按家族检查材料曝光）。
    var practice=QuestionEngine.pick({knowledgeIds:t.knowledge_ids,purpose:'PRACTICE',count:4,
      attempts:Store.get().question_attempts,allowTrial:true,excludeIds:exclude || []});
    var exposure=practice.map(function(q){return q.question_id;});
    var usedIds=(exclude || []).concat(exposure);
    var usedFam=(families || []).concat(practice.map(function(q){return q.family_id || q.duplicate_group || q.question_id;}));
    var usedMat=practice.map(function(q){return q.material_id;}).filter(Boolean);
    var assessment=QuestionEngine.pick({knowledgeIds:t.knowledge_ids,purpose:'ASSESSMENT',count:2,
      excludeIds:usedIds,excludeFamilies:usedFam,excludeMaterials:usedMat,allowTrial:false});
    // 覆盖口径 §8：ASSESSMENT 与 EXAM_SIMULATION 同属总结性测量，可合并满足退出检测。
    if(assessment.length<2){
      var more=QuestionEngine.pick({knowledgeIds:t.knowledge_ids,purpose:'EXAM_SIMULATION',count:2-assessment.length,
        excludeIds:usedIds.concat(assessment.map(function(q){return q.question_id;})),
        excludeFamilies:usedFam.concat(assessment.map(function(q){return q.family_id || q.duplicate_group || q.question_id;})),
        excludeMaterials:usedMat,allowTrial:false});
      assessment=assessment.concat(more);
    }
    t.steps.push(makeStep(t,1,'目标与必要讲解',entries.reduce(function(a,e) {
      return a.concat([{type:'text',title:e.nameCn,body:e.what},{type:'list',title:'规则与适用边界',items:e.rules || []}]);
    },[]),[],'explanation',5));
    if(source.id==='d9-b1-t1') {
      var sentences=[
        ['The girl who won the race thanked her coach.','thanked','The girl thanked her coach.'],
        ['After the rain stopped, the volunteers repaired the bridge.','repaired','The volunteers repaired the bridge.'],
        ['The books on the top shelf belong to our teacher.','belong','The books belong to our teacher.'],
        ['What surprised me was his patience.','was','What surprised me was his patience.'],
        ['My uncle gave the children a map of the island.','gave','My uncle gave the children a map.'],
        ['The news that our team had won made everyone happy.','made','The news made everyone happy.']];
      var qs=sentences.map(function(row,i) {return {id:'Q-STRUCT-20260916-'+i,question_id:'Q-STRUCT-20260916-'+i,
        version:'1',family_id:'structure-main-clause',knowledge_id:'GRAM-0002',type:'open',
        prompt:row[0]+'\n请写出主句谓语与完整主干（主语是从句时保留从句）。',
        answer:'谓语：'+row[1]+'；主干：'+row[2],rubric:['找准主句谓语','保留主干必需成分','分清从句与修饰语'],
        explain:'先区分主句与从句，再保留谓语要求的宾语、表语或补足语。',verification_status:'PILOT_APPROVED',
        review:{reviewer:'owner',mode:'waiver',date:'2026-09-20',verdict:'PILOT_APPROVED',note:'用户指示免审放行；未经独立人工审校'},
        source:'AI_GENERATED:2026-09-16'};});
      t.steps.push(makeStep(t,2,'标注 6 个句子的谓语和主干',[],qs,'practice',15));
    } else if(practice.length) {
      t.steps.push(makeStep(t,2,'独立练习（待核验试用）',[],practice.map(fromBank),'practice',Math.max(3,practice.length*2)));
    }
    if(assessment.length===2)t.steps.push(makeStep(t,3,'退出检测',[],assessment.map(fromBank),'quiz',4));
    t.question_ids=t.steps.reduce(function(a,st){return a.concat(st.questions.map(function(q){return q.question_id;}));},[]);
    t.required_steps=t.steps.map(function(st){return st.step_id;});
    t.core_minutes=t.steps.reduce(function(n,st){return n+st.estimated_minutes;},0);
    t.unallocated_minutes=Math.max(0,t.estimated_minutes-t.core_minutes);
    var hasQuiz=(t.steps || []).some(function(st){return st.step_type==='quiz';});
    // 正式就绪（READY）判据：退出检测可执行 + 任务内每道题都带审校记录
    // （免审放行 waiver 也算记录，但如实标注未经独立人工审校）。
    var allReviewed=t.question_ids.length>0 && t.steps.every(function(st){
      return (st.questions || []).every(function(q){
        return ['CONTENT_REVIEWED','PILOT_APPROVED'].indexOf(q.verification_status)>=0 && !!q.review;});});
    t.readiness=t.question_ids.length ? ((hasQuiz && allReviewed) ? 'READY' : 'TRIAL_READY') : 'BLOCKED';
    t.gap_reason=t.readiness==='READY' ?
      '正式就绪：讲解、练习与退出检测齐备，题目带免审放行记录（waiver，未经独立人工审校）。' :
      (t.question_ids.length ? (hasQuiz ?
        '可试用：退出检测可执行，但任务内仍有缺审校记录的题目。' :
        '可试用讲解与练习；退出检测题不足（需 ASSESSMENT/EXAM_SIMULATION 且不与练习同族），题目免审放行。') : '缺少目标对应的可用练习');
    if(t.core_minutes>t.estimated_minutes){t.readiness='BLOCKED';t.gap_reason='必要教学超过原预算，等待调整提案';}
    return t;
  }
  function validate(lesson) {
    var errors=[],seen={},families={},materials={};
    (lesson.tasks || []).forEach(function(t) {
      if(t.readiness==='BLOCKED')return;
      if(!t.knowledge_ids.length && !(t.word_ids || []).length)errors.push(t.task_id+':未绑定知识点或词条');
      if(!(t.steps || []).length)errors.push(t.task_id+':缺少执行步骤');
      var core=(t.steps || []).filter(function(st){return st.tier!=='optional';}).reduce(function(n,st){return n+(st.estimated_minutes || 0);},0);
      if(core>t.estimated_minutes)errors.push(t.task_id+':必要教学超过预算');
      if(t.task_type==='listening' && !t.audio_verified)errors.push(t.task_id+':音频未就绪');
      (t.steps || []).forEach(function(st) {
        (st.questions || []).forEach(function(q) {
          var key=QuestionEngine.fingerprint(q),family=q.family_id || q.question_id;
          if(seen[key])errors.push(q.id+':同日重复题');seen[key]=true;
          if(!q.question_id)errors.push(q.id+':缺稳定题号');
          if(q.word_id){
            var inWordList=(global.WORD_LIST && WORD_LIST.words || []).some(function(w){return w.word_id===q.word_id;})
              ||(global.WORD_LIST_3500 && WORD_LIST_3500.words || []).some(function(w){return w.word_id===q.word_id;});
            if((t.word_ids || []).indexOf(q.word_id)<0 || !inWordList)errors.push(q.id+':未知或未绑定词条');
            if((q.primary_knowledge_id || q.knowledge_id) && (t.knowledge_ids.indexOf(q.primary_knowledge_id || q.knowledge_id)<0 || !Engine.kbGet(q.primary_knowledge_id || q.knowledge_id)))errors.push(q.id+':词条携带未知或未绑定知识点');
          }else{
            if(t.knowledge_ids.indexOf(q.primary_knowledge_id || q.knowledge_id)<0)errors.push(q.id+':目标不匹配');
            if(!Engine.kbGet(q.primary_knowledge_id || q.knowledge_id))errors.push(q.id+':未知知识点');
          }
          if((q.type==='mcq'||q.type==='fill') && !q.answer)errors.push(q.id+':缺答案');
          if(q.type==='fill' && /完整句/.test(q.prompt || '') && !/\s/.test(q.answer || ''))errors.push(q.id+':完整句题答案格式不匹配');
          if(q.type==='open' && (!q.answer || !(q.rubric || []).length))errors.push(q.id+':开放题缺参考或评价维度');
          if(q.type==='mcq' && (q.option_ids || q.options || []).indexOf(q.answer_id || q.answer)<0)errors.push(q.id+':答案不在选项中');
          if(st.step_type==='quiz' && (families[family] || (q.material_id && materials[q.material_id])))errors.push(q.id+':测评材料已曝光');
          if(st.step_type==='quiz' && (!q.review || ['CONTENT_REVIEWED','PILOT_APPROVED'].indexOf(q.verification_status)<0))errors.push(q.id+':测评未经审校');
          families[family]=true;if(q.material_id)materials[q.material_id]=true;
        });
      });
    });
    return {passed:!errors.length,failed:errors,checks:[{id:'publication-v2',label:'统一发布校验',pass:!errors.length,detail:errors.join('；')}]};
  }
  global.CurriculumRuntime={buildTask:buildTask,validate:validate,fromBank:fromBank};
})(window);
