import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseClock, to12h, to24h, AMPM_TABLE } from '../src/lib/timeCalc.js';

const conv = (s) => { const r = parseClock(s); return r && (r.from === '24' ? to12h(r.min) : to24h(r.min).colon); };

test('24시간제 → 오전·오후', () => {
  assert.equal(conv('20:30'), '오후 8시 30분');
  assert.equal(conv('20시 30분'), '오후 8시 30분');
  assert.equal(conv('14시 57분'), '오후 2시 57분');
  assert.equal(conv('2030'), '오후 8시 30분');
  assert.equal(conv('15시'), '오후 3시');
  assert.equal(conv('9:05'), '오전 9시 5분');
  assert.equal(conv('0:00'), '오전 12시 (자정)');
  assert.equal(conv('00:30'), '오전 12시 30분');
  assert.equal(conv('12:00'), '오후 12시 (정오)');
  assert.equal(conv('12:40'), '오후 12시 40분');
  assert.equal(conv('23:59'), '오후 11시 59분');
  assert.equal(conv('24:00'), '오전 12시 (자정)');
});

test('오전·오후 → 24시간제', () => {
  assert.equal(conv('오후 8시 30분'), '20:30');
  assert.equal(conv('오후8시'), '20:00');
  assert.equal(conv('오전 12시'), '00:00');
  assert.equal(conv('오후 12시 15분'), '12:15');
  assert.equal(conv('오전 7:05'), '07:05');
  assert.equal(conv('pm 8:30'), '20:30');
  assert.equal(conv('8:30 PM'), '20:30');
  assert.equal(conv('8:30pm'), '20:30');
  assert.equal(conv('11 am'), '11:00');
  assert.equal(conv('오후 0830'), '20:30');
});

test('잘못된 입력', () => {
  for (const s of ['', '오후 13시', '오전 9시 75분', '25:00', '아무거나', '오후']) assert.equal(parseClock(s), null, s);
});

test('변환표와 24시간제 표기', () => {
  assert.equal(AMPM_TABLE.length, 24);
  assert.deepEqual(AMPM_TABLE[0], [0, '오전 12시 (자정)']);
  assert.deepEqual(AMPM_TABLE[13], [13, '오후 1시']);
  assert.deepEqual(to24h(20 * 60 + 5), { colon: '20:05', ko: '20시 5분' });
  assert.deepEqual(to24h(14 * 60), { colon: '14:00', ko: '14시' });
});
