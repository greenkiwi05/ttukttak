import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gradeOf, kindOf, mergeRounds, parseSchedule, parseJmList, refreshExams, jmSchedule, EXAMS_KV, EXAM_API, JM_API } from '../src/exams.js';

// 실제 응답 모양 (큐넷 2026년 일정에서 몇 줄)
const row = (seq, desc, d, p, qual = 'T') => ({
  implYy: '2026', implSeq: seq, qualgbCd: qual, qualgbNm: '국가기술자격', description: desc,
  docRegStartDt: d[0] ?? '', docRegEndDt: d[1] ?? '', docExamStartDt: d[2] ?? '', docExamEndDt: d[3] ?? '', docPassDt: d[4] ?? '',
  pracRegStartDt: p[0] ?? '', pracRegEndDt: p[1] ?? '', pracExamStartDt: p[2] ?? '', pracExamEndDt: p[3] ?? '', pracPassDt: p[4] ?? '',
});
const ROWS = [
  row(1, '국가기술자격 기사 (2026년도 제1회)', ['20260124', '20260125', '20260130', '20260303', '20260311'], ['20260323', '20260413', '20260418', '20260506', '20260605']),
  row(1, '국가기술자격 기사 (2026년도 제1회)', ['20260112', '20260115', '20260130', '20260303', '20260311'], ['20260323', '20260413', '20260418', '20260506', '20260605']),
  row(1, '국가기술자격 기능사 (2026년도 제1회)', ['20260106', '20260109', '20260120', '20260124', '20260130'], ['20260202', '20260309', '20260314', '20260405', '20260410']),
  row(1, '국가기술자격 기능사 (2026년도 제1회)', ['20260106', '20260107', '20260112', '20260116', '20260112'], ['20260108', '20260109', '20260119', '20260130', '20260205']), // 상시 1회 (당일 발표)
  row(14, '국가기술자격 기능사 (2026년도 제14회)', ['20260421', '20260422', '20260427', '20260430', '20260427'], []),
  row(103, '국가기술자격 기능사 (2026년도 제103회)', [], ['20260430', '20260430', '20260511', '20260522', '20260528']),
  row(0, '국가기술자격 기능사 (2026년도 제0회)', [], ['20260511', '20260514', '20260613', '20260624', '20260710']),
  row(80, '국가기술자격 기능장 (2026년도 제80회)', ['20260608', '20260611', '20260627', '20260627', '20260715'], ['20260727', '20260824', '20260829', '20260916', '20261002']),
];
const ok = (items, total = items.length) => ({ header: { resultCode: '00', resultMsg: 'NORMAL SERVICE' }, body: { items, numOfRows: 50, pageNo: 1, totalCount: total } });

test('등급과 회차 종류 (기능사 정기·상시 구분)', () => {
  assert.equal(gradeOf('국가기술자격 기능사 (2026년도 제1회)', 'T'), '기능사');
  assert.equal(gradeOf('국가기술자격 기사 (2026년도 제1회)', 'T'), '기사');
  assert.equal(gradeOf('국가기술자격 기능장 (2026년도 제80회)', 'T'), '기능장');
  assert.equal(gradeOf('전문자격 (2027년도 64회 1차)', 'S'), '전문자격');
  const doc = (exam, pass) => ({ reg: [], exam: [exam, exam], pass });
  assert.equal(kindOf('기능사', 1, doc('2026-01-20', '2026-01-30')), '정기');
  assert.equal(kindOf('기능사', 1, doc('2026-01-12', '2026-01-12')), '상시');
  assert.equal(kindOf('기능사', 14, null), '상시');
  assert.equal(kindOf('기능사', 0, null), '기타');
  assert.equal(kindOf('기능사', 201, null), '기타');
  assert.equal(kindOf('기사', 3, null), '정기');
});

test('같은 회차는 접수 기간을 모아 한 줄로, 상시 회차는 따로', () => {
  const p = parseSchedule(ok(ROWS));
  const r = p.items;
  const gisa = mergeRounds(r).filter((x) => x.grade === '기사');
  assert.equal(gisa.length, 1);
  assert.deepEqual(gisa[0].doc.reg, [['2026-01-12', '2026-01-15'], ['2026-01-24', '2026-01-25']]);
  assert.deepEqual(gisa[0].doc.exam, ['2026-01-30', '2026-03-03']);
  assert.equal(gisa[0].prac.pass, '2026-06-05');
  const g = mergeRounds(r).filter((x) => x.grade === '기능사');
  assert.deepEqual(g.map((x) => `${x.seq}${x.kind}`).sort(), ['0기타', '103상시', '14상시', '1상시', '1정기']);
  assert.equal(g.find((x) => x.seq === 103).doc, null); // 실기만 있는 회차
  assert.equal(r.find((x) => x.seq === 80).title, '기능장 (2026년도 제80회)');
});

test('응답 오류·형식', () => {
  assert.match(parseSchedule({ header: { resultCode: '930', resultMsg: '최대 50개' } }).error, /930/);
  assert.match(parseSchedule({ OpenAPI_ServiceResponse: { cmmMsgHeader: { returnAuthMsg: 'SERVICE_KEY_IS_NOT_REGISTERED_ERROR', returnReasonCode: '30' } } }).error, /30/);
  assert.equal(parseSchedule({}).error, '응답 형식이 달라요');
  assert.deepEqual(parseSchedule(ok([])).items, []);
});

const JM_XML = '<?xml version="1.0"?><response><header><resultCode>00</resultCode><resultMsg>NORMAL SERVICE.</resultMsg></header><body><items>'
  + '<item><jmcd>1320</jmcd><jmfldnm>정보처리기사</jmfldnm><mdobligfldcd>211</mdobligfldcd><mdobligfldnm>정보기술</mdobligfldnm><obligfldcd>21</obligfldcd><obligfldnm>정보통신</obligfldnm><qualgbcd>T</qualgbcd><qualgbnm>국가기술자격</qualgbnm><seriescd>03</seriescd><seriesnm>기사</seriesnm></item>'
  + '<item><jmcd>9630</jmcd><jmfldnm>공인중개사</jmfldnm><mdobligfldcd></mdobligfldcd><mdobligfldnm></mdobligfldnm><obligfldcd></obligfldcd><obligfldnm></obligfldnm><qualgbcd>S</qualgbcd><qualgbnm>국가전문자격</qualgbnm><seriescd>21</seriescd><seriesnm>공인중개사</seriesnm></item>'
  + '</items></body></response>';

test('종목 목록 XML', () => {
  const r = parseJmList(JM_XML);
  assert.deepEqual(r.list[0], { cd: '1320', name: '정보처리기사', grade: '기사', qual: 'T', field: '정보통신', sub: '정보기술' });
  assert.equal(r.list[1].qual, 'S');
  assert.match(parseJmList('<response><header><resultCode>99</resultCode><resultMsg>LIMITED</resultMsg></header></response>').error, /LIMITED/);
});

function fakeKv() {
  const m = new Map();
  return { m, get: async (k, t) => (m.has(k) ? (t === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { m.set(k, v); } };
}
const NOW = Date.parse('2026-12-29T03:00:00Z');

test('정기 작업: 올해·다음 해 정기 회차 + 종목 목록 저장, 12시간 안에는 다시 안 부름', async () => {
  const kv = fakeKv();
  const urls = [];
  const fetch = async (u) => {
    urls.push(u);
    if (u.startsWith(JM_API)) return new Response(JM_XML);
    const y = new URL(u).searchParams.get('implYy');
    return new Response(JSON.stringify(y === '2026' ? ok(ROWS) : ok([])));
  };
  const r = await refreshExams({ kv, key: 'K', fetch, now: NOW });
  assert.deepEqual(r.counts, { 2026: 3, 2027: 0 }); // 기사 1, 기능사 정기 1, 기능장 1
  assert.equal(urls.filter((u) => u.startsWith(EXAM_API)).length, 2);
  assert.ok(urls.every((u) => !u.startsWith(EXAM_API) || new URL(u).searchParams.get('qualgbCd') === 'T'));
  const saved = JSON.parse(kv.m.get(EXAMS_KV));
  assert.equal(saved.jm.length, 2);
  assert.ok(saved.years['2026'].every((x) => x.kind === '정기'));
  assert.deepEqual(await refreshExams({ kv, key: 'K', fetch, now: NOW + 3600e3 }), { skipped: true });
  assert.equal(urls.length, 3);
});

test('다음 해 받기가 실패해도 전에 받은 값은 지킨다', async () => {
  const kv = fakeKv();
  await kv.put(EXAMS_KV, JSON.stringify({ fetchedAt: '2026-12-01T00:00:00Z', years: { 2026: [{ seq: 1 }], 2027: [{ seq: 9 }] }, jm: [{ cd: '1320' }] }));
  const fetch = async (u) => (u.startsWith(JM_API) ? new Response('<x/>') : new Response('키 오류', { status: 500 }));
  const r = await refreshExams({ kv, key: 'K', fetch, now: NOW });
  assert.equal(r.updated, true);
  const saved = JSON.parse(kv.m.get(EXAMS_KV));
  assert.deepEqual(saved.years['2027'], [{ seq: 9 }]);
  assert.deepEqual(saved.jm, [{ cd: '1320' }]);
  // 처음인데 실패하면 오류
  assert.ok((await refreshExams({ kv: fakeKv(), key: 'K', fetch, now: NOW })).error);
  assert.ok((await refreshExams({ kv: fakeKv(), key: '', fetch, now: NOW })).error);
});

test('종목별 일정: 코드 확인, 두 해, 여러 쪽', async () => {
  assert.equal((await jmSchedule({ key: 'K', fetch: async () => new Response('{}'), cd: '13a0' })).status, 400);
  const pages = [];
  const fetch = async (u) => {
    const q = new URL(u).searchParams;
    pages.push(`${q.get('implYy')}-${q.get('pageNo')}-${q.get('jmCd')}`);
    if (q.get('implYy') === '2026') return new Response(JSON.stringify(ok(q.get('pageNo') === '1' ? ROWS.slice(0, 4) : ROWS.slice(4), 60)));
    return new Response(JSON.stringify(ok([])));
  };
  const r = await jmSchedule({ key: 'K', fetch, cd: '7910', now: NOW });
  assert.deepEqual(pages, ['2026-1-7910', '2026-2-7910', '2027-1-7910']);
  assert.equal(r.years['2026'].length, 7);
  assert.deepEqual(r.years['2027'], []);
});
