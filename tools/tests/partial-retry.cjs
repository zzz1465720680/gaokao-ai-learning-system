/**
 * tools/tests/partial-retry.cjs
 *
 * 错题定向补答（锁定已过得分点、只补答失分点）全链路回归测试：
 * 1. 英语 GRAM-0002-P08 三轮跨轮累积锁定闭环（CourseContent.gradeWithAI）
 * 2. 不吃老本严格判定（单待补点 partial 强制判错、双待补点 <80% 强制判错、满分通关）
 * 3. 手动切回整题重做（forceFullRetry: true）刷新各点状态
 * 4. 历史旧记录（缺 retry_prompt）、全错/无 rubric_results/fill 题无缝降级
 * 5. 理科 SubjectLearning.gradeWithAI 定向补答与 AI.gradeQuestion prompt/校验闭环
 * 6. LearningUI.partialRetryPanel 防剧透渲染、模式切换与 aiGradingCard 结果展示
 */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { makeRuntime, root } = require('./runtime.cjs');
const { createElement, collectText, findNode } = require('./dom-mock.cjs');

const results = [];
const plain = (x) => JSON.parse(JSON.stringify(x));

function test(name, fn) {
  return Promise.resolve()
    .then(() => fn())
    .then(() => {
      results.push({ name, passed: true });
      console.log('PASS', name);
    })
    .catch((err) => {
      results.push({ name, passed: false, error: err.stack });
      console.error('FAIL', name, err.stack);
    });
}

function createRuntime() {
  const c = makeRuntime().ctx;
  c.URL = URL;
  const files = [
    'js/data/physics.js',
    'js/data/math.js',
    'js/data/chemistry.js',
    'js/data/biology.js',
    'js/data/chinese.js',
    'js/data/unifiedLessons.js',
    'js/data/subjectConnections.js',
    'js/core/ai.js',
    'js/core/subjects.js',
    'js/core/review_selector.js',
    'js/data/courseContent.js',
    'js/core/course_content.js',
    'js/data/physicsChecks.js',
    'js/core/learning_checks.js',
    'js/core/remediation.js',
    'js/core/study_flow.js',
    'js/core/mastery.js'
  ];
  for (const rel of files) {
    const full = path.join(root, rel);
    if (fs.existsSync(full)) {
      vm.runInContext(fs.readFileSync(full, 'utf8'), c, { filename: rel });
    }
  }
  c.AI.isConfigured = () => true;
  c.AI.isAIReady = () => true;
  return c;
}

function makeFakeElement(tag) {
  return createElement(tag);
}

async function runAll() {
  console.log('=== 开始执行错题定向补答全链路回归测试 ===\n');

  const sampleQ = {
    id: 'GRAM-0002-P08',
    question_id: 'GRAM-0002-P08',
    type: 'open',
    reviewSource: 'wrong-retry',
    stem: '阅读长句并完成两项任务：（1）指出三个短语充当的句子成分；（2）写出核心主干并说明为什么形容词 open 不能删掉。',
    prompt: '阅读长句并完成两项任务：（1）指出三个短语充当的句子成分；（2）写出核心主干并说明为什么形容词 open 不能删掉。',
    answer: '标准答案含SVOC与宾补保护原则',
    max_score: 8,
    rubric: [
      '准确判定三个成分：两个时间状语与一个同位语（3 分）',
      '准确写出完整核心主干 Our headmaster kept the school library open（2 分）',
      '依据 SVOC 框架与宾补保护原则说明 open 充当宾语补足语不可删去（3 分）'
    ]
  };

  await test('1. 三轮跨轮累积锁定与合并落盘（复刻 GRAM-0002-P08 场景）', async () => {
    const c = createRuntime();
    const ctx = {
      round: 2,
      history: [
        {
          round: 1,
          responses: {
            'GRAM-0002-P08': {
              type: 'open',
              value: '定语；同位语；后置状语\nour headmaster kept the school library open',
              correct: false,
              aiGrading: {
                correct: false,
                score: { earned: 2, total: 8, percentage: 25 },
                rubric_results: [
                  { criterion: sampleQ.rubric[0], status: 'miss', earned: 0, total: 3, comment: '时间状语误判', retry_prompt: '完成第(1)问：指出三个短语分别充当什么句子成分' },
                  { criterion: sampleQ.rubric[1], status: 'hit', earned: 2, total: 2, comment: '主干完整' },
                  { criterion: sampleQ.rubric[2], status: 'miss', earned: 0, total: 3, comment: '未作答', retry_prompt: '完成第(2)问后半部分：说明为什么形容词 open 不能删掉' }
                ]
              }
            }
          }
        }
      ],
      responses: {},
      drafts: {}
    };

    // 第 2 轮计划：应锁定点 2（2分），待补答点 1 + 点 3（6分）
    const planR2 = c.Subjects.getPartialRetryPlan('english', 'GRAM-0002', ctx, sampleQ);
    assert.equal(planR2.eligible, true);
    assert.equal(planR2.lockedItems.length, 1);
    assert.equal(planR2.lockedItems[0].index, 1);
    assert.equal(planR2.lockedScore, 2);
    assert.equal(planR2.pendingItems.length, 2);
    assert.deepEqual(plain(planR2.pendingItems.map((x) => x.index)), [0, 2]);
    assert.equal(planR2.pendingScore, 6);
    assert.equal(planR2.hasRetryPrompts, true);
    assert.ok(planR2.lastAnswer.includes('kept the school library open'));

    // 模拟第 2 轮补答：点 1 过（3/3），点 3 仍 partial（1/3）
    const mergedR2 = c.Subjects.mergePartialRetryGrading(sampleQ, planR2, {
      correct: false,
      score: { earned: 4, total: 6, percentage: 67 },
      rubric_results: [
        { criterion: sampleQ.rubric[0], status: 'hit', earned: 3, total: 3, comment: '三个成分全部正确' },
        { criterion: sampleQ.rubric[2], status: 'partial', earned: 1, total: 3, comment: '理由未展开', retry_prompt: '补全说明 open 不可删去的句法理由与删去后的语义影响' }
      ],
      thought: '第(1)问已掌握，第(2)问理由仍偏简略。',
      solution: '规范解答',
      standard_answer: sampleQ.answer
    });
    assert.equal(mergedR2.correct, false);
    assert.deepEqual(plain(mergedR2.score), { earned: 6, total: 8, percentage: 75 });
    assert.equal(mergedR2.rubric_results.length, 3);
    assert.equal(mergedR2.rubric_results[0].status, 'hit');
    assert.equal(mergedR2.rubric_results[0].carriedOver, false);
    assert.equal(mergedR2.rubric_results[1].carriedOver, true);
    assert.equal(mergedR2.rubric_results[2].status, 'partial');
    assert.equal(mergedR2.rubric_results[2].retry_prompt, '补全说明 open 不可删去的句法理由与删去后的语义影响');

    // 推进到第 3 轮：应跨轮累积锁定点 1 + 点 2（5分），仅剩点 3（3分）待补答！
    ctx.history.push({
      round: 2,
      responses: {
        'GRAM-0002-P08': {
          type: 'open',
          value: '时间状语；同位语；时间状语\nopen是宾补不能删',
          correct: mergedR2.correct,
          aiGrading: mergedR2
        }
      }
    });
    ctx.round = 3;
    const planR3 = c.Subjects.getPartialRetryPlan('english', 'GRAM-0002', ctx, sampleQ);
    assert.equal(planR3.eligible, true);
    assert.deepEqual(plain(planR3.lockedItems.map((x) => x.index)), [0, 1]);
    assert.equal(planR3.lockedScore, 5);
    assert.deepEqual(plain(planR3.pendingItems.map((x) => x.index)), [2]);
    assert.equal(planR3.pendingScore, 3);
    assert.equal(planR3.pendingItems[0].retryPrompt, '补全说明 open 不可删去的句法理由与删去后的语义影响');
  });

  await test('2. 「不吃老本」严格判定：单待补点拿 2/3 强制判错，拿 3/3 才通关', async () => {
    const c = createRuntime();
    const ctx = {
      round: 3,
      history: [{
        round: 2,
        responses: {
          'GRAM-0002-P08': {
            type: 'open',
            value: '时间状语；同位语；时间状语\n主干正确\nopen不能删',
            correct: false,
            aiGrading: {
              correct: false,
              score: { earned: 6, total: 8, percentage: 75 },
              rubric_results: [
                { criterion: sampleQ.rubric[0], status: 'hit', earned: 3, total: 3, comment: 'ok' },
                { criterion: sampleQ.rubric[1], status: 'hit', earned: 2, total: 2, comment: 'ok' },
                { criterion: sampleQ.rubric[2], status: 'partial', earned: 1, total: 3, comment: '缺理由' }
              ]
            }
          }
        }
      }]
    };
    const plan = c.Subjects.getPartialRetryPlan('english', 'GRAM-0002', ctx, sampleQ);
    assert.equal(plan.eligible, true);
    assert.equal(plan.pendingItems.length, 1);

    // 即使 AI 心软给了 correct: true，只要这 1 条待补点是 2/3 (partial)，前端必须硬性判错（不吃前 5 分老本）
    const cheated = c.Subjects.mergePartialRetryGrading(sampleQ, plan, {
      correct: true,
      score: { earned: 2, total: 3, percentage: 67 },
      rubric_results: [
        { criterion: sampleQ.rubric[2], status: 'partial', earned: 2, total: 3, comment: '仍缺句意残缺说明' }
      ],
      thought: '接近完整',
      solution: '解答',
      standard_answer: sampleQ.answer
    });
    assert.equal(cheated.correct, false);
    assert.equal(cheated.correctAdjusted, true);
    assert.equal(cheated.score.earned, 7);
    assert.equal(cheated.score.total, 8);
    assert.equal(cheated.partialRetry.pendingScore.earned, 2);
    assert.equal(cheated.partialRetry.pendingScore.total, 3);

    // 拿满分 3/3 hit 后正式通关
    const passed = c.Subjects.mergePartialRetryGrading(sampleQ, plan, {
      correct: true,
      score: { earned: 3, total: 3, percentage: 100 },
      rubric_results: [
        { criterion: sampleQ.rubric[2], status: 'hit', earned: 3, total: 3, comment: '论证完整' }
      ],
      thought: '完全掌握',
      solution: '解答',
      standard_answer: sampleQ.answer
    });
    assert.equal(passed.correct, true);
    assert.deepEqual(plain(passed.score), { earned: 8, total: 8, percentage: 100 });
  });

  await test('3. 存量历史旧记录（缺 retry_prompt）兼容 + 非适用场景无缝降级', async () => {
    const c = createRuntime();
    // 3a. 存量旧记录无 retry_prompt，但有 rubric_results -> 仍可定向补答，hasRetryPrompts === false
    const legacyCtx = {
      round: 3,
      history: [{
        round: 2,
        responses: {
          'GRAM-0002-P08': {
            type: 'open',
            value: '旧作答',
            correct: false,
            aiGrading: {
              correct: false,
              rubric_results: [
                { criterion: sampleQ.rubric[0], status: 'hit', earned: 3, total: 3, comment: 'ok' },
                { criterion: sampleQ.rubric[1], status: 'hit', earned: 2, total: 2, comment: 'ok' },
                { criterion: sampleQ.rubric[2], status: 'miss', earned: 0, total: 3, comment: '漏了' }
              ]
            }
          }
        }
      }]
    };
    const legacyPlan = c.Subjects.getPartialRetryPlan('english', 'GRAM-0002', legacyCtx, sampleQ);
    assert.equal(legacyPlan.eligible, true);
    assert.equal(legacyPlan.hasRetryPrompts, false);
    assert.equal(legacyPlan.lockedItems.length, 2);
    assert.equal(legacyPlan.pendingItems.length, 1);

    // 3b. 全错（0 条 hit） -> 降级整题重做
    const allMissCtx = {
      round: 2,
      history: [{
        round: 1,
        responses: {
          'GRAM-0002-P08': {
            type: 'open',
            value: '乱写',
            correct: false,
            aiGrading: {
              correct: false,
              rubric_results: [
                { criterion: sampleQ.rubric[0], status: 'miss', earned: 0, total: 3 },
                { criterion: sampleQ.rubric[1], status: 'partial', earned: 1, total: 2 },
                { criterion: sampleQ.rubric[2], status: 'miss', earned: 0, total: 3 }
              ]
            }
          }
        }
      }]
    };
    assert.equal(c.Subjects.getPartialRetryPlan('english', 'GRAM-0002', allMissCtx, sampleQ).eligible, false);

    // 3c. fill 题或非 wrong-retry 新题 -> 不触发定向补答
    const fillQ = Object.assign({}, sampleQ, { type: 'fill' });
    assert.equal(c.Subjects.getPartialRetryPlan('english', 'GRAM-0002', legacyCtx, fillQ).eligible, false);
    const freshQ = Object.assign({}, sampleQ, { reviewSource: 'retest' });
    assert.equal(c.Subjects.getPartialRetryPlan('english', 'GRAM-0002', legacyCtx, freshQ).eligible, false);
  });

  await test('4. 手动切回整题重做（forceFullRetry: true）后刷新锁定集合', async () => {
    const c = createRuntime();
    // 第 1 轮点 1 对、点 2 错、点 3 对；第 2 轮用户切回整题重做，结果点 1 反而写错了、点 2 对了
    const ctx = {
      round: 3,
      history: [
        {
          round: 1,
          responses: {
            'GRAM-0002-P08': {
              type: 'open',
              value: 'r1',
              correct: false,
              aiGrading: {
                correct: false,
                rubric_results: [
                  { criterion: sampleQ.rubric[0], status: 'hit', earned: 3, total: 3 },
                  { criterion: sampleQ.rubric[1], status: 'miss', earned: 0, total: 2 },
                  { criterion: sampleQ.rubric[2], status: 'hit', earned: 3, total: 3 }
                ]
              }
            }
          }
        },
        {
          round: 2,
          responses: {
            'GRAM-0002-P08': {
              type: 'open',
              value: 'r2-full',
              correct: false,
              aiGrading: {
                correct: false,
                // 无 partialRetry 标记 -> 整题重做
                rubric_results: [
                  { criterion: sampleQ.rubric[0], status: 'miss', earned: 0, total: 3 },
                  { criterion: sampleQ.rubric[1], status: 'hit', earned: 2, total: 2 },
                  { criterion: sampleQ.rubric[2], status: 'hit', earned: 3, total: 3 }
                ]
              }
            }
          }
        }
      ]
    };
    const plan = c.Subjects.getPartialRetryPlan('english', 'GRAM-0002', ctx, sampleQ);
    assert.equal(plan.eligible, true);
    assert.deepEqual(plain(plan.lockedItems.map((x) => x.index)), [1, 2]);
    assert.deepEqual(plain(plan.pendingItems.map((x) => x.index)), [0]);
  });

  await test('5. AI.gradeQuestion 定向补答 prompt 组装与单点硬性校验 + CourseContent/Subjects 双通道贯通', async () => {
    const c = createRuntime();
    let capturedMessages = null;
    // 拦截 fetch 模拟本地 AI 响应，同时校验发送给 AI 的 system/user prompt
    c.fetch = async (url, init) => {
      const body = JSON.parse(init.body);
      capturedMessages = body.messages;
      const payload = {
        ok: true,
        data: {
          content: JSON.stringify({
            correct: true,
            score: { earned: 2, total: 3 },
            rubric_results: [
              {
                criterion: sampleQ.rubric[2],
                status: 'partial',
                earned: 2,
                total: 3,
                comment: '只写了宾补未解释删去后句意残缺',
                retry_prompt: '说明删去 open 后对原句意思造成的影响'
              }
            ],
            thought: '还差删去后的语义影响。',
            solution: '规范解答',
            standard_answer: sampleQ.answer
          }),
          model: 'mock-ok'
        }
      };
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify(payload),
        json: async () => payload
      };
    };

    const aiRes = await c.AI.gradeQuestion({
      subject: 'english',
      questionType: 'open',
      stem: sampleQ.stem,
      standardAnswer: sampleQ.answer,
      rubric: sampleQ.rubric,
      maxScore: 8,
      studentAnswer: 'open 是宾语补足语',
      partialRetry: {
        lockedRubrics: [sampleQ.rubric[0], sampleQ.rubric[1]],
        pendingRubrics: [sampleQ.rubric[2]],
        pendingMaxScore: 3,
        fullMaxScore: 8
      }
    });
    assert.equal(aiRes.ok, true);
    // AI 返回 correct:true 但单待补点只拿 2/3 -> AI.gradeQuestion 兜底强制纠错为 false
    assert.equal(aiRes.data.correct, false);
    assert.equal(aiRes.data.correctAdjusted, true);
    assert.equal(aiRes.data.rubric_results[0].retry_prompt, '说明删去 open 后对原句意思造成的影响');
    assert.ok(capturedMessages[0].content.includes('定向补答模式'));
    assert.ok(capturedMessages[1].content.includes('本次待补答总分】：3 分'));
    assert.ok(capturedMessages[1].content.includes('上轮已过要点（免重写'));

    // 再测试 CourseContent.gradeWithAI（英语）与 Subjects.gradeWithAI（数学）调用通道
    const enCtx = c.CourseContent.context('K:GRAM-0002');
    const enQ = c.CourseContent.questions('K:GRAM-0002').find((x) => x.id === 'GRAM-0002-P08');
    assert.ok(enQ, '应能找到 GRAM-0002-P08');
    enCtx.round = 2;
    enCtx.history = [{
      round: 1,
      responses: {
        'GRAM-0002-P08': {
          type: 'open',
          value: '上轮原文',
          correct: false,
          aiGrading: {
            correct: false,
            rubric_results: [
              { criterion: enQ.rubric[0], status: 'hit', earned: 3, total: 3 },
              { criterion: enQ.rubric[1], status: 'hit', earned: 3, total: 3 },
              { criterion: enQ.rubric[2], status: 'miss', earned: 0, total: 2, retry_prompt: '说明 open 为何不能删' }
            ]
          }
        }
      }
    }];
    enCtx.reviewQuestions = [Object.assign({}, enQ, { reviewSource: 'wrong-retry' })];
    enCtx.responses = {};

    let capturedGradeParams = null;
    c.AI.gradeQuestion = async (params) => {
      capturedGradeParams = params;
      return {
        ok: true,
        data: {
          correct: true,
          score: { earned: 2, total: 2, percentage: 100 },
          rubric_results: [{ criterion: enQ.rubric[2], status: 'hit', earned: 2, total: 2, comment: '完整准确' }],
          thought: '已彻底补齐。',
          solution: '规范解答',
          standard_answer: enQ.answer
        }
      };
    };

    const enRes = await c.CourseContent.gradeWithAI('K:GRAM-0002', 'GRAM-0002-P08', 'open在SVOC中作宾补，删去后句意残缺', 2);
    assert.equal(enRes.ok, true);
    assert.ok(capturedGradeParams.partialRetry, '英语通道应传递 partialRetry');
    assert.equal(capturedGradeParams.partialRetry.pendingRubrics.length, 1);
    assert.equal(capturedGradeParams.partialRetry.pendingMaxScore, 2);
    assert.equal(enRes.data.correct, true);
    assert.deepEqual(plain(enRes.data.score), { earned: 8, total: 8, percentage: 100 });
    assert.equal(enRes.data.partialRetry.mode, 'partial');
    assert.equal(enRes.data.rubric_results.filter((x) => x.carriedOver).length, 2);

    // 验证理科通道（Subjects.gradeWithAI）：定向补答与 forceFullRetry: true
    const mathApi = c.SubjectLearning.get('math');
    const mathCtx = mathApi.context('MATH-ALG-0002');
    const mathQs = mathApi.questionIds('MATH-ALG-0002').map((qid) => mathApi.question('MATH-ALG-0002', qid));
    const mathQ = mathQs.find((x) => x && x.type === 'open' && Array.isArray(x.rubric) && x.rubric.length >= 2);
    assert.ok(mathQ, '应能找到 MATH-ALG-0002 含多条 rubric 的 open 题');
    mathCtx.round = 2;
    mathCtx.history = [{
      round: 1,
      responses: {
        [mathQ.id]: {
          type: 'open',
          value: '上轮数学作答',
          correct: false,
          aiGrading: {
            correct: false,
            rubric_results: mathQ.rubric.map((rb, idx) => ({
              criterion: rb,
              status: idx === 0 ? 'hit' : 'miss',
              earned: idx === 0 ? 2 : 0,
              total: 2
            }))
          }
        }
      }
    }];
    mathCtx.reviewQuestions = [Object.assign({}, mathQ, { reviewSource: 'wrong-retry' })];
    mathCtx.responses = {};
    capturedGradeParams = null;
    await mathApi.gradeWithAI('MATH-ALG-0002', mathQ.id, '完整重写全部步骤', 2, { forceFullRetry: true });
    assert.equal(capturedGradeParams.partialRetry, undefined, 'forceFullRetry=true 不应传 partialRetry');

    // 再切到第 3 轮验证理科默认启用定向补答
    const mathCtx3 = mathApi.context('MATH-ALG-0002');
    mathCtx3.responses = {};
    mathCtx3.round = 3;
    capturedGradeParams = null;
    c.AI.gradeQuestion = async (params) => {
      capturedGradeParams = params;
      return {
        ok: true,
        data: {
          correct: true,
          score: { earned: params.partialRetry.pendingMaxScore, total: params.partialRetry.pendingMaxScore, percentage: 100 },
          rubric_results: params.partialRetry.pendingRubrics.map((rb) => ({ criterion: rb, status: 'hit', earned: 2, total: 2, comment: '准确' })),
          thought: '已补齐',
          solution: '规范解答',
          standard_answer: mathQ.answer
        }
      };
    };
    const mathRes = await mathApi.gradeWithAI('MATH-ALG-0002', mathQ.id, '补答后续小问', 3);
    assert.equal(mathRes.ok, true);
    assert.ok(capturedGradeParams.partialRetry, '理科默认通道应启用定向补答');
    assert.equal(capturedGradeParams.partialRetry.lockedRubrics.length, 1);
    assert.equal(capturedGradeParams.partialRetry.pendingRubrics.length, mathQ.rubric.length - 1);
    assert.equal(mathRes.data.correct, true);
    assert.equal(mathRes.data.partialRetry.mode, 'partial');
  });

  await test('6. LearningUI.partialRetryPanel 防剧透渲染、模式切换与 aiGradingCard 展示', async () => {
    const c = createRuntime();
    c.document = {
      createElement: (tag) => makeFakeElement(tag),
      createTextNode: (t) => ({ textContent: String(t || '') })
    };
    c.UI = {
      h(sel, attrs, children) {
        if (Array.isArray(attrs)) { children = attrs; attrs = {}; }
        attrs = attrs || {};
        const parts = sel.split('.');
        const el = makeFakeElement(parts[0] || 'div');
        for (let i = 1; i < parts.length; i++) el.classList.add(parts[i]);
        if (attrs.text != null) el.textContent = String(attrs.text);
        if (attrs.onclick) el.onclick = attrs.onclick;
        if (attrs.disabled) el.disabled = true;
        if (Array.isArray(children)) {
          for (const ch of children) if (ch) el.appendChild(ch);
        }
        return el;
      },
      clear(el) { el.children = []; },
      append(el, ch) { if (ch) el.appendChild(ch); },
      toast() {},
      empty() { return makeFakeElement('div'); }
    };
    c.Pages = { kb: {}, courses: {} };
    c.App = { go() {}, rerender() {} };
    vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/pages-library.js'), 'utf8'), c, { filename: 'js/ui/pages-library.js' });

    const planWithPrompt = {
      eligible: true,
      totalCount: 3,
      fullMaxScore: 8,
      lockedScore: 5,
      pendingScore: 3,
      lockedItems: [
        { index: 0, criterion: sampleQ.rubric[0], total: 3 },
        { index: 1, criterion: sampleQ.rubric[1], total: 2 }
      ],
      pendingItems: [
        { index: 2, criterion: sampleQ.rubric[2], total: 3, retryPrompt: '说明为什么形容词 open 不能在缩句时删掉' }
      ],
      lastAnswer: '时间状语；同位语；时间状语\nopen是宾补'
    };

    let lastMode = null;
    const panel = c.LearningUI.partialRetryPanel(planWithPrompt, {
      onModeChange: (isFull) => { lastMode = isFull; }
    });
    const text1 = collectText(panel);
    assert.ok(text1.includes('定向补答 · 已过 2 / 3 项'));
    assert.ok(text1.includes('说明为什么形容词 open 不能在缩句时删掉'));
    // 防剧透红线：绝不能出现未过点的原 rubric 答案关键词！
    assert.equal(text1.includes('宾补保护原则'), false, '严禁泄露未过点 rubric 原文');
    assert.equal(text1.includes('SVOC'), false, '严禁泄露未过点 rubric 答案框架');

    // 上轮作答默认折叠（details.open === false）
    const prevDetails = findNode(panel, (n) => n.tagName === 'DETAILS');
    assert.ok(prevDetails);
    assert.equal(prevDetails.open, false);

    // 切换整题重做 -> 切回定向补答
    const toggleBtn = findNode(panel, (n) => n.tagName === 'BUTTON' && n.textContent === '改为整题重做');
    assert.ok(toggleBtn);
    toggleBtn.onclick();
    assert.equal(panel.isForceFull(), true);
    assert.equal(lastMode, true);
    const backBtn = findNode(panel, (n) => n.tagName === 'BUTTON' && n.textContent === '切回仅补失分点');
    assert.ok(backBtn);
    backBtn.onclick();
    assert.equal(panel.isForceFull(), false);
    assert.equal(lastMode, false);

    // 存量旧记录无 retryPrompt -> 展示反向排除提示且依然零剧透
    const planFallback = Object.assign({}, planWithPrompt, {
      pendingItems: [{ index: 2, criterion: sampleQ.rubric[2], total: 3, retryPrompt: '' }]
    });
    const panelFallback = c.LearningUI.partialRetryPanel(planFallback);
    const textFallback = collectText(panelFallback);
    assert.ok(textFallback.includes('免重写；请对照上方原题'));
    assert.equal(textFallback.includes('宾补保护原则'), false, '降级模式也严禁泄露未过 rubric');

    // aiGradingCard 展示合并得分与「上轮已过」标签
    const card = c.LearningUI.aiGradingCard(sampleQ, {
      correct: true,
      score: { earned: 8, total: 8, percentage: 100 },
      partialRetry: {
        mode: 'partial',
        lockedScore: 5,
        pendingScore: { earned: 3, total: 3, percentage: 100 }
      },
      rubric_results: [
        { criterion: sampleQ.rubric[0], status: 'hit', earned: 3, total: 3, carriedOver: true },
        { criterion: sampleQ.rubric[1], status: 'hit', earned: 2, total: 2, carriedOver: true },
        { criterion: sampleQ.rubric[2], status: 'hit', earned: 3, total: 3, comment: '论证完整', carriedOver: false }
      ],
      solution: '规范解析',
      standard_answer: sampleQ.answer
    }, 'open在SVOC中作宾补，删去后句意残缺', true);
    const cardText = collectText(card);
    assert.ok(cardText.includes('✓ 定向补答已通关'));
    assert.ok(cardText.includes('合并得分：8 / 8 分'));
    assert.ok(cardText.includes('本次补答得分：3 / 3 分'));
    assert.ok(cardText.includes('上轮已过'));
    assert.ok(cardText.includes('本次补答作答：'));
  });

  await test('7. 单调锁定守卫：历史已拿满(hit)的小问，在后续非显式整题重做轮次因未写被判缺答 miss 时保留锁定不回退', async () => {
    const c = createRuntime();
    // 复刻 MATH-LOGIC-0002-P03：第 1 轮点 1(idx=1) 已过，第 2 轮学生只重答其余问、未重写点 1 导致全题批改给点 1 标了缺答 miss
    const ctx = {
      round: 3,
      history: [
        {
          round: 1,
          responses: {
            'GRAM-0002-P08': {
              type: 'open', value: 'r1', correct: false,
              aiGrading: {
                correct: false,
                rubric_results: [
                  { criterion: sampleQ.rubric[0], status: 'miss', earned: 0, total: 3, comment: '判错' },
                  { criterion: sampleQ.rubric[1], status: 'hit', earned: 2, total: 2, comment: '正确' },
                  { criterion: sampleQ.rubric[2], status: 'miss', earned: 0, total: 3, comment: '缺理由' }
                ]
              }
            }
          }
        },
        {
          round: 2,
          responses: {
            'GRAM-0002-P08': {
              type: 'open', value: 'r2', correct: false,
              aiGrading: {
                correct: false,
                rubric_results: [
                  { criterion: sampleQ.rubric[0], status: 'hit', earned: 3, total: 3, comment: '本轮补对' },
                  { criterion: sampleQ.rubric[1], status: 'miss', earned: 0, total: 2, comment: '未作答该问' },
                  { criterion: sampleQ.rubric[2], status: 'partial', earned: 1, total: 3, comment: '仍不完整' }
                ]
              }
            }
          }
        }
      ]
    };
    const plan = c.Subjects.getPartialRetryPlan('english', 'GRAM-0002', ctx, sampleQ);
    assert.equal(plan.eligible, true);
    assert.deepEqual(plain(plan.lockedItems.map((x) => x.index)), [0, 1], '点 0 新过且点 1 历史 hit 不被缺答 miss 抹掉');
    assert.deepEqual(plain(plan.pendingItems.map((x) => x.index)), [2]);
  });

  await test('8. 存量脏数据防护：历史 hit(1/2) 绝不锁定或静默提分 + 多点补答含 miss/error 强制不通关', async () => {
    const c = createRuntime();
    // 复刻 C1 脏记录：点 0 满分 hit(3/3)，点 1 误标 hit 但实际 earned=1 < total=2，点 2 误标 partial 但 earned=0
    const dirtyCtx = {
      round: 2,
      history: [
        {
          round: 1,
          responses: {
            'GRAM-0002-P08': {
              type: 'open', value: 'dirty-r1', correct: false,
              aiGrading: {
                correct: false,
                rubric_results: [
                  { criterion: sampleQ.rubric[0], status: 'hit', earned: 3, total: 3, comment: '全对' },
                  { criterion: sampleQ.rubric[1], status: 'hit', earned: 1, total: 2, comment: '酌情扣1分' },
                  { criterion: sampleQ.rubric[2], status: 'partial', earned: 0, total: 3, comment: '整体不成立' }
                ]
              }
            }
          }
        }
      ]
    };
    const plan = c.Subjects.getPartialRetryPlan('english', 'GRAM-0002', dirtyCtx, sampleQ);
    assert.equal(plan.eligible, true);
    assert.deepEqual(plain(plan.lockedItems.map((x) => x.index)), [0], '仅真正满分的点 0 可锁定，hit(1/2) 绝不能锁定');
    assert.deepEqual(plain(plan.pendingItems.map((x) => x.index)), [1, 2], 'hit(1/2) 必须留在待补列表中');
    assert.equal(plan.lockedScore, 3, 'lockedScore 不得把 1/2 静默提分为 2/2');
    assert.equal(plan.pendingScore, 5);

    // 多点补答（1 分 + 4 分 = 5 分）：模型给 4/5 = 80% 且 correct=true，但含 0 分 miss -> 必须由 miss 门禁独立拦下
    const plan80Miss = {
      eligible: true,
      totalCount: 3,
      fullMaxScore: 8,
      lockedScore: 3,
      pendingScore: 5,
      lockedItems: [{ index: 0, criterion: sampleQ.rubric[0], total: 3, comment: '已过', lockedRound: 1 }],
      pendingItems: [
        { index: 1, criterion: sampleQ.rubric[1], total: 1, retryPrompt: '核对第2点' },
        { index: 2, criterion: sampleQ.rubric[2], total: 4, retryPrompt: '核对第3点' }
      ]
    };
    const mergedWithMiss = c.Subjects.mergePartialRetryGrading(sampleQ, plan80Miss, {
      correct: true,
      score: { earned: 4, total: 5 },
      rubric_results: [
        { criterion: sampleQ.rubric[1], status: 'miss', earned: 0, total: 1, comment: '未答' },
        { criterion: sampleQ.rubric[2], status: 'hit', earned: 4, total: 4, comment: '全对' }
      ],
      thought: '漏补一点'
    });
    assert.equal(mergedWithMiss.correct, false, '多点补答含 0 分 miss 即使 4/5(80%) 也绝不能通关');

    const mergedWithErrSpan = c.Subjects.mergePartialRetryGrading(sampleQ, plan, {
      correct: true,
      score: { earned: 4, total: 5 },
      rubric_results: [
        { criterion: sampleQ.rubric[1], status: 'partial', earned: 1, total: 2, comment: '有逻辑错' },
        { criterion: sampleQ.rubric[2], status: 'hit', earned: 3, total: 3, comment: '全对' }
      ],
      mistake_spans: [{ quote: '错误片段', level: 'error', tag: '逻辑反转' }],
      thought: '有实质错误'
    });
    assert.equal(mergedWithErrSpan.correct, false, '多点补答含 error 级错处即使 80% 也绝不能通关');
  });

  const failed = results.filter((r) => !r.passed);
  console.log(`\n总计 ${results.length} 项测试：通过 ${results.length - failed.length}，失败 ${failed.length}`);
  if (failed.length) process.exit(1);
}

runAll();
