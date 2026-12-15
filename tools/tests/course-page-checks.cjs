/* 从实际页面检查已完成任务的返回入口，以及当前课型对应的必做门禁。 */
const assert = require('node:assert/strict');

function returnToToday(c, allDone = true) {
  const stage = c.document.querySelector('#view .completion-next-stage');
  assert.ok(stage, '完成页应提供下一步');
  const back = stage.querySelector('.completion-primary-wrap button');
  assert.ok(back && !back.disabled);
  assert.equal(back.firstElementChild.textContent, allDone ? '返回今天，查看今日成果' : '返回今日安排');
  back.click();
  assert.equal(c.currentPage, 'today');
  assert.ok(c.document.querySelector('#view .nav-tasks-card'));
}

function assertFirstLesson(c, sid, id) {
  const view = c.document.getElementById('view');
  const player = view.querySelector('.unified-lesson-player');
  assert.ok(player && !player.classList.contains('unified-review-player'), id + ' 应进入首学播放器');
  assert.equal(player.getAttribute('data-subject'), sid, id);
  assert.equal(view.querySelectorAll('.teaching-stages,.science-mode,.science-self-review,.self-check-actions').length, 0, id);
  if (sid === 'chinese') {
    assert.ok(player.querySelector('.chinese-dual-left') && player.querySelector('.chinese-dual-right'), id);
  } else {
    assert.equal(player.querySelectorAll(':scope > .lesson-part').length, 5, id);
  }
  const ids = Array.from(player.querySelectorAll('[data-question-id]'), n => n.getAttribute('data-question-id'));
  const required = sid === 'english' ? c.CourseContent.unansweredQuestions('K:' + id) :
    c.SubjectLearning.get(sid).unansweredRequiredIds(id);
  assert.ok(required.length > 0, id + ' 首学应有必做题');
  assert.deepEqual(ids, Array.from(required, q => q.id || q), id + ' 必做题与答题区按序对应');
  const finish = [...view.querySelectorAll('.science-finish-form button')].filter(b => b.textContent.startsWith('完成本课学习'));
  assert.equal(finish.length, 1, id);
  assert.ok(finish[0].disabled, id + ' 未答完不能结课');
  assert.ok(finish[0].textContent.includes('还剩 ' + required.length + ' 题必做'), id);
}

module.exports = { returnToToday, assertFirstLesson };
