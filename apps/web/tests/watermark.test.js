import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildText, fmtDate, cutText, fontSize, fitSize, tilePositions, markedName, MAX_TEXT } from '../src/lib/watermark.js';

test('문구 만들기', () => {
  const d = new Date(2026, 10, 9);
  assert.equal(buildText({ to: '○○은행', purpose: '계좌 개설용', date: d }), '○○은행 계좌 개설용 · 그 외 사용 금지 · 2026.11.09');
  assert.equal(buildText({ purpose: '본인 확인용' }), '본인 확인용 · 그 외 사용 금지');
  assert.equal(buildText({}), '제출용 · 그 외 사용 금지');
  assert.equal(buildText({ to: '  ○○ \n 부동산 ', ban: false }), '○○ 부동산');
});

test('날짜 형식', () => {
  assert.equal(fmtDate(new Date(2026, 0, 5)), '2026.01.05');
  assert.equal(fmtDate(new Date(2026, 11, 31)), '2026.12.31');
});

test('긴 문구 자르기 (이모지 안 깨짐)', () => {
  assert.equal([...cutText('가'.repeat(100))].length, MAX_TEXT);
  assert.equal(cutText('👍'.repeat(3), 2), '👍👍');
  assert.equal(cutText('  a   b  '), 'a b');
});

test('글자 크기는 짧은 변 기준', () => {
  assert.equal(fontSize(1000, 600), 30);
  assert.equal(fontSize(600, 1000), 30);
  assert.equal(fontSize(1000, 1000, 'large'), 70);
  assert.equal(fontSize(100, 100, 'small'), 12); // 최소 12px
  assert.equal(fontSize(1000, 1000, '없는값'), 50);
});

test('큰 사진 줄이기', () => {
  assert.deepEqual(fitSize(12000, 9000), { w: 6000, h: 4500 });
  assert.deepEqual(fitSize(4000, 3000), { w: 4000, h: 3000 });
  assert.deepEqual(fitSize(3000, 9000, 6000), { w: 2000, h: 6000 });
});

test('반복 위치가 돌려도 사진 전체를 덮는다', () => {
  const w = 1200, h = 800, font = 40, textW = 500;
  const pts = tilePositions(w, h, textW, font, 1);
  const half = Math.hypot(w, h) / 2;
  assert.ok(Math.min(...pts.map((p) => p.y)) <= -half + 1);
  assert.ok(Math.max(...pts.map((p) => p.y)) >= half - font * 4.5);
  assert.ok(Math.min(...pts.map((p) => p.x)) <= -half);
  assert.ok(Math.max(...pts.map((p) => p.x)) >= half);
  // 촘촘하게 하면 더 많이
  assert.ok(tilePositions(w, h, textW, font, 2).length > pts.length);
  assert.ok(tilePositions(w, h, textW, font, 0.5).length < pts.length);
  // 범위 밖 값은 0.5~2로
  assert.equal(tilePositions(w, h, textW, font, 99).length, tilePositions(w, h, textW, font, 2).length);
});

test('저장 파일 이름', () => {
  assert.equal(markedName('신분증.png'), '신분증_워터마크.jpg');
  assert.equal(markedName('IMG_1.HEIC'), 'IMG_1_워터마크.jpg');
  assert.equal(markedName('.jpg'), 'photo_워터마크.jpg');
});
