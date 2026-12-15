import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNum, fromPercent, fromDegrees, fromRatio, fromRiseRun, runForRise, riseForRun, drawRatio } from '../src/lib/slope.js';

test('parseNum: 쉼표·%·° 허용, 이상한 값은 null', () => {
  assert.equal(parseNum('1,200'), 1200);
  assert.equal(parseNum('8.33%'), 8.33);
  assert.equal(parseNum('45°'), 45);
  assert.equal(parseNum(' 12 '), 12);
  assert.equal(parseNum('.5'), 0.5);
  assert.equal(parseNum(''), null);
  assert.equal(parseNum('-3'), null);
  assert.equal(parseNum('abc'), null);
});

test('100%는 45°, 1:1', () => {
  const r = fromPercent(100);
  assert.equal(r.degrees, 45);
  assert.equal(r.ratio, 1);
});

test('1:12는 8.33%, 4.76°', () => {
  const r = fromRatio(12);
  assert.equal(r.percent, 8.33);
  assert.equal(r.degrees, 4.76);
  assert.equal(r.ratio, 12);
});

test('각도 → 경사', () => {
  assert.equal(fromDegrees(45).percent, 100);
  assert.equal(fromDegrees(30).percent, 57.74);
  assert.equal(fromDegrees(0).percent, 0);
  assert.equal(fromDegrees(0).ratio, null);
  assert.throws(() => fromDegrees(90));
  assert.throws(() => fromDegrees(-1));
});

test('높이·거리 → 경사와 경사면 길이', () => {
  const r = fromRiseRun(3, 4);
  assert.equal(r.percent, 75);
  assert.equal(r.length, 5);
  assert.equal(r.degrees, 36.87);
  assert.equal(fromRiseRun(0, 10).percent, 0);
  assert.throws(() => fromRiseRun(1, 0));
  assert.throws(() => fromRiseRun(-1, 5));
});

test('100% 넘는 가파른 경사도 계산', () => {
  const r = fromRiseRun(2, 1);
  assert.equal(r.percent, 200);
  assert.equal(r.degrees, 63.43);
  assert.equal(r.ratio, 0.5);
});

test('필요한 수평 거리: 높이 0.6m를 1:12로', () => {
  const r = runForRise(100 / 12, 0.6);
  assert.equal(r.run, 7.2);
  assert.equal(r.length, 7.22);
  assert.throws(() => runForRise(0, 1));
});

test('수평 거리로 높이 구하기', () => {
  const r = riseForRun(10, 50);
  assert.equal(r.rise, 5);
  assert.equal(r.length, 50.25);
  assert.equal(riseForRun(0, 10).rise, 0);
});

test('그림 비율은 범위 안으로 자른다', () => {
  assert.equal(drawRatio(0), 0.02);
  assert.equal(drawRatio(50), 0.5);
  assert.equal(drawRatio(1000), 1.6);
});
