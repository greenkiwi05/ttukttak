import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mediaError, resolutionName, rms, toDb, levelPercent, levelLabel, sideGains, PIXEL_COLORS, stepColor, textOn } from '../src/lib/device.js';

test('권한·장치 오류 안내', () => {
  assert.match(mediaError({ name: 'NotAllowedError' }), /카메라 사용을 허용하지/);
  assert.match(mediaError({ name: 'NotFoundError' }, '마이크'), /연결된 마이크를 찾지/);
  assert.match(mediaError({ name: 'NotReadableError' }), /다른 프로그램/);
  assert.match(mediaError({ name: 'TypeError' }), /이 브라우저/);
  assert.match(mediaError(null), /켜지 못했어요/);
});

test('해상도 이름 (세로·가로 모두)', () => {
  assert.equal(resolutionName(1920, 1080), 'Full HD (1080p)');
  assert.equal(resolutionName(1080, 1920), 'Full HD (1080p)');
  assert.equal(resolutionName(1280, 720), 'HD (720p)');
  assert.equal(resolutionName(640, 480), 'SD (480p)');
  assert.equal(resolutionName(3840, 2160), '4K (2160p)');
  assert.equal(resolutionName(320, 240), '저해상도');
  assert.equal(resolutionName(0, 0), '');
});

test('소리 크기', () => {
  assert.equal(rms(new Float32Array(100)), 0);
  assert.equal(rms(new Float32Array(100).fill(0.5)), 0.5);
  assert.equal(rms([]), 0);
  assert.equal(toDb(0), -100);
  assert.equal(Math.round(toDb(1)), 0);
  assert.equal(Math.round(toDb(0.1)), -20);
  assert.equal(levelPercent(-100), 0);
  assert.equal(levelPercent(-30), 50);
  assert.equal(levelPercent(0), 100);
  assert.match(levelLabel(-70), /조용/);
  assert.match(levelLabel(-20), /잘 들어와요/);
  assert.match(levelLabel(-3), /아주 커요/);
});

test('스피커 좌우', () => {
  assert.deepEqual(sideGains('left'), [1, 0]);
  assert.deepEqual(sideGains('right'), [0, 1]);
  assert.deepEqual(sideGains('both'), [1, 1]);
});

test('불량화소 색 순환과 글자색', () => {
  assert.equal(stepColor(0, 1), 1);
  assert.equal(stepColor(PIXEL_COLORS.length - 1, 1), 0);
  assert.equal(stepColor(0, -1), PIXEL_COLORS.length - 1);
  assert.equal(textOn('#ffffff'), '#000000');
  assert.equal(textOn('#000000'), '#ffffff');
  assert.equal(textOn('#0000ff'), '#ffffff');
  assert.equal(textOn('#00ff00'), '#000000');
});
