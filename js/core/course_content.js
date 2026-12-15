/* Local course content adapter. No network generation, no migration of completed evidence. */
(function (global) {
  'use strict';
  var D=global.COURSE_CONTENT;
  if (!D) return;
  var clone=function(x){return JSON.parse(JSON.stringify(x));};
  function exposureSnapshot(q){return global.LearningEvidence?LearningEvidence.exposureSnapshot(q):clone(q);}
  function sameExposureContent(a,b){
    // A viewed explanation/version is evidence too, even with the same stem.
    var left=clone(a),right=clone(b);delete left.id;delete left.question_id;delete right.id;delete right.question_id;
    return JSON.stringify(left)===JSON.stringify(right);
  }
  function recordExposure(c,qid,q,level,now){
    c.exposures=c.exposures || {};c.exposureQuestions=c.exposureQuestions || {};c.questionHints=c.questionHints || {};
    var snapshot=exposureSnapshot(q),key=qid;
    if(c.exposureQuestions[key] && !sameExposureContent(c.exposureQuestions[key],snapshot)){
      key=Object.keys(c.exposureQuestions).find(function(k){return sameExposureContent(c.exposureQuestions[k],snapshot);}) || qid+'#'+Store.uid('reference');
    }
    c.exposures[key]=c.exposures[key] || now;
    c.exposureQuestions[key]=c.exposureQuestions[key] || snapshot;
    c.questionHints[qid]=Math.max(c.questionHints[qid] || 0,level);
  }
  var byLesson={}; D.lessons.forEach(function(l){byLesson[l.id]=l;});
  function uniq(xs){return Array.from(new Set(xs));}
  function normalize(x){return String(x==null?'':x).normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ');}
  function answerLabel(q){return q.type==='mcq' ? (q.answer_id+' · '+q.answer) : q.answer;}
  function state(){var s=Store.get();s.contentLearning=s.contentLearning || {contexts:{},audio:{}};s.contentLearning.contexts=s.contentLearning.contexts || {};s.contentLearning.audio=s.contentLearning.audio || {};return s.contentLearning;}
  function context(id){var s=state();return s.contexts[id] || (s.contexts[id]={round:1,responses:{},drafts:{},readDone:false,reflection:'',completedAt:'',history:[]});}
  function isUnifiedEnglishLesson(kid){
    var u=global.UNIFIED_LESSONS;
    return !!(u && u.lessons && u.lessons[kid]);
  }
  function ensureEnglishReviewQuestions(id){
    if(id.slice(0,2)!=='K:')return null;
    var kid=id.slice(2);
    if(!isUnifiedEnglishLesson(kid))return null;
    var c=context(id);
    if(!((c.round || 1)>1))return null;
    if(Array.isArray(c.reviewQuestions) && c.reviewQuestions.length){
      if(global.Subjects && typeof Subjects.sanitizeReviewQuestions==='function'){
        return Subjects.sanitizeReviewQuestions('english',kid,c) || c.reviewQuestions;
      }
      return c.reviewQuestions;
    }
    if(global.Subjects && typeof Subjects.buildReviewQuestions==='function'){
      var picked=Subjects.buildReviewQuestions('english',kid,c);
      if(picked && picked.length){c.reviewQuestions=picked;return picked;}
    }
    return null;
  }
  function normalizeHelpLevel(level){
    var n=Math.floor(Number(level));
    if(!isFinite(n) || n<=0)return 0;
    return n>=2?2:1;
  }
  function isResponseHintUsed(r){
    return !!(r && (r.hint_used===true || r.usedHint===true || Number(r.help_level)>0 || Number(r.hint_level)>0));
  }
  function countHintUsedResponses(c){
    var resps=(c && c.responses) || {},n=0;
    Object.keys(resps).forEach(function(k){if(isResponseHintUsed(resps[k]))n+=1;});
    return n;
  }
  function hasHintedCorrectResponse(c){
    var resps=(c && c.responses) || {};
    return Object.keys(resps).some(function(k){var r=resps[k];return r && r.correct===true && isResponseHintUsed(r);});
  }
  function normContextId(id){
    var s=String(id || '');
    if(!s)return s;
    return /^(K:|M:)/.test(s)?s:'K:'+s;
  }
  function contextQuestions(id){
    var x=id.slice(2),item=id.slice(0,2)==='K:'?byLesson[x]:id.slice(0,2)==='M:'?D.materials[x]:null;
    if(id.slice(0,2)==='K:' && isUnifiedEnglishLesson(x)){
      var reviewQs=ensureEnglishReviewQuestions(id);
      if(reviewQs && reviewQs.length)return reviewQs;
    }
    var base=item?(item.question_ids || []).map(function(k){return D.questions[k];}).filter(Boolean):[];
    if(id.slice(0,2)==='K:' && isUnifiedEnglishLesson(x) && global.Subjects && Subjects.requiredQuestionsForLesson){
      var uLesson=global.UNIFIED_LESSONS.lessons[x];
      if(uLesson && Array.isArray(uLesson.practice)){
        base=uLesson.practice.map(function(k){
          var dq=D.questions[k] || null;
          var uq=Subjects.newQuestionById?Subjects.newQuestionById(k):null;
          if(uq)return dq?Object.assign({},dq,uq):uq;
          return dq;
        }).filter(Boolean);
      }
      var extra=Subjects.requiredQuestionsForLesson('english',x) || [];
      var seenIds={};
      base.forEach(function(q){seenIds[q.id]=true;});
      extra.forEach(function(q){if(q && q.id && !seenIds[q.id]){seenIds[q.id]=true;base.push(q);}});
    }
    return base;
  }
  function getQuestionHelp(id,qid){
    var key=normContextId(id),c=state().contexts[key];
    if(!c)return 0;
    var pending=normalizeHelpLevel(c.questionHelp && c.questionHelp[qid]);
    var resp=c.responses && c.responses[qid];
    var recorded=resp?normalizeHelpLevel(resp.help_level!=null?resp.help_level:(resp.hint_used?1:(resp.hint_level || 0))):0;
    return Math.max(pending,recorded);
  }
  function recordQuestionHelp(id,qid,level,round){
    var key=normContextId(id),cur=state().contexts[key] || context(key);
    if(round!=null && cur.round!==round)return {ok:false,stale:true,reason:'学习轮次已变化，请重新进入'};
    var qObj=contextQuestions(key).find(function(q){return q && q.id===qid;});
    if(!qObj)return {ok:false,reason:'当前课程没有这道题。'};
    var lvl=normalizeHelpLevel(level);
    var resp=cur.responses && cur.responses[qid];
    if(resp && (resp.graded || String(resp.value || '').trim())){
      var doneLvl=getQuestionHelp(key,qid);
      return {ok:true,already:true,help_level:doneLvl,hint_used:doneLvl>0};
    }
    var prev=normalizeHelpLevel(cur.questionHelp && cur.questionHelp[qid]);
    var next=Math.max(prev,lvl);
    if(next===prev)return {ok:true,help_level:prev,hint_used:prev>0};
    return Store.transaction(function(){
      var c=context(key);
      c.questionHelp=c.questionHelp || {};
      c.questionHelp[qid]=next;
      return {ok:true,help_level:next,hint_used:next>0};
    });
  }
  function unansweredQuestions(id){
    var c=context(id),qs=contextQuestions(id);
    return qs.filter(function(q){
      var r=c.responses[q.id];
      if(!r)return true;
      if(typeof r.correct==='boolean')return false;
      if(q.type==='open')return !String(r.value || '').trim() || !r.review;
      return true;
    });
  }
  function contextMaterials(id){var x=id.slice(2),item=id.slice(0,2)==='K:'?byLesson[x]:null;return item?(item.material_ids || []).map(function(k){return D.materials[k];}).filter(Boolean):D.materials[x]?[D.materials[x]]:[];}
  function exposed(qid){
    var q=typeof qid==='object'?qid:D.questions[qid] || (global.Subjects && Subjects.newQuestionById && Subjects.newQuestionById(qid)) || (global.QuestionEngine && QuestionEngine.byId(qid)) || {id:qid};
    if(global.LearningEvidence)return LearningEvidence.seen(q);
    return Store.get().question_attempts.some(function(a){return a.question_id===(q.id || q.question_id);}) || Object.values(state().contexts).some(function(c){return !!(c.exposures && c.exposures[q.id || q.question_id]);});
  }
  function hint(id,qid,level){
    var qObj=contextQuestions(id).find(function(q){return q.id===qid;});
    if(!qObj)return {ok:false,reason:'当前课程没有这道题。'};
    if(!Number.isInteger(level) || level<1 || level>3)return {ok:false,reason:'提示级别无效。'};
    return Store.transaction(function(){recordExposure(context(id),qid,D.questions[qid] || qObj,level,new Date().toISOString());return {ok:true};});
  }
  // Reviewed semantic aliases are a separate contract, never inferred from blank material_id.
  // Keep this bounded registry in sync only after reviewing a new material reference mapping.
  var reviewedMaterialReferences={
    'CW-09':{exampleIndex:2,kid:'WRITE-0038',ids:['CX-WRITE-0038-01','CW-09-Q01']},
    'CW-07':{exampleIndex:2,kid:'WRITE-0036',ids:['CX-WRITE-0036-01','CW-07-Q01']},
    'CN-01':{exampleIndex:2,kid:'WRITE-0028',ids:['CX-WRITE-0028-01','CN-01-Q01']},
    'CN-02':{exampleIndex:3,kid:'WRITE-0028',ids:['CN-02-Q01']}
  };
  // Example-only originals have no material owner; review them independently.
  var reviewedExampleOnlyReferences={
    'WRITE-0027':[[],[],['CX-WRITE-0027-01']],
    'WRITE-0023':[[],[],[],['CX-WRITE-0023-01']],
    'WRITE-0026':[[],[],['CX-WRITE-0026-01']],
    'WRITE-0015':[[],[],['CX-WRITE-0015-01']],
    'WRITE-0016':[[],[],['CX-WRITE-0016-01']],
    'WRITE-0017':[[],[],['CX-WRITE-0017-01']],
    'WRITE-0019':[[],[],['CX-WRITE-0019-01']],
    'WRITE-0020':[[],[],['CX-WRITE-0020-01']],
    'WRITE-0021':[[],[],['CX-WRITE-0021-01']],
    'WRITE-0022':[[],[],['CX-WRITE-0022-01']],
    'WRITE-0025':[[],[],['CX-WRITE-0025-01']],
    'WRITE-0031':[[],[],['CX-WRITE-0031-01']],
    'WRITE-0014':[[],[],['CX-WRITE-0014-01']],
    'WRITE-0033':[[],[],['CX-WRITE-0033-01']],
    'WRITE-0034':[[],[],['CX-WRITE-0034-01']],
    'STRAT-0001':[[],[],['CX-STRAT-0001-01']],
    'STRAT-0002':[[],[],['CX-STRAT-0002-01']],
    'STRAT-0004':[[],[],['CX-STRAT-0004-01']],
    'STRAT-0006': [[], [], ['CX-STRAT-0006-01']],
    'COMP-0001': [[], [], ['CX-COMP-0001-01']],
    'COMP-0002': [[], [], ['CX-COMP-0002-01']],
    'COMP-0003': [[], [], ['CX-COMP-0003-01']],
    'COMP-0004': [[], [], ['CX-COMP-0004-01']],
    'STRAT-0005':[[],[],['CX-STRAT-0005-01']],
    'STRAT-0003':[[],[],['CX-STRAT-0003-01']],
    'WRITE-0006':[[],[],['CX-WRITE-0006-01']],
    'WRITE-0005':[[],[],['CX-WRITE-0005-01']]
  };
  // A fixed reviewed contract survives deletion of a guide's own mapping field.
  // Return fresh arrays so callers cannot mutate the internal owner/alias registry.
  function reviewedExampleReferences(kid) {
    if(Object.prototype.hasOwnProperty.call(reviewedExampleOnlyReferences,kid))return reviewedExampleOnlyReferences[kid].map(function(ids){return ids.slice();});
    var contracts=Object.keys(reviewedMaterialReferences).map(function(mid){return reviewedMaterialReferences[mid];}).filter(function(c){return c.kid===kid;});
    if(!contracts.length)return null;
    var rows=Array.from({length:Math.max.apply(null,contracts.map(function(c){return c.exampleIndex;}))+1},function(){return [];});
    contracts.forEach(function(c){rows[c.exampleIndex]=c.ids.slice();});
    return rows;
  }
  // Additional references must match both the guide declaration and reviewed contract.
  function materialReview(mid) {
    var guides=global.TEACHING_GUIDES && TEACHING_GUIDES.guides || {}, owners=Object.keys(guides).filter(function(kid){var maps=guides[kid].material_review_question_ids;return maps && Object.prototype.hasOwnProperty.call(maps,mid);});
    var contract=reviewedMaterialReferences[mid];
    if(contract && (owners.length!==1 || owners[0]!==contract.kid))return {ok:false,reason:'材料与原题的对应关系尚未核对'};
    if(!owners.length)return {ok:true,mapped:false};
    var kid=owners[0],g=guides[kid],ids=g.material_review_question_ids[mid],l=byLesson[kid],m=D.materials[mid],refs=g.review_question_ids;
    if(owners.length!==1 || !l || !m || (l.material_ids || []).indexOf(mid)<0 || !Array.isArray(ids) || !Array.isArray(refs) || !ids.length ||
      (contract ? ids.length!==contract.ids.length || contract.ids.some(function(qid){return ids.indexOf(qid)<0;}) : ids.length!==refs.length || ids.length!==(l.question_ids || []).length) ||
      ids.some(function(qid,i){var q=D.questions[qid];return typeof qid!=='string' || ids.indexOf(qid)!==i || refs.indexOf(qid)<0 || l.question_ids.indexOf(qid)<0 || !q || q.id!==qid || (q.knowledge_id || q.primary_knowledge_id)!==kid || (q.material_id && q.material_id!==mid);}) ||
      (m.question_ids || []).some(function(qid){return ids.indexOf(qid)<0;}))return {ok:false,reason:'材料与原题的对应关系尚未核对'};
    return {ok:true,mapped:true,ids:ids.slice(),fingerprint:JSON.stringify([kid,ids,refs,contract || null,m,ids.map(function(qid){return exposureSnapshot(D.questions[qid]);})])};
  }
  function exposeMaterial(id,mid) {
    var m=D.materials[mid];
    if(!m || !contextMaterials(id).some(function(x){return x.id===mid;}))return {ok:false,reason:'材料不属于当前课程。'};
    var review=materialReview(mid);if(!review.ok)return review;
    return Store.transaction(function(){var c=context(id),now=new Date().toISOString();c.hintUsed=true;c.exposures=c.exposures || {};c.questionHints=c.questionHints || {};c.exposureQuestions=c.exposureQuestions || {};
      (review.mapped?review.ids:m.question_ids).forEach(function(qid){if(D.questions[qid])recordExposure(c,qid,D.questions[qid],3,now);});return {ok:true};});
  }
  function exposeQuestion(id,qid){
    var q=D.questions[qid];
    if(!q && id.slice(0,2)==='K:'){var inCtx=contextQuestions(id).find(function(x){return x && (x.id===qid || x.question_id===qid);});if(inCtx)q=inCtx;}
    if(!q && global.Subjects && Subjects.newQuestionById){var nq=Subjects.newQuestionById(qid);if(nq && nq.knowledge_id===id.slice(2))q=nq;}
    if(!q && global.QuestionEngine && global.CurriculumRuntime){var bank=QuestionEngine.byId(qid);if(bank)q=CurriculumRuntime.fromBank(bank);}
    if(!q || id!=='K:'+(q.knowledge_id || q.primary_knowledge_id) || !byLesson[id.slice(2)])return {ok:false,reason:'参考题目与课程不匹配。'};
    return Store.transaction(function(){recordExposure(context(id),qid,q,3,new Date().toISOString());return {ok:true};});
  }
  function scheduleEnglishRemediation(kid, qid, q, roundNum) {
    var dueTomorrow = (global.Physics && Physics.dayKey && global.Engine && Engine.addDays)
      ? Engine.addDays(Physics.dayKey(), 1) : '';
    // 解法一：英语 v3.1 新课错题并入次日巩固复习，不再另建重复 course:english:* 补习卡；
    // 若本题主考点归属他课（跨考点），由 ReviewPolicy 直接分流至主考点课，不记到当前课名下。
    if (isUnifiedEnglishLesson(kid)) {
      if (global.ReviewPolicy && typeof global.ReviewPolicy.routeCrossLessonWrong === 'function') {
        var routed = global.ReviewPolicy.routeCrossLessonWrong('english', kid, q, roundNum);
        if (routed && routed.routed) return routed;
      }
      if (Array.isArray(Store.get().reviews)) {
        var exists = Store.get().reviews.some(function (rev) {
          return rev && rev.subject === 'english' && rev.knowledgeId === kid &&
            rev.triggerQuestionId === qid && rev.status === 'pending' && rev.scheduledFor === dueTomorrow;
        });
        if (!exists) {
          Store.get().reviews.push({
            knowledgeId: kid, subject: 'english', status: 'pending', triggerQuestionId: qid,
            scheduledFor: dueTomorrow, retestQuestionId: null, completedAt: null, mode: 'merged-review'
          });
        }
      }
      return { routed: false, ownerKid: kid };
    }
    if (!global.Remediation || !Remediation.ensure) return { routed: false, ownerKid: kid };
    var rem = Remediation.ensure('course:english:' + kid + ':' + (roundNum || 1) + ':' + qid, 'english', q, { kind: 'course', lesson: kid, title: (byLesson[kid] || {}).title || kid });
    if (dueTomorrow) {
      rem.dueDate = dueTomorrow;
      rem.status = 'retest';
    }
    if (Array.isArray(Store.get().reviews)) {
      Store.get().reviews.push({ knowledgeId: kid, subject: 'english', status: 'pending', triggerQuestionId: qid, scheduledFor: rem.dueDate || '', retestQuestionId: null, completedAt: null });
    }
    return { routed: false, ownerKid: kid };
  }
  function isGradingAIReady(){
    var ai=global.AI;
    if(!ai)return false;
    if(typeof ai.isAIReady==='function' && !ai.isAIReady._legacyModeReady)return !!ai.isAIReady();
    if(typeof ai.isConfigured==='function')return !!ai.isConfigured();
    return typeof ai.isAIReady==='function' && !!ai.isAIReady();
  }
  function extractFigureNotes(q){
    if(!q || typeof q!=='object')return '';
    var figs=Array.isArray(q.figures)?q.figures:(q.figure?[q.figure]:[]);
    var lines=[];
    figs.forEach(function(fig){
      if(!fig)return;
      if(typeof fig==='string'){if(fig.trim())lines.push(fig.trim());return;}
      if(typeof fig==='object'){
        var title=String(fig.title || '').trim();
        var cap=String(fig.caption || fig.description || fig.alt || '').trim();
        var row=[title,cap].filter(Boolean).join('：');
        if(row)lines.push(row);
      }
    });
    return lines.join('\n');
  }
  function normalizeFillExact(val,caseSensitive){
    var s=String(val==null?'':val).normalize('NFKC').trim();
    if(!s)return '';
    if(!caseSensitive)s=s.toLowerCase();
    return s.replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ').replace(/\s*([;,])\s*/g,'$1');
  }
  function isExactFillMatch(q,value){
    if(!q || q.type!=='fill')return false;
    var caseSensitive=!!(q.answer_rules && q.answer_rules.case_sensitive);
    var vNorm=normalizeFillExact(value,caseSensitive);
    if(!vNorm)return false;
    var rawCands=[];
    if(q.answer!=null && String(q.answer).trim())rawCands.push(q.answer);
    if(Array.isArray(q.accepted)){
      q.accepted.forEach(function(a){if(a!=null && String(a).trim())rawCands.push(a);});
    }
    return rawCands.some(function(cand){return normalizeFillExact(cand,caseSensitive)===vNorm;});
  }
  function buildLocalExactGrading(stdAnswer,analysisData){
    var solText=Array.isArray(analysisData)?analysisData.join('\n'):String(analysisData || '作答与标准/等效答案一致。');
    return {
      correct:true,
      gradingSource:'local-exact',
      localExact:true,
      thought:'作答与标准答案或等效答案精确匹配，本地已直接判对。',
      solution:solText || '作答与标准答案一致。',
      standard_answer:stdAnswer,
      rubric_results:[]
    };
  }
  function submit(id,qid,value,opts){
    var q=contextQuestions(id).find(function(x){return x.id===qid;});
    if(!q)return {ok:false,reason:'当前课程没有这道题。'};
    var v=String(value || '').trim(); if(!v)return {ok:false,reason:'请先填写答案。'};
    if(q.type==='mcq' && q.option_ids.indexOf(v)<0)return {ok:false,reason:'请选择有效选项。'};
    opts=opts || {};
    var isRegrade=opts.regrade===true;
    var old=context(id),existing=old.responses[qid];
    if(!isRegrade && existing && (existing.graded || String(existing.value || '').trim()))return {ok:true,already:true,response:existing};
    var hasAiResult=!!(opts.aiResult && typeof opts.aiResult.correct==='boolean');
    var hasLocalResult=!!(opts.localResult && typeof opts.localResult.correct==='boolean');
    return Store.transaction(function(){
      var c=context(id),seen=exposed(qid),now=new Date().toISOString();
      var origAt=(isRegrade && existing)?(existing.at || now):now;
      var correct=hasAiResult?opts.aiResult.correct:(hasLocalResult?opts.localResult.correct:(q.type==='open'?null:q.type==='mcq'?v===q.answer_id:[q.answer].concat(q.accepted || []).some(function(a){return normalize(a)===normalize(v);})));
      var aid=(isRegrade && existing && existing.attempt_id)?existing.attempt_id:['LOCAL',id,c.round,qid].join(':');
      var prevHelp=(isRegrade && existing)?normalizeHelpLevel(existing.help_level!=null?existing.help_level:(existing.hint_used?1:0)):0;
      var storedHelp=normalizeHelpLevel((c.questionHelp || {})[qid]);
      var optHelp=normalizeHelpLevel(opts.helpLevel!=null?opts.helpLevel:(opts.help_level!=null?opts.help_level:(opts.hint_used?1:0)));
      var legacyHint=(c.questionHints || {})[qid] || 0;
      var helpLevel=Math.max(optHelp,storedHelp,prevHelp,normalizeHelpLevel(legacyHint));
      var hintLevel=Math.max(legacyHint,helpLevel);
      var assisted=!!(helpLevel>0 || legacyHint || c.hintUsed);
      var gradingSource=opts.gradingSource || (hasAiResult?'ai':(hasLocalResult?'local-exact':'local'));
      var result={type:q.type,value:v,version:q.version || 1,correct:correct,graded:correct!==null,review:correct===true?'understood':correct===false?'again':'',at:origAt,purpose:seen?'REVIEW':'PRACTICE',attempt_id:aid,hint_used:assisted,hint_level:hintLevel,help_level:helpLevel,gradingSource:gradingSource,snapshot:exposureSnapshot(q)};
      if(c.round>1 && global.ReviewPolicy && global.ReviewPolicy.captureExposure)result.reviewExposure=global.ReviewPolicy.captureExposure(q,existing,c);
      if(result.reviewExposure && result.reviewExposure!=='unseen')result.purpose='REVIEW';
      if(isRegrade)result.regradedAt=now;
      if(opts.handwritingId)result.handwritingId=String(opts.handwritingId);
      else if(isRegrade && existing && existing.handwritingId)result.handwritingId=existing.handwritingId;
      if(hasAiResult)result.aiGrading=opts.aiResult;
      else if(hasLocalResult)result.localGrading=opts.localResult;
      c.responses[qid]=result;delete c.drafts[qid];
      if(c.questionHelp && Object.prototype.hasOwnProperty.call(c.questionHelp,qid))delete c.questionHelp[qid];
      if(!isRegrade)c.completedAt='';
      if(isRegrade){
        var qaList=Store.get().question_attempts || [];
        for(var qi=qaList.length-1;qi>=0;qi--){
          if(qaList[qi] && qaList[qi].attempt_id===aid){
            qaList[qi].value=v;qaList[qi].answer=v;qaList[qi].correct=correct;qaList[qi].graded=correct!==null;qaList[qi].hint_used=assisted;qaList[qi].hint_level=hintLevel;qaList[qi].help_level=helpLevel;break;
          }
        }
      }else{
        Store.get().question_attempts.push({attempt_id:aid,question_id:qid,version:q.version || 1,task_id:id,step_id:'course-practice',day:Engine.todayNum(),knowledge_id:q.knowledge_id,value:v,answer:v,correct:correct,graded:correct!==null,submitted:true,at:origAt,date:Engine.today().date,purpose:result.purpose,source:'STRUCTURE_OK',assessment_trust:'trial',hint_used:assisted,hint_level:hintLevel,help_level:helpLevel,snapshot:exposureSnapshot(q)});
      }
      var curLessonKid = id.slice(0,2)==='K:' ? id.slice(2) : '';
      var evidenceKid = (curLessonKid && global.ReviewPolicy && typeof global.ReviewPolicy.resolveOwnerKid === 'function')
        ? global.ReviewPolicy.resolveOwnerKid('english', curLessonKid, q)
        : (q.knowledge_id || curLessonKid);
      if(Array.isArray(Store.get().attempts)){
        var atts=Store.get().attempts,updatedAtt=false;
        if(isRegrade){
          for(var ai=atts.length-1;ai>=0;ai--){
            var a=atts[ai];
            if(a && (a.questionId===qid || a.question_id===qid) && (!origAt || a.at===origAt)){
              a.answer=v;a.correct=correct;a.gradingSource=gradingSource;a.hint_used=assisted;a.help_level=helpLevel;a.regraded=true;
              if(evidenceKid){a.knowledgeId=evidenceKid;a.knowledge_id=evidenceKid;}
              updatedAtt=true;break;
            }
          }
        }
        if(!updatedAtt){
          var attRow={questionId:qid,question_id:qid,knowledgeId:evidenceKid,knowledge_id:evidenceKid,subject:'english',answer:v,correct:correct,at:origAt,gradingSource:gradingSource,hint_used:assisted,help_level:helpLevel};
          if(result.reviewExposure)attRow.reviewExposure=result.reviewExposure;
          if(curLessonKid && evidenceKid && evidenceKid!==curLessonKid)attRow.contextLessonId=curLessonKid;
          Store.get().attempts.push(attRow);
        }
      }
      if(correct===false){
        var isUniEn=id.slice(0,2)==='K:' && isUnifiedEnglishLesson(curLessonKid);
        if(!isUniEn){
          Engine.addWrong({question_id:qid,questionId:qid,attempt_id:aid,kbId:evidenceKid || q.knowledge_id,module:(byLesson[evidenceKid || q.knowledge_id] || {}).module || '',questionText:q.prompt,myAnswer:v,correctAnswer:answerLabel(q),reason:q.explain,correctThinking:q.explain,source:'本地原创课程 · '+id,assessment_trust:'trial',tags:['本地课程','无独立人工审校记录']});
        }
        if(curLessonKid){
          var routeInfo=scheduleEnglishRemediation(curLessonKid,qid,q,c.round);
          if(routeInfo && routeInfo.routed){
            result.routedOut={ownerKid:routeInfo.ownerKid,ownerTitle:routeInfo.ownerTitle,targetState:routeInfo.targetState};
          }
        }
      }else if(isRegrade && correct===true && curLessonKid){
        var sAttrs=Store.get().studySupport && Store.get().studySupport.mistakeAttributions;
        var attrKey='lesson:english:K:'+curLessonKid+':r'+c.round+':'+qid;
        var attrKeyAlt='lesson:english:'+curLessonKid+':r'+c.round+':'+qid;
        if(sAttrs && sAttrs[attrKey] && sAttrs[attrKey].source==='ai')delete sAttrs[attrKey];
        if(sAttrs && sAttrs[attrKeyAlt] && sAttrs[attrKeyAlt].source==='ai')delete sAttrs[attrKeyAlt];
        delete result.routedOut;
        if(global.ReviewPolicy && typeof global.ReviewPolicy.revokeCrossLessonWrong==='function'){
          global.ReviewPolicy.revokeCrossLessonWrong('english',curLessonKid,q,{now:now});
        }
        var enDoneAt=c.completedAt || (c.teaching && c.teaching.selfCheckedAt);
        if(enDoneAt){
          c.usedHintCount=countHintUsedResponses(c);
          var isUniEnDone=isUnifiedEnglishLesson(curLessonKid);
          var dayStr=(global.LearningEvidence && typeof LearningEvidence.dateOf==='function')?LearningEvidence.dateOf(now):now.slice(0,10);
          if(global.ReviewPolicy && typeof global.ReviewPolicy.computeNextSchedule==='function'){
            var sched=global.ReviewPolicy.computeNextSchedule('english',curLessonKid,c,{isUnified:isUniEnDone,now:now,baseDay:dayStr});
            c.dueDate=sched.dueDate;
            if(sched.cooldownMeta)c.cooldownMeta=sched.cooldownMeta; else delete c.cooldownMeta;
            if(isUniEnDone && c.teaching && typeof c.teaching==='object')c.teaching.selfCheck=sched.autoConceptValue;
            if(sched.shouldResolveReviews && global.Subjects && typeof Subjects.resolveCourseReviewsAndLegacyRemediation==='function'){
              Subjects.resolveCourseReviewsAndLegacyRemediation('english',curLessonKid,now,qid,c,sched.evaluation);
            }
          }
        }
      }
      return {ok:true,response:result};
    });
  }
  function saveDraft(id,qid,value){
    var c=context(id);c.drafts=c.drafts || {};c.drafts[qid]=String(value==null?'':value);
    Store.save();return {ok:true,pending:true};
  }
  function gradeWithAI(id,qid,value,round,opts){
    if(typeof round==='object' && round!==null && opts===undefined){opts=round;round=null;}
    opts=opts || {};
    var q=contextQuestions(id).find(function(x){return x.id===qid;});
    if(!q)return Promise.resolve({ok:false,reason:'当前课程没有这道题。'});
    var v=String(value || '').trim();
    var hwImg=String(opts.handwritingImage || '').trim();
    var hwImgs=Array.isArray(opts.handwritingImages)?opts.handwritingImages.filter(Boolean):[];
    var hasHw=!!(hwImg || hwImgs.length);
    if(!v && !hasHw)return Promise.resolve({ok:false,reason:q.type==='mcq'?'请先选择一个选项。':'请写下你的作答内容后再提交 AI 批改。'});
    var old=context(id);
    var expectedRound=old.round;
    if(round!=null && round!==expectedRound){
      return Promise.resolve({ok:false,stale:true,reason:'当前页面轮次已更新，请在新轮次中重新提交。'});
    }
    if(q.type==='mcq'){return Promise.resolve(submit(id,qid,v,opts));}
    if(v)saveDraft(id,qid,v);
    var isRegrade=opts.regrade===true;
    if(!isRegrade && old.responses[qid] && (old.responses[qid].graded || String(old.responses[qid].value || '').trim())){
      return Promise.resolve({ok:true,already:true,response:old.responses[qid]});
    }
    if(opts.signal && opts.signal.aborted){
      return Promise.resolve({ok:false,retryable:true,reason:'cancelled',error:{kind:'cancelled',message:'已取消'},draft:v,message:'已取消'});
    }
    var stdAnswer=String(q.answer!=null?q.answer:(answerLabel(q) || ''));
    var analysisData=q.analysis || (q.explain?[q.explain]:[]);
    var passedHelp=Math.max(
      normalizeHelpLevel(opts.helpLevel!=null?opts.helpLevel:(opts.help_level!=null?opts.help_level:(opts.hint_used?1:0))),
      normalizeHelpLevel((context(id).questionHelp || {})[qid])
    );
    if(!hasHw && q.type==='fill' && isExactFillMatch(q,v)){
      var localRes=buildLocalExactGrading(stdAnswer,analysisData);
      var exactSub=submit(id,qid,v,{localResult:localRes,gradingSource:'local-exact',regrade:isRegrade,handwritingId:opts.handwritingId,helpLevel:passedHelp});
      if(!exactSub || !exactSub.ok){
        return Promise.resolve(exactSub || {ok:false,retryable:true,reason:'save_failed',draft:v,message:'作答记录保存失败，请重试。'});
      }
      return Promise.resolve({ok:true,graded:true,ai:false,localExact:true,gradingSource:'local-exact',data:localRes,response:exactSub.response});
    }
    var aiReady=isGradingAIReady();
    if(!aiReady){
      return Promise.resolve({
        ok:false,
        needConfig:true,
        reason:'ai_not_ready',
        draft:v,
        message:'填空题与简答题需要连接本地 AI 进行专业批改。当前尚未连接本地 AI 服务或未配置密钥，你的作答草稿已自动保存，请先配置 AI 后再点击批改。'
      });
    }
    var mat=q.material_id && D.materials[q.material_id];
    var qContext=q.context || (mat && (mat.body || mat.transcript)) || '';
    var partialPlan=(!opts.forceFullRetry && q.type==='open' && id.slice(0,2)==='K:' && global.Subjects && typeof Subjects.getPartialRetryPlan==='function')
      ? Subjects.getPartialRetryPlan('english',id.slice(2),context(id),q)
      : null;
    var activePartialPlan=(partialPlan && partialPlan.eligible)?partialPlan:null;
    var gradeParams={
      subject:'english',
      questionType:q.type || 'open',
      context:qContext,
      figureNotes:extractFigureNotes(q),
      stem:q.prompt || q.stem || '',
      standardAnswer:stdAnswer,
      accepted:Array.isArray(q.accepted)?q.accepted.slice():[],
      rubric:(Array.isArray(q.rubric) && q.rubric.length)?q.rubric:(Array.isArray(q.analysis)?q.analysis:(q.explain?[q.explain]:[])),
      maxScore:q.max_score || q.maxScore,
      analysis:analysisData,
      studentAnswer:v
    };
    if(hwImg)gradeParams.handwritingImage=hwImg;
    if(hwImgs.length)gradeParams.handwritingImages=hwImgs;
    if(activePartialPlan){
      gradeParams.partialRetry={
        lockedRubrics:activePartialPlan.lockedItems.map(function(x){return x.criterion;}),
        pendingRubrics:activePartialPlan.pendingItems.map(function(x){return x.criterion;}),
        pendingMaxScore:activePartialPlan.pendingScore,
        fullMaxScore:activePartialPlan.fullMaxScore
      };
    }
    return AI.gradeQuestion(gradeParams,opts).then(function(aiRes){
      if(context(id).round!==expectedRound){
        return {ok:false,stale:true,reason:'当前页面轮次已更新，旧轮次批改结果已忽略。'};
      }
      if(opts.signal && opts.signal.aborted){
        if(v)saveDraft(id,qid,v);
        return {ok:false,retryable:true,reason:'cancelled',error:{kind:'cancelled',message:'已取消'},draft:v,message:'已取消'};
      }
      if(aiRes && aiRes.ok && aiRes.data && typeof aiRes.data.correct==='boolean'){
        var finalAiData=(activePartialPlan && global.Subjects && typeof Subjects.mergePartialRetryGrading==='function')
          ? Subjects.mergePartialRetryGrading(q,activePartialPlan,aiRes.data)
          : aiRes.data;
        if(opts.forceFullRetry && finalAiData && typeof finalAiData==='object')finalAiData.forceFullRetry=true;
        var finalVal=hasHw?String((finalAiData && finalAiData.recognized_answer) || v || '（手写图片作答）').trim():v;
        var subRes=submit(id,qid,finalVal,{aiResult:finalAiData,gradingSource:'ai',regrade:isRegrade,handwritingId:opts.handwritingId,helpLevel:passedHelp});
        if(!subRes || !subRes.ok){
          return subRes || {ok:false,retryable:true,reason:'save_failed',draft:v,message:'AI 批改结果保存失败，作答草稿已保留，请重试。'};
        }
        return {ok:true,graded:true,ai:true,gradingSource:'ai',data:finalAiData,response:subRes.response};
      }
      if(v)saveDraft(id,qid,v);
      var errObj=aiRes && aiRes.error?aiRes.error:null;
      return {
        ok:false,
        retryable:true,
        reason:(errObj && errObj.kind) || 'ai_error',
        error:errObj,
        draft:v,
        message:(errObj && errObj.message) || 'AI 批改服务返回异常，作答草稿已保留，请点击重试。'
      };
    }).catch(function(err){
      if(context(id).round!==expectedRound){
        return {ok:false,stale:true,reason:'当前页面轮次已更新，旧轮次批改结果已忽略。'};
      }
      if(v)saveDraft(id,qid,v);
      var isCancelled=(opts.signal && opts.signal.aborted) || (err && err.name==='AbortError');
      return {
        ok:false,
        retryable:true,
        reason:isCancelled?'cancelled':'exception',
        error:isCancelled?{kind:'cancelled',message:'已取消'}:err,
        draft:v,
        message:isCancelled?'已取消':('AI 批改调用异常：'+(err && err.message?err.message:String(err || '未知错误'))+'（作答草稿已保留，可稍后重试）。')
      };
    });
  }
  function reviewQuestion(id,qid,value){
    var q=contextQuestions(id).find(function(x){return x.id===qid;});
    if(!q)return {ok:false,reason:'当前课程没有这道题。'};
    if(['understood','again'].indexOf(value)<0)return {ok:false,reason:'请选择学会了或有疑惑。'};
    var c=context(id);
    if(!c.responses[qid])return {ok:false,reason:'请先提交本题作答，再自评。'};
    return Store.transaction(function(){
      var now=new Date().toISOString();
      c.responses[qid].review=value;
      c.responses[qid].reviewedAt=now;
      if(value==='again' && id.slice(0,2)==='K:'){
        var rKid=id.slice(2);
        scheduleEnglishRemediation(rKid,qid,q,c.round);
        var doneAt=c.completedAt || (c.teaching && c.teaching.selfCheckedAt);
        if(doneAt && global.ReviewPolicy && typeof global.ReviewPolicy.computeNextSchedule==='function'){
          var dayStr=(global.LearningEvidence && typeof LearningEvidence.dateOf==='function')?LearningEvidence.dateOf(now):now.slice(0,10);
          var sched=global.ReviewPolicy.computeNextSchedule('english',rKid,c,{isUnified:isUnifiedEnglishLesson(rKid),now:now,baseDay:dayStr});
          c.dueDate=sched.dueDate;
          if(sched.cooldownMeta)c.cooldownMeta=sched.cooldownMeta; else delete c.cooldownMeta;
        }
      }
      return {ok:true};
    });
  }
  function revisionInfo(q,response){
    if(!q || !response)return null;
    var qid=q.question_id || q.id,latest=D.questions[qid];
    if(!latest && global.QuestionEngine && global.CurriculumRuntime){var bank=QuestionEngine.byId(qid);if(bank)latest=CurriculumRuntime.fromBank(bank);}
    if(!latest)return null;
    var attempt=(Store.get().question_attempts || []).find(function(a){return response.attempt_id && a.attempt_id===response.attempt_id;});
    var previous=response.version || (response.snapshot && response.snapshot.version) || (attempt && (attempt.version || (attempt.snapshot && attempt.snapshot.version))) || q.version;
    if(previous==null || String(previous)===String(latest.version || 1))return null;
    var accepted=latest.type==='fill' && [latest.answer].concat(latest.accepted || []).some(function(value){return normalize(value)===normalize(response.value);});
    var material=D.materials[latest.material_id],contextRevision=material && material.context_revision;
    return {version:latest.version,answer:answerLabel(latest),explain:latest.explain || '',note:latest.correction_note || '',contextRevision:contextRevision || null,question:exposureSnapshot(latest),acceptsPreviousAnswer:response.correct===false && accepted};
  }
  // Learning completion is a self-report, separate from optional practice settlement.
  function selfCheck(id,value,round){
    var item=id.slice(0,2)==='K:'?byLesson[id.slice(2)]:id.slice(0,2)==='M:'?D.materials[id.slice(2)]:null;
    if(!item || (id.slice(0,2)==='K:'?['understood','uncertain']:['read']).indexOf(value)<0)return {ok:false,reason:'请选择有效的学习自评。'};
    var c=context(id);
    if(round!=null && c.round!==round)return {ok:false,reason:'学习轮次已变化，请重新打开当前课程。'};
    if(id.slice(0,2)==='K:' && isUnifiedEnglishLesson(id.slice(2))){
      var missing=unansweredQuestions(id);
      if(missing.length)return {ok:false,reason:'请先完成本课全部必做练习（还剩 '+missing.length+' 题未完成），再标记本课学完。'};
    }
    if(c.teaching && c.teaching.selfCheck===value && c.teaching.selfCheckedAt)return {ok:true,already:true};
    return Store.transaction(function(){
      var t=c.teaching || (c.teaching={stage:id.slice(0,2)==='K:'?'concepts':'material',visited:{}}),now=new Date().toISOString();
      if(t.selfCheck && t.selfCheck!==value){t.selfCheckHistory=t.selfCheckHistory || [];t.selfCheckHistory.push({value:t.selfCheck,at:t.selfCheckUpdatedAt || t.selfCheckedAt});}
      t.selfCheck=value;t.selfCheckedAt=t.selfCheckedAt || now;t.selfCheckUpdatedAt=now;t.updatedAt=now;
      function day(value){if(global.LearningEvidence)return LearningEvidence.dateOf(value);var d=new Date(value);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
      t.studyDates=uniq((t.studyDates || []).concat(day(t.selfCheckedAt),day(now))).sort();
      c.readDone=true;
      if(id.slice(0,2)==='K:' && global.Engine && Engine.addDays){
        var kid=id.slice(2),isUni=isUnifiedEnglishLesson(kid);
        var usedHintCount=countHintUsedResponses(c);
        var hasHintedCorrect=hasHintedCorrectResponse(c);
        c.usedHintCount=usedHintCount;
        if(global.ReviewPolicy && typeof global.ReviewPolicy.computeNextSchedule==='function'){
          var sched=global.ReviewPolicy.computeNextSchedule('english',kid,c,{isUnified:isUni,now:now,baseDay:day(now),explicitConceptValue:value});
          c.dueDate=sched.dueDate;
          if(sched.cooldownMeta)c.cooldownMeta=sched.cooldownMeta; else delete c.cooldownMeta;
          if(isUni)t.selfCheck=sched.autoConceptValue;
          if(sched.shouldResolveReviews && global.Subjects && typeof Subjects.resolveCourseReviewsAndLegacyRemediation==='function'){
            var firstQidRP=Object.keys(c.responses || {})[0] || null;
            Subjects.resolveCourseReviewsAndLegacyRemediation('english',kid,now,firstQidRP,c,sched.evaluation);
          }
        }else{
          var hasWrong=value==='uncertain' || Object.values(c.responses || {}).some(function(r){return r && (r.correct===false || r.review==='again');});
          var cleanStreak=(!hasWrong && global.Subjects && typeof Subjects.cleanStreakForContext==='function')?Subjects.cleanStreakForContext(c):undefined;
          var days=(global.Subjects && typeof Subjects.nextReviewInterval==='function')
            ? Subjects.nextReviewInterval(c.round || 1,hasWrong,isUni,{hasHintedCorrect:hasHintedCorrect,cleanStreak:cleanStreak})
            : ((hasWrong || hasHintedCorrect)?1:[1,3,7,14,30][Math.min(Math.max(0,(c.round || 1)-1),4)]);
          c.dueDate=Engine.addDays(day(now),days);
          if(isUni && (c.round || 1)>1 && !hasWrong && !hasHintedCorrect && global.Subjects && typeof Subjects.resolveCourseReviewsAndLegacyRemediation==='function'){
            var firstQid=Object.keys(c.responses || {})[0] || null;
            Subjects.resolveCourseReviewsAndLegacyRemediation('english',kid,now,firstQid);
          }
        }
      }
      return {ok:true,completed:true};
    });
  }
  function learningCompletedAt(id,round){
    var c=state().contexts[id];if(!c)return '';
    var rows=[c].concat(c.history || []);
    if(round!=null)rows=rows.filter(function(r){return (r.round || 1)===round;});
    return rows.reduce(function(at,r){return at.concat(r.completedAt,r.teaching && r.teaching.selfCheckedAt);},[]).filter(function(at){return typeof at==='string' && Number.isFinite(Date.parse(at));}).sort(function(a,b){return Date.parse(a)-Date.parse(b);})[0] || '';
  }
  function finish(id){
    var c=context(id),qs=contextQuestions(id);
    if(!qs.length)return {ok:false,reason:'缺少课程练习，不能标记完成。'};
    if(id.slice(0,2)==='K:' && isUnifiedEnglishLesson(id.slice(2))){
      var missing=unansweredQuestions(id);
      if(missing.length)return {ok:false,reason:'请先完成本课全部必做练习及开放题自评（还剩 '+missing.length+' 题未完成）。'};
    }
    if(!c.readDone)return {ok:false,reason:'先阅读讲解／材料，并勾选已完成阅读。'};
    if(qs.some(function(q){return !c.responses[q.id];}))return {ok:false,reason:'请完成本课全部练习；开放题只记提交，不自动打分。'};
    if(c.reflection.trim().length<10)return {ok:false,reason:'请写下至少10个字的判断依据或易错点，不只是“已完成”。'};
    var unheard=contextMaterials(id).filter(function(m){return m.type==='listening' && !(state().audio[id+'|'+m.id] || {}).ended;});
    if(unheard.length)return {ok:false,reason:'还有 '+unheard.length+' 段听力未播放到结束。文字阅读不计作听力完成。'};
    return Store.transaction(function(){c.completedAt=new Date().toISOString();c.evaluation=qs.some(function(q){return q.type==='open';})?'SUBMITTED_PENDING_REVIEW':'PRACTICE_COMPLETE';return {ok:true};});
  }
  function retry(id){return Store.transaction(function(){var c=context(id);var prevHist={round:c.round,responses:c.responses,reflection:c.reflection,completedAt:c.completedAt,dueDate:c.dueDate || '',teaching:c.teaching || null,questionHints:c.questionHints || {},questionHelp:c.questionHelp || {},usedHintCount:c.usedHintCount || 0,hintExamples:c.hintExamples || {},exposures:c.exposures || {},exposureQuestions:c.exposureQuestions || {},reviewQuestions:Array.isArray(c.reviewQuestions)?c.reviewQuestions:[]};if(c.cooldownMeta)prevHist.cooldownMeta=c.cooldownMeta;if(Array.isArray(c.incomingWrongs) && c.incomingWrongs.length)prevHist.incomingWrongs=c.incomingWrongs;if(c.assignedIncomingWrongs)prevHist.assignedIncomingWrongs=c.assignedIncomingWrongs;
    if(c.incomingReconciled)prevHist.incomingReconciled=true;
    delete c.incomingReconciled;delete c.assignedIncomingWrongs;
    c.history.push(clone(prevHist));c.round++;c.responses={};c.drafts={};c.completedAt='';c.dueDate='';c.reflection='';c.readDone=false;c.questionHints={};c.questionHelp={};c.usedHintCount=0;c.hintExamples={};c.hintUsed=false;c.teaching={stage:'concepts',example:0,practiceCount:1,selfCheck:'',visited:{}};delete c.reviewQuestions;delete c.cooldownMeta;delete c.routedDueRestore;c.incomingWrongs=[];if(id.slice(0,2)==='K:' && isUnifiedEnglishLesson(id.slice(2)) && global.Subjects && typeof Subjects.buildReviewQuestions==='function'){var kid=id.slice(2),RP=global.ReviewPolicy,prof=(RP && typeof RP.getReviewRoundProfile==='function')?RP.getReviewRoundProfile('english',kid,c):null;if(RP && typeof RP.getIncomingWrongs==='function' && (!prof || prof.mode!=='cooldown-reset')){c.incomingWrongs=RP.getIncomingWrongs('english',kid,c);}c.reviewQuestions=Subjects.buildReviewQuestions('english',kid,c);if(RP && typeof RP.consumeIncomingWrongs==='function'){RP.consumeIncomingWrongs('english',kid,c);}}return {ok:true};});}
  function previousRoundSummary(id){
    if(id.slice(0,2)!=='K:' || !global.Subjects || typeof Subjects.previousRoundSummary!=='function')return null;
    var kid=id.slice(2);
    return Subjects.previousRoundSummary('english',kid,context(id),function(qid){return D.questions[qid] || (Subjects.newQuestionById && Subjects.newQuestionById(qid)) || null;});
  }
  function audioEvent(id,mid,event){var k=id+'|'+mid,s=state();var a=s.audio[k] || (s.audio[k]={plays:0,ended:0});if(event==='play')a.plays++;if(event==='ended')a.ended++;a.lastAt=new Date().toISOString();Store.save();}
  function toBank(q){var opts={};(q.options || []).forEach(function(x,i){opts[(q.option_ids || [])[i] || String.fromCharCode(65+i)]=x;});return {question_id:q.id,version:q.version || 1,family_id:q.family_id || q.id,material_id:q.material_id || '',primary_knowledge_id:q.knowledge_id,knowledge_ids:[q.knowledge_id],question_type:q.type==='mcq'?'MCQ':q.type==='fill'?'FILL':'OPEN',stem:q.prompt,options:opts,correct_answer:q.type==='mcq'?q.answer_id:q.answer,accepted_answers:q.accepted || [],rubric:q.rubric || [],explanation:q.explain,difficulty:q.difficulty || 3,purpose:'PRACTICE',source_type:'AI_ORIGINAL',source_ref:D.meta.version,verification_status:'STRUCTURE_OK'};}
  var newBanks=Object.values(D.questions).map(toBank);
  if(global.QuestionEngine)QuestionEngine.registerCandidates(newBanks);
  function dailyQuestion(q){var v=clone(q);v.verification_status='STRUCTURE_OK';v.review=null;v.purpose='PRACTICE';return v;}
  function text(v){if(typeof v==='string')return v;if(Array.isArray(v))return v.map(text).join('\n');if(v && typeof v==='object')return Object.keys(v).map(function(k){return k+'：'+text(v[k]);}).join('\n');return v==null?'':String(v);}
  function lessonContent(l){return [{type:'text',title:l.title,body:l.what+'\n'+l.why},{type:'list',title:'本课规则与判断步骤',items:l.rules},{type:'list',title:'适用条件',items:Array.isArray(l.conditions)?l.conditions:[text(l.conditions)]},{type:'text',title:'结构与用法',body:text(l.formula)}].concat((l.examples || []).map(function(e){return {type:'example',en:e.en || e.sentence || '',zh:e.zh || e.translation || '',analysis:e.analysis || e.note || text(e)};}),[{type:'list',title:'易错点与纠正',items:(l.pitfalls || []).map(text)},{type:'text',title:'学习任务',body:l.practice_goal}]);}
  function materialContent(m){if(m.type==='listening')return [{type:'audio',material_id:m.id,title:m.title,audio:m.audio,transcript:m.transcript}];var out=[{type:'passage',material_id:m.id,title:m.title,body:m.body}];if(m.instruction)out.push({type:'text',body:text(m.instruction)});if(m.scaffold)out.push({type:'list',title:'写作搭建步骤（不是答案）',items:Array.isArray(m.scaffold)?m.scaffold:[text(m.scaffold)]});if(m.rubric)out.push({type:'list',title:'评价维度',items:m.rubric});if(m.model)out.push({type:'reference',material_id:m.id,title:'参考范文（先独立作答，再对照）',body:m.model});return out;}
  var original=global.CurriculumRuntime && CurriculumRuntime.buildTask;
  function makeStep(t,n,title,content,qs,type,mins){return {step_id:t.task_id+'-LOCAL-'+n,title:title,instruction:title,step_type:type,content:content,questions:qs,tier:'core',status:'READY',response:null,estimated_minutes:mins,completion_condition:qs.length?'all_questions_answered':'read'};}
  function buildTask(day,block,source,index,excluded,families){
    var binding=D.day_bindings[source.id];
    if(!binding){var legacy=original(day,block,source,index,excluded,families);
      // Legacy routes can select the new bank too. Attach the actual passage/audio, not just a blank.
      (legacy.steps || []).forEach(function(st){var mids=uniq((st.questions || []).map(function(q){return q.material_id;}).filter(function(mid){return !!D.materials[mid];}));mids.forEach(function(mid){if(!(st.content || []).some(function(c){return c.material_id===mid;})){st.content=(st.content || []).concat(materialContent(D.materials[mid]));}});});
      var needsPaper=(legacy.steps || []).some(function(st){return (st.content || []).some(function(c){return c.type==='gap' && c.mode==='USER_PAPER';});});if(needsPaper && legacy.status!=='COMPLETED'){legacy.readiness='BLOCKED';legacy.gap_reason='需导入本任务对应的真实试卷及答案；不能用空白记录或原创题代替真题。';}return legacy;}
    var excludedSet=new Set(excluded || []),familySet=new Set(families || []),kids=(binding.knowledge_ids || []).filter(Engine.dailyKnowledgeEnabled),mats=[],questions=[],cnt=binding.count;
    var t={task_id:'TASK-D'+String(day.day).padStart(3,'0')+'-'+String(index+1).padStart(2,'0'),source_task_id:source.id,title:source.text,block:block.name,block_kind:block.kind,task_type:'grammar',task_type_cn:'本地内容学习',word_ids:[],knowledge_ids:kids.slice(),estimated_minutes:source.minutes,core_minutes:0,status:'NOT_STARTED',readiness:'BLOCKED',steps:[],lesson_version:'2.0',content_revision:D.meta.version,date:day.date,actual_seconds:0};
    if(kids.length !== (binding.knowledge_ids || []).length){
      t.title=kids.map(function(k){return byLesson[k]?byLesson[k].title:k;}).join(' · ')+'（保留原任务ID，词汇/听力部分暂停）';
      t.daily_scope_note='仅安排未暂停的知识点；原计划与历史快照不改写。';
    }
    if(binding.kind==='materials'){
      mats=binding.material_ids.map(function(k){return D.materials[k];}).filter(Boolean);
      if(mats.length!==binding.material_ids.length){t.gap_reason='绑定材料缺失，已停止发布。';return t;}
      questions=mats.reduce(function(a,m){return a.concat(m.question_ids.map(function(k){return D.questions[k];}));},[]);
      if(questions.some(function(q){return excludedSet.has(q.id) || familySet.has(q.family_id);})){t.gap_reason='本组材料已在同日另一任务使用；不重复计算为新练习，可从课程内容页复习。';return t;}
      t.knowledge_ids=uniq(mats.reduce(function(a,m){return a.concat(m.knowledge_ids);},[]).concat(questions.map(function(q){return q.knowledge_id;})));
      t.task_type=mats.every(function(m){return m.type==='listening';})?'listening':mats[0].type;
      t.material_ids=mats.map(function(m){return m.id;});t.audio_verified=t.task_type==='listening'?mats.every(function(m){return m.audio_verified && m.audio_meta.bytes>0;}):undefined;
      var need=mats.reduce(function(n,m){return n+(m.type==='listening'?m.audio_meta.duration_seconds*2/60+m.question_ids.length*.6:m.type==='writing'?18:m.type==='continuation'?30:m.type==='reading'?12:m.type==='cloze'?18:m.type==='filling'?10:12);},0);
      if(need>source.minutes){t.gap_reason='本组完整材料约需 '+Math.ceil(need)+' 分钟，超过原任务 '+source.minutes+' 分钟预算；请从课程内容页单独学习，不压缩必要输出冒充完成。';return t;}
      mats.forEach(function(m,i){var qs=m.question_ids.map(function(k){return dailyQuestion(D.questions[k]);});t.steps.push(makeStep(t,i+1,'材料 '+(i+1)+' / '+mats.length+' · '+m.title,materialContent(m),qs,m.type==='listening'?'listening':'practice',Math.round(need/mats.length*10)/10));});
    }else{
      var reserved=new Set();Object.keys(D.day_bindings).filter(function(tid){return tid.indexOf('d'+day.day+'-')===0 && tid!==source.id && D.day_bindings[tid].kind==='materials';}).forEach(function(tid){D.day_bindings[tid].material_ids.forEach(function(mid){(D.materials[mid].question_ids || []).forEach(function(qid){reserved.add(qid);});});});
      var wanted=uniq(kids.reduce(function(a,k){return a.concat((byLesson[k] || {}).question_ids || []);},[]));
      var available=wanted.filter(function(k){var q=D.questions[k];return !excludedSet.has(k) && !familySet.has(q.family_id) && !reserved.has(k);}).map(function(k){return dailyQuestion(D.questions[k]);});
      if(source.id==='d9-b1-t1'){var legacyTask=original(day,block,source,index,excluded,families);available=(legacyTask.steps || []).reduce(function(a,st){return a.concat(st.questions || []);},[]).filter(function(q){return (q.question_id || '').indexOf('Q-STRUCT-')===0 && !excludedSet.has(q.question_id);}).map(dailyQuestion);}
      if(cnt && available.length<cnt){
        var old=QuestionEngine.pick({knowledgeIds:kids,excludeIds:(excluded || []).concat(wanted),excludeFamilies:families || [],count:cnt-available.length,allowTrial:true,purposes:['PRACTICE','LEARN','ASSESSMENT','EXAM_SIMULATION','REVIEW','DIAGNOSTIC']});
        available=available.concat(old.filter(function(q){return !q.material_id || !D.materials[q.material_id];}).map(function(q){return dailyQuestion(CurriculumRuntime.fromBank(q));}));
      }
      questions=available.slice(0,cnt || Math.min(4,available.length));
      if(!questions.length || (cnt && questions.length!==cnt)){t.gap_reason='目标知识点可用且同日未重复的题目只有 '+questions.length+' 道'+(cnt?'，未达到本任务 '+cnt+' 道':'')+'；不使用无关题凑数。可从课程内容页先学讲解。';return t;}
      var needQ=questions.reduce(function(n,q){return n+(q.type==='open'?4:1);},0),teachTime=binding.kind==='teach'?(source.id==='d9-b1-t1'?4:Math.min(10,kids.length*2+2)):0;
      if(teachTime+needQ+2>source.minutes){t.gap_reason='完整讲解与输出超出原任务预算；请从课程内容页学习，不自动减少题量。';return t;}
      if(teachTime)t.steps.push(makeStep(t,1,'先理解规则与例句',kids.reduce(function(a,k){return a.concat(byLesson[k]?lessonContent(byLesson[k]):[]);},[]),[],'explanation',teachTime));
      // Each question carries its full required context; never present isolated passage blanks.
      var groups=[];questions.forEach(function(q){var key=q.material_id || 'isolated',last=groups[groups.length-1];if(last && last.key===key)last.questions.push(q);else groups.push({key:key,questions:[q]});});
      groups.forEach(function(g){var m=D.materials[g.key];t.steps.push(makeStep(t,t.steps.length+1,'带着依据完成练习',m?materialContent(m):[],g.questions,'practice',g.questions.reduce(function(n,q){return n+(q.type==='open'?4:1);},0)));});
      t.steps.push(makeStep(t,t.steps.length+1,'写下判断依据和复习点',[{type:'gap',mode:'REFLECTION',label:'选一题写出判断依据，再说明一个适用条件（至少10字）。',required:true,min_length:10}],[],'reflection',2));
    }
    t.question_ids=questions.map(function(q){return q.question_id || q.id;});t.required_steps=t.steps.map(function(st){return st.step_id;});
    t.core_minutes=Math.round(t.steps.reduce(function(n,st){return n+st.estimated_minutes;},0)*10)/10;t.unallocated_minutes=Math.max(0,t.estimated_minutes-t.core_minutes);
    t.readiness='TRIAL_READY';t.gap_reason='已有实际讲解／完整材料、'+questions.length+' 道练习及解析；原创试用内容，未独立人工审校，不计正式掌握分。'+(questions.some(function(q){return exposed(q.id || q.question_id);})?' 包含已接触题，按复习理解。':'');
    return t;
  }
  if(original)CurriculumRuntime.buildTask=buildTask;
  function locked(t){return t.status==='COMPLETED' || t.status==='IN_PROGRESS' || (t.steps || []).some(function(st){return st.status==='COMPLETED' || st.teachingReady || st.teachingViewedAt || Object.keys(st.exposures || {}).length || (st.response && Object.keys(st.response).length) || (st.drafts && Object.values(st.drafts).some(Boolean));});}
  function needsDailyPolicyRefresh(n){
    var l=Lesson.getLesson(n);return !!(l && l.tasks.some(function(t){var kids=t.knowledge_ids || [];return !locked(t) && kids.some(Engine.dailyKnowledgeEnabled) && kids.some(function(k){return !Engine.dailyKnowledgeEnabled(k);});}));
  }
  function refreshDay(n){
    var old=Lesson.getLesson(n);if(!old)return Lesson.prepare(n);
    if(old.content_revision===D.meta.version && old.daily_policy_revision==='english-plan-20261003' && !needsDailyPolicyRefresh(n))return {ok:true,lesson:old,reused:true,changed:0};
    var day=Engine.day(n),fresh=clone(old),used=[],families=[],bySource={};old.tasks.forEach(function(t){bySource[t.source_task_id]=t;if(locked(t)){used=used.concat(t.question_ids || []);(t.steps || []).forEach(function(st){(st.questions || []).forEach(function(q){used.push(q.id || q.question_id);if(q.family_id)families.push(q.family_id);});});}});
    var changed=0,idx=0;fresh.tasks=[];
    day.blocks.forEach(function(b){b.tasks.forEach(function(s){var prior=bySource[s.id],built;
      if(!Engine.dailyTaskEnabled(s)){if(prior)fresh.tasks.push(clone(prior));idx++;return;}
      if(prior && locked(prior))built=clone(prior);else {built=buildTask(day,b,s,idx,used,families);changed++;var hist=Store.get().taskState['d'+n+'-'+s.id];if(hist && hist.done){built.status='COMPLETED';built.result={evaluation:'LEGACY_RECORDED',score_source:'legacy'};}}fresh.tasks.push(built);used=used.concat(built.question_ids || []);(built.steps || []).forEach(function(st){(st.questions || []).forEach(function(q){if(q.family_id)families.push(q.family_id);});});idx++;});});
    if(!changed)return {ok:true,lesson:old,changed:0};
    var test=CurriculumRuntime.validate(fresh);if(!test.passed)return {ok:false,reason:'安全校验未通过，旧课程没有改变：'+test.failed.join('；')};
    fresh.history=fresh.history || [];fresh.history.push({at:new Date().toISOString(),reason:'本地内容升级；只替换未开始任务',content_revision:D.meta.version,snapshot:{tasks:clone(old.tasks),cursor:clone(old.cursor || {})}});
    fresh.daily_policy_revision='english-plan-20261003';fresh.content_revision=D.meta.version;fresh.integrity=test;fresh.total_estimated_minutes=fresh.tasks.filter(Engine.dailyTaskEnabled).reduce(function(a,t){return a+(t.core_minutes || 0);},0);
    fresh.status=old.studiedAt?'IN_PROGRESS':'PARTIAL';fresh.failureReason='';fresh.preparedAt=new Date().toISOString();
    return Store.transaction(function(){Store.get().lessons[String(n)]=fresh;return {ok:true,lesson:fresh,changed:changed};});
  }
  function planKnowledgeIds(id) {
    var b=D.day_bindings[id],c=(global.TASK_CONTRACTS || {})[id] || {},m=(global.TASK_MATERIALS || {})[id];
    if(b) return b.kind==='materials'?uniq((b.material_ids || []).reduce(function(a,mid){var mat=D.materials[mid];return mat?a.concat(mat.knowledge_ids || [],(mat.question_ids || []).map(function(qid){return D.questions[qid] && D.questions[qid].knowledge_id;})):a;},[]).filter(Boolean)):(b.knowledge_ids || []).slice();
    return (m && !['explicit_word_rows','due_word_review','vocab_probe'].includes(c.generation_method)?m.knowledge_ids:c.knowledge_ids) || [];
  }
  function unplannedLessons() {
    var bound=new Set();Engine.allDays().forEach(function(d){d.blocks.forEach(function(b){b.tasks.forEach(function(t){planKnowledgeIds(t.id).forEach(function(k){bound.add(k);});});});});
    return D.lessons.filter(function(l){return Engine.dailyKnowledgeEnabled(l.id) && !bound.has(l.id);});
  }
  global.CourseContent={data:D,needsDailyPolicyRefresh:needsDailyPolicyRefresh,planKnowledgeIds:planKnowledgeIds,unplannedLessons:unplannedLessons,lesson:function(id){return byLesson[id];},context:context,selfCheck:selfCheck,learningCompletedAt:learningCompletedAt,questions:contextQuestions,unansweredQuestions:unansweredQuestions,previousRoundSummary:previousRoundSummary,materials:contextMaterials,submit:submit,gradeWithAI:gradeWithAI,reviewQuestion:reviewQuestion,revisionInfo:revisionInfo,finish:finish,retry:retry,hint:hint,recordQuestionHelp:recordQuestionHelp,getQuestionHelp:getQuestionHelp,exposeMaterial:exposeMaterial,materialReview:materialReview,reviewedExampleReferences:reviewedExampleReferences,exposeQuestion:exposeQuestion,exposed:exposed,audioEvent:audioEvent,audioState:function(id,mid){return state().audio[id+'|'+mid] || {};},answerLabel:answerLabel,refreshDay:refreshDay,lessonContent:lessonContent,materialContent:materialContent,normalize:normalize};
})(window);
