import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normRect, scaleRect, strength, pixelate, blurRect, fillRect, applyAll, maskedName } from '../src/lib/mosaic.js';

/** W×H 사진: 픽셀마다 (x*10, y*10, 0, 255) */
function img(W, H) {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; d[i] = x * 10; d[i + 1] = y * 10; d[i + 3] = 255; }
  return d;
}
const px = (d, W, x, y) => Array.from(d.slice((y * W + x) * 4, (y * W + x) * 4 + 4));

test('드래그 두 점 → 사각형 (방향 무관, 사진 밖은 자름, 너무 작으면 null)', () => {
  assert.deepEqual(normRect(10, 20, 50, 60, 100, 100), { x: 10, y: 20, w: 40, h: 40 });
  assert.deepEqual(normRect(50, 60, 10, 20, 100, 100), { x: 10, y: 20, w: 40, h: 40 });
  assert.deepEqual(normRect(-5, -5, 120, 30, 100, 100), { x: 0, y: 0, w: 100, h: 30 });
  assert.equal(normRect(10, 10, 12, 50, 100, 100), null);
});

test('좌표 배율 변환', () => {
  assert.deepEqual(scaleRect({ x: 100, y: 50, w: 200, h: 100 }, 0.5), { x: 50, y: 25, w: 100, h: 50 });
  assert.deepEqual(scaleRect({ x: 1, y: 1, w: 1, h: 1 }, 0.1), { x: 0, y: 0, w: 1, h: 1 });
});

test('세기는 사진 크기에 비례, 최소 4px', () => {
  assert.equal(strength(1000, 500, 2), 22);
  assert.ok(strength(4000, 3000, 3) > strength(4000, 3000, 1));
  assert.equal(strength(50, 50, 1), 4);
});

test('모자이크: 칸 안은 평균 색, 영역 밖은 그대로', () => {
  const W = 10, H = 10, d = img(W, H);
  pixelate(d, W, { x: 0, y: 0, w: 4, h: 4 }, 2);
  assert.deepEqual(px(d, W, 0, 0), [5, 5, 0, 255]); // (0,10)·(0,10) 평균
  assert.deepEqual(px(d, W, 1, 1), [5, 5, 0, 255]);
  assert.deepEqual(px(d, W, 2, 0), [25, 5, 0, 255]);
  assert.deepEqual(px(d, W, 5, 5), [50, 50, 0, 255]); // 밖
});

test('흐리게: 영역 안 값이 고르게 바뀌고, 밖은 그대로', () => {
  const W = 20, H = 20, d = img(W, H);
  const before = px(d, W, 10, 10);
  blurRect(d, W, { x: 5, y: 5, w: 10, h: 10 }, 3);
  const after = px(d, W, 10, 10);
  assert.ok(Math.abs(after[0] - before[0]) <= 10); // 선형 기울기라 가운데는 거의 같음
  assert.notDeepEqual(px(d, W, 5, 5), [50, 50, 0, 255]); // 가장자리는 안쪽 값과 섞임
  assert.deepEqual(px(d, W, 4, 4), [40, 40, 0, 255]);
  assert.deepEqual(px(d, W, 15, 15), [150, 150, 0, 255]);
});

test('검은 칸: 완전히 덮음', () => {
  const W = 10, H = 10, d = img(W, H);
  fillRect(d, W, { x: 2, y: 2, w: 3, h: 3 });
  assert.deepEqual(px(d, W, 3, 3), [0, 0, 0, 255]);
  assert.deepEqual(px(d, W, 5, 5), [50, 50, 0, 255]);
});

test('여러 영역 한 번에, 파일 이름', () => {
  const W = 40, H = 40, d = img(W, H);
  applyAll(d, W, H, [{ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 20, w: 10, h: 10 }], 'box');
  assert.deepEqual(px(d, W, 25, 25), [0, 0, 0, 255]);
  assert.deepEqual(px(d, W, 15, 15), [150, 150, 0, 255]);
  assert.equal(maskedName('IMG_1.PNG'), 'IMG_1_가림.png');
  assert.equal(maskedName('캡처.jpeg'), '캡처_가림.jpg');
  assert.equal(maskedName('a.heic'), 'a_가림.jpg');
});
