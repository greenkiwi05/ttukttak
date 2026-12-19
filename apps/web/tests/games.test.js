import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timeScore, sec2, gridSize, colorDelta, colorRound, FREQ_STEPS, fmtHz, QUIZ_SETS, parseQuiz, isCorrect, shuffle, isBetter } from '../src/lib/games.js';

test('10초 맞추기 점수', () => {
  const r = timeScore(10030);
  assert.equal(sec2(r.elapsed), '10.03');
  assert.equal(sec2(r.abs), '0.03');
  assert.equal(r.grade, '시계보다 정확해요!');
  assert.equal(timeScore(10150).grade, '아주 정확해요');
  assert.equal(timeScore(9600).grade, '꽤 정확해요');
  assert.equal(timeScore(10900).grade, '조금 아쉬워요');
  assert.equal(timeScore(12500).grade, '너무 늦었어요');
  assert.equal(timeScore(7000).grade, '너무 빨랐어요');
  assert.equal(timeScore(5020, 5).grade, '시계보다 정확해요!');
  assert.equal(timeScore(-5).elapsed, 0);
  assert.equal(sec2(9.995), '10.00');
});

test('다른 색 찾기: 단계별 칸 수·색 차이', () => {
  assert.equal(gridSize(1), 2);
  assert.equal(gridSize(4), 3);
  assert.equal(gridSize(100), 8);
  assert.equal(colorDelta(1), 22);
  assert.ok(colorDelta(10) < colorDelta(5));
  assert.equal(colorDelta(200), 2);
});

test('다른 색 찾기: 한 판 만들기', () => {
  let i = 0;
  const seq = [0.5, 0.2, 0.4, 0.9, 0.3];
  const r = colorRound(1, () => seq[i++ % seq.length]);
  assert.equal(r.n, 2);
  assert.ok(r.odd >= 0 && r.odd < 4);
  assert.notEqual(r.base, r.oddColor);
  for (let k = 0; k < 200; k++) {
    const x = colorRound(1 + (k % 30));
    assert.ok(x.odd < x.n * x.n);
    const l = (c) => Number(c.match(/(\d+)%\)$/)[1]);
    assert.equal(Math.abs(l(x.oddColor) - l(x.base)), colorDelta(1 + (k % 30)));
  }
});

test('모기 소리 주파수', () => {
  assert.equal(FREQ_STEPS[0], 8000);
  assert.equal(FREQ_STEPS.at(-1), 20000);
  for (let k = 1; k < FREQ_STEPS.length; k++) assert.ok(FREQ_STEPS[k] > FREQ_STEPS[k - 1]);
  assert.equal(fmtHz(17500), '17.5kHz');
  assert.equal(fmtHz(8000), '8kHz');
  assert.equal(fmtHz(440), '440Hz');
});

test('초성 퀴즈 문제 만들기·정답 확인', () => {
  const q = parseQuiz('떡볶이\n김치찌개 / 빨간 국물\n\nhello\n떡볶이\n 비빔밥 ');
  assert.deepEqual(q.map((x) => x.answer), ['떡볶이', '김치찌개', '비빔밥']);
  assert.equal(q[0].chosung, 'ㄸㅂㅇ');
  assert.equal(q[1].hint, '빨간 국물');
  assert.equal(isCorrect('김치 찌개', '김치찌개'), true);
  assert.equal(isCorrect('김치', '김치찌개'), false);
  assert.equal(isCorrect('', '김치찌개'), false);
  for (const words of Object.values(QUIZ_SETS)) assert.ok(words.length >= 10);
});

test('섞기·기록 비교', () => {
  const a = [1, 2, 3, 4, 5];
  const s = shuffle(a);
  assert.deepEqual([...s].sort(), a);
  assert.deepEqual(a, [1, 2, 3, 4, 5]); // 원본 그대로
  assert.equal(isBetter(0.1, 0.2, true), true);
  assert.equal(isBetter(0.3, 0.2, true), false);
  assert.equal(isBetter(5, null), true);
  assert.equal(isBetter(5, 7), false);
});
