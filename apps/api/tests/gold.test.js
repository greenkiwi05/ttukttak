import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseGold, refreshGold, kstDay, GOLD_API, GOLD_KV } from '../src/gold.js';

const item = (basDt, itmsNm, clpr, vs = '0', fltRt = '0') => ({ basDt, srtnCd: '04020000', isinCd: 'KRD040200002', itmsNm, clpr, vs, fltRt, mkp: clpr, hipr: clpr, lopr: clpr, trqu: '1000', trPrc: '1' });
const ok = (items) => ({ response: { header: { resultCode: '00', resultMsg: 'NORMAL SERVICE.' }, body: { numOfRows: 300, pageNo: 1, totalCount: items.length, items: { item: items } } } });

test('대표 종목(1kg)만 골라 날짜순 정리', () => {
  const r = parseGold(ok([
    item('20261216', '금 99.99_1Kg', '195,320', '1200', '0.62'),
    item('20261216', '미니금 99.99_100g', '196000'),
    item('20261215', '금 99.99_1Kg', '194120', '-500', '-0.26'),
  ]));
  assert.equal(r.date, '2026-12-16');
  assert.equal(r.name, '금 99.99_1Kg');
  assert.equal(r.price, 195320);
  assert.equal(r.diff, 1200);
  assert.equal(r.rate, 0.62);
  assert.deepEqual(r.history, [['2026-12-15', 194120], ['2026-12-16', 195320]]);
});

test('항목이 하나면 객체로 온다', () => {
  const r = parseGold({ response: { header: { resultCode: '00' }, body: { items: { item: item('20261216', '금 99.99_1Kg', 195000) } } } });
  assert.equal(r.price, 195000);
});

test('1kg 종목이 없으면 다른 금 종목', () => {
  assert.equal(parseGold(ok([item('20261216', '미니금 99.99_100g', '196000')])).price, 196000);
});

test('오류 응답', () => {
  assert.match(parseGold({ OpenAPI_ServiceResponse: { cmmMsgHeader: { errMsg: 'SERVICE_KEY_IS_NOT_REGISTERED_ERROR', returnAuthMsg: '등록되지 않은 서비스키', returnReasonCode: '30' } } }).error, /등록되지 않은 서비스키 \(30\)/);
  assert.match(parseGold({ response: { header: { resultCode: '22', resultMsg: 'LIMITED' } } }).error, /22/);
  assert.ok(parseGold(ok([])).error);
  assert.ok(parseGold({ response: { header: { resultCode: '00' }, body: { items: '' } } }).error);
  assert.ok(parseGold({}).error);
});

test('한국 날짜', () => {
  assert.equal(kstDay(Date.parse('2026-12-16T15:30:00Z')), '2026-12-17');
  assert.equal(kstDay(Date.parse('2026-12-16T15:30:00Z'), 60), '2026-10-18');
});

test('갱신: V2 주소로 1번 부르고, 정해진 간격 안에는 다시 안 부름', async () => {
  const store = new Map();
  const kv = { get: async (k) => (store.has(k) ? JSON.parse(store.get(k)) : null), put: async (k, v) => void store.set(k, v) };
  const calls = [];
  const fetch = async (u) => { calls.push(u); return new Response(JSON.stringify(ok([item('20261216', '금 99.99_1Kg', '195000')]))); };
  const now = Date.parse('2026-12-17T05:00:00Z');
  assert.ok((await refreshGold({ kv, key: '', fetch, now })).error);
  assert.deepEqual(await refreshGold({ kv, key: 'k+/=', fetch, now }), { updated: true, date: '2026-12-16' });
  assert.equal(calls.length, 1);
  assert.ok(calls[0].startsWith(GOLD_API + '?'));
  const q = new URL(calls[0]).searchParams;
  assert.equal(q.get('serviceKey'), 'k+/='); // 특수문자 키도 그대로 전달
  assert.equal(q.get('beginBasDt'), '20251212'); // 370일 전
  const saved = JSON.parse(store.get(GOLD_KV));
  assert.equal(saved.price, 195000);
  assert.match(saved.source, /KRX 금시장/);
  assert.deepEqual(await refreshGold({ kv, key: 'k', fetch, now: now + 1800e3 }), { skipped: true });
  assert.equal(calls.length, 1);
  await refreshGold({ kv, key: 'k', fetch, now: now + 3600e3 - 5000 }); // 14시(KST) → 1시간 간격, cron이 조금 일찍 돌아도 받음
  assert.equal(calls.length, 2);
  const night = Date.parse('2026-12-17T13:00:00Z'); // 22시(KST) → 3시간 간격
  await refreshGold({ kv, key: 'k', fetch, now: night });
  assert.deepEqual(await refreshGold({ kv, key: 'k', fetch, now: night + 2 * 3600e3 }), { skipped: true });
  assert.equal(calls.length, 3);
});

test('실패하면 저장값을 건드리지 않음', async () => {
  const store = new Map([[GOLD_KV, JSON.stringify({ price: 1, fetchedAt: '2026-01-01T00:00:00Z' })]]);
  const kv = { get: async (k) => (store.has(k) ? JSON.parse(store.get(k)) : null), put: async (k, v) => void store.set(k, v) };
  const r = await refreshGold({ kv, key: 'k', fetch: async () => new Response('<xml>', { status: 500 }), now: Date.now() });
  assert.ok(r.error);
  assert.equal(JSON.parse(store.get(GOLD_KV)).price, 1);
});

test('여러 페이지면 이어 받기', async () => {
  const store = new Map();
  const kv = { get: async () => null, put: async (k, v) => void store.set(k, v) };
  const day = (i) => new Date(Date.UTC(2023, 0, 1) + i * 86400e3).toISOString().slice(0, 10).replaceAll('-', '');
  const rows = Array.from({ length: 1200 }, (_, i) => item(day(i), '금 99.99_1Kg', String(100000 + i)));
  const pages = { 1: rows.slice(0, 1000), 2: rows.slice(1000) };
  const calls = [];
  const fetch = async (u) => {
    const p = Number(new URL(u).searchParams.get('pageNo'));
    calls.push(p);
    return new Response(JSON.stringify({ response: { header: { resultCode: '00' }, body: { totalCount: 1200, items: { item: pages[p] ?? [] } } } }));
  };
  assert.equal((await refreshGold({ kv, key: 'k', fetch, now: Date.parse('2026-12-17T05:00:00Z') })).updated, true);
  assert.deepEqual(calls, [1, 2]);
  const saved = JSON.parse(store.get(GOLD_KV));
  assert.equal(saved.history.length, 1200);
  assert.equal(saved.price, 101199);
});
