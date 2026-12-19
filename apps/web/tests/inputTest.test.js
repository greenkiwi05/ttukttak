import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KEY_ROWS, NAV_ROWS, NUMPAD_ROWS, ALL_KEYS, keyId, isChatter, CHATTER_MS, clickKind, fmtMs, MOUSE_BUTTONS } from '../src/lib/inputTest.js';

test('키 배열: 중복 없는 code, 주요 키 포함', () => {
  assert.equal(new Set(ALL_KEYS).size, ALL_KEYS.length);
  for (const c of ['Escape', 'KeyA', 'Space', 'Enter', 'ShiftLeft', 'ShiftRight', 'AltRight', 'ArrowUp', 'Numpad5', 'F12', 'Backspace']) assert.ok(ALL_KEYS.includes(c), c);
  // 본 키보드 줄 폭이 비슷한지 (줄마다 15칸 안팎)
  for (const row of KEY_ROWS.slice(1)) {
    const w = row.reduce((s, k) => s + k[2], 0);
    assert.ok(w >= 14.5 && w <= 15.5, `${row[0][1]} 줄 폭 ${w}`);
  }
  assert.equal(NAV_ROWS.length, 5);
  assert.equal(NUMPAD_ROWS.length, 5);
});

test('한/영·한자·윈도우 키 별칭', () => {
  assert.equal(keyId({ code: 'Lang1', key: 'HangulMode' }), 'AltRight');
  assert.equal(keyId({ code: '', key: 'HangulMode' }), 'AltRight');
  assert.equal(keyId({ code: 'Lang2', key: 'HanjaMode' }), 'ControlRight');
  assert.equal(keyId({ code: 'OSLeft', key: 'Meta' }), 'MetaLeft');
  assert.equal(keyId({ code: 'KeyA', key: 'ㅁ' }), 'KeyA');
});

test('두 번 눌림 판정', () => {
  assert.equal(isChatter(10, CHATTER_MS.key), true);
  assert.equal(isChatter(39, CHATTER_MS.key), true);
  assert.equal(isChatter(40, CHATTER_MS.key), false);
  assert.equal(isChatter(-1, CHATTER_MS.key), false);
  assert.equal(clickKind(30), 'chatter');
  assert.equal(clickKind(79), 'chatter');
  assert.equal(clickKind(150), 'double');
  assert.equal(clickKind(500), 'double');
  assert.equal(clickKind(800), 'single');
  assert.equal(clickKind(NaN), 'single');
  assert.equal(clickKind(100, 120), 'chatter');
});

test('표시', () => {
  assert.equal(fmtMs(45.4), '45ms');
  assert.equal(fmtMs(1500), '1.5초');
  assert.equal(MOUSE_BUTTONS.length, 5);
});
