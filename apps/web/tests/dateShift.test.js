import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shiftDate, nightsDays, SHIFT_PRESETS } from '../src/lib/daysBetween.js';

const d = (...a) => { const r = shiftDate(...a); return 'error' in r ? r.error : r.date; };

test('일·주 더하기·빼기', () => {
  assert.equal(d('2026-12-19', 30), '2027-01-18');
  assert.equal(d('2026-12-19', 3), '2026-12-22');
  assert.equal(d('2026-12-19', 100), '2027-03-29');
  assert.equal(d('2026-12-19', 30, 'day', -1), '2026-11-19');
  assert.equal(d('2026-12-19', 2, 'week'), '2027-01-02');
  assert.equal(d('2026-12-19', 0), '2026-12-19');
  assert.equal(d('2028-02-28', 1), '2028-02-29'); // 윤년
});

test('기준일을 1일째로 (기념일 방식)', () => {
  assert.equal(d('2026-12-19', 100, 'day', 1, true), '2027-03-28');
  assert.equal(d('2026-12-19', 1, 'day', 1, true), '2026-12-19');
  assert.equal(d('2026-12-19', 2, 'week', 1, true), '2027-01-02'); // 주 단위는 영향 없음
});

test('개월·년 (말일 보정)', () => {
  assert.equal(d('2026-12-19', 6, 'month'), '2027-06-19');
  assert.equal(d('2026-12-19', 6, 'month', -1), '2026-06-19');
  assert.equal(d('2027-01-31', 1, 'month'), '2027-02-28');
  assert.equal(d('2028-02-29', 1, 'year'), '2029-02-28');
  assert.equal(d('2026-12-19', 1, 'year'), '2027-12-19');
});

test('라벨·실제 차이·오류', () => {
  const r = shiftDate('2026-12-19', 30);
  assert.equal(r.label, '2027. 1. 18. (월)');
  assert.equal(r.diff, 30);
  assert.equal(shiftDate('2026-12-19', 6, 'month').diff, 182);
  assert.equal(shiftDate('2026-12-19', 6, 'month', -1).diff, -183);
  assert.ok('error' in shiftDate('', 3));
  assert.ok('error' in shiftDate('2026-12-19', -1));
  assert.ok('error' in shiftDate('2026-12-19', 1.5));
  assert.ok('error' in shiftDate('2026-12-19', 3, 'x'));
  assert.equal(SHIFT_PRESETS.length, 6);
});

test('몇 박 며칠', () => {
  assert.equal(nightsDays(0), '당일치기');
  assert.equal(nightsDays(3), '3박 4일');
});
