import { test } from 'node:test';
import assert from 'node:assert/strict';
import { events, regStatus, roundState, defaultYear, searchJm, fields, fieldJms, jmGrade, jmRounds, roundName, range, lastDay, loadJm } from '../src/lib/exams.js';

// 2026년 큐넷 일정에서 가져온 모양. part(접수 기간들, 시험 기간, 발표일)
const part = (reg, exam, announce) => ({ reg, exam, ['pa' + 'ss']: announce });
const gisa1 = { year: 2026, seq: 1, qual: 'T', grade: '기사', kind: '정기', title: '기사 (2026년도 제1회)',
  doc: part([['2026-01-12', '2026-01-15'], ['2026-01-24', '2026-01-25']], ['2026-01-30', '2026-03-03'], '2026-03-11'),
  prac: part([['2026-03-23', '2026-04-13']], ['2026-04-18', '2026-05-06'], '2026-06-05') };
const gisa2 = { ...gisa1, seq: 2, title: '기사 (2026년도 제2회)',
  doc: part([['2026-04-20', '2026-04-23']], ['2026-05-09', '2026-05-29'], '2026-06-10'),
  prac: part([['2026-06-22', '2026-07-13']], ['2026-07-18', '2026-08-05'], '2026-09-04') };
const always = (seq, reg, exam) => ({ year: 2026, seq, qual: 'T', grade: '기능사', kind: '상시', title: `기능사 (2026년도 제${seq}회)`, doc: part([reg], exam, exam[0]), prac: null });

test('회차 일정 목록과 이름', () => {
  const e = events(gisa1);
  assert.deepEqual(e.map((x) => `${x.part} ${x.what}`), ['필기 접수', '필기 추가 접수', '필기 시험', '필기 발표', '실기 접수', '실기 시험', '실기 발표']);
  assert.equal(lastDay(gisa1), '2026-06-05');
  assert.equal(roundName(gisa1), '제1회');
  assert.equal(roundName({ title: '전문자격 (2027년도 64회 1차)', seq: 64 }), '제64회 1차');
  assert.equal(range(['2026-01-12', '2026-01-15']), '1/12(월) ~ 1/15(목)');
  assert.equal(range(['2026-03-11', '2026-03-11']), '3/11(수)');
  assert.equal(events({ ...gisa1, qual: 'S', prac: null })[0].part, '시험');
  assert.equal(events({ ...gisa1, grade: '기술사' }).at(-1).part, '면접'); // 기술사 2차는 면접 // 전문자격은 필기·실기 대신 '시험'
});

test('접수 중·다음 접수', () => {
  let s = regStatus([gisa1, gisa2], '2026-01-14');
  assert.equal(s.open.length, 1);
  assert.equal(s.open[0].left, 1);
  assert.equal(s.next.ev.what, '추가 접수');
  s = regStatus([gisa1, gisa2], '2026-02-10');
  assert.equal(s.open.length, 0);
  assert.equal(s.next.ev.part, '실기');
  assert.equal(s.next.days, 41);
  assert.equal(regStatus([gisa1], '2026-12-29').next, null);
});

test('회차 상태 글자', () => {
  assert.deepEqual(roundState(gisa2, '2026-01-14'), { key: 'soon', text: '필기 접수 D-96' });
  assert.equal(roundState(gisa1, '2026-01-13').text, '필기 접수 중');
  assert.equal(roundState(gisa1, '2026-02-10').key, 'ing');
  assert.equal(roundState(gisa1, '2026-06-06').text, '끝남');
});

test('처음 보여 줄 해', () => {
  assert.equal(defaultYear({ 2026: [gisa1], 2027: [] }, '2026-12-29'), 2026); // 다음 해 일정이 아직 없음
  assert.equal(defaultYear({ 2026: [gisa1], 2027: [{ ...gisa1, year: 2027 }] }, '2026-12-29'), 2027);
  assert.equal(defaultYear({ 2026: [gisa1, gisa2], 2027: [{ ...gisa1, year: 2027 }] }, '2026-08-01'), 2026);
});

const JM = [
  { cd: '1320', name: '정보처리기사', grade: '기사', qual: 'T', field: '정보통신', sub: '정보기술' },
  { cd: '2290', name: '정보처리산업기사', grade: '기사', qual: 'T', field: '정보통신', sub: '정보기술' },
  { cd: '6921', name: '정보처리기능사', grade: '기능사', qual: 'T', field: '정보통신', sub: '정보기술' },
  { cd: '7780', name: '전기기능사', grade: '기능사', qual: 'T', field: '전기.전자', sub: '전기' },
  { cd: '9630', name: '공인중개사', grade: '공인중개사', qual: 'S', field: '', sub: '' },
];

test('종목 검색: 띄어쓰기·초성, 앞부분이 맞는 것 먼저', () => {
  assert.deepEqual(searchJm(JM, '정보 처리').map((j) => j.cd), ['1320', '6921', '2290']);
  assert.deepEqual(searchJm(JM, 'ㅈㄱㄱㄴㅅ').map((j) => j.cd), ['7780']);
  assert.deepEqual(searchJm(JM, '중개').map((j) => j.cd), ['9630']);
  assert.deepEqual(searchJm(JM, ''), []);
});

test('분야별 종목: 산업기사 구분, 등급 순', () => {
  assert.deepEqual(fields(JM), [{ name: '정보통신', n: 3 }, { name: '전기.전자', n: 1 }]);
  assert.equal(jmGrade(JM[1]), '산업기사');
  assert.equal(jmGrade(JM[4]), '전문자격');
  const g = fieldJms(JM, '정보통신');
  assert.equal(g[0].sub, '정보기술');
  assert.deepEqual(g[0].jms.map((j) => j.name), ['정보처리기능사', '정보처리산업기사', '정보처리기사']);
});

test('종목별 일정: 정기 전부, 상시는 남은 것만', () => {
  const years = { 2026: [gisa1, always(30, ['2026-12-01', '2026-12-02'], ['2026-12-07', '2026-12-11']), always(31, ['2026-12-28', '2026-12-29'], ['2027-01-04', '2027-01-08'])], 2027: [] };
  const r = jmRounds(years, '2026-12-20', 6);
  assert.equal(r.regular.length, 1);
  assert.deepEqual(r.always.map((x) => x.seq), [31]);
  assert.equal(r.hasAlways, true);
});

test('불러오기 실패는 null', async () => {
  assert.equal(await loadJm('1320', async () => ({ ok: false })), null);
  assert.equal(await loadJm('1320', async () => { throw new Error('x'); }), null);
});
