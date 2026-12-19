import { test } from 'node:test';
import assert from 'node:assert/strict';
import { joinLines, tidySpaces, blankLines, dedupe, sortLines, clean, stats } from '../src/lib/textClean.js';

test('줄바꿈 합치기: 문단은 남기고 문단 안만', () => {
  const pdf = '오늘은 날씨가\n맑고 따뜻해요.\n\n내일은 비가\n온대요.';
  assert.equal(joinLines(pdf), '오늘은 날씨가 맑고 따뜻해요.\n\n내일은 비가 온대요.');
  assert.equal(joinLines(pdf, 'all'), '오늘은 날씨가 맑고 따뜻해요. 내일은 비가 온대요.');
  assert.equal(joinLines('a\r\nb\r\n\r\n\r\nc'), 'a b\n\nc');
  assert.equal(joinLines('  앞 공백\n  다음 줄  '), '앞 공백 다음 줄');
});

test('줄바꿈 합치기: 영어 하이픈 단어 붙이기', () => {
  assert.equal(joinLines('infor-\nmation is'), 'information is');
  assert.equal(joinLines('well-\nKnown'), 'well- Known'); // 다음 줄이 대문자면 그대로
  assert.equal(joinLines('2026-\n12'), '2026- 12');
});

test('공백 정리', () => {
  assert.equal(tidySpaces('  가   나\t\t다  \n 라　마 '), '가 나 다\n라 마');
  assert.equal(tidySpaces('a  b'), 'a b');
});

test('빈 줄 정리', () => {
  assert.equal(blankLines('\n\n가\n\n\n\n나\n  \n다\n\n'), '가\n\n나\n\n다');
  assert.equal(blankLines('가\n\n나\n \n다', 'all'), '가\n나\n다');
});

test('중복 줄 지우기', () => {
  assert.deepEqual(dedupe('사과\n배\n사과\n 배 \n\n\n감'), { text: '사과\n배\n\n\n감', removed: 2 });
  assert.deepEqual(dedupe('a\n a', false), { text: 'a\n a', removed: 0 });
});

test('정렬: 가나다·숫자 크기순, 내림차순', () => {
  assert.equal(sortLines('바나나\n사과\n가지\n\n2번\n10번\n1번'), '1번\n2번\n10번\n가지\n바나나\n사과');
  assert.equal(sortLines('b\nA\nc', 'desc'), 'c\nb\nA');
});

test('여러 정리를 순서대로', () => {
  const r = clean('사과   맛\n있다\n\n\n배\n\n사과   맛\n있다', { join: 'para', spaces: true, blank: 'one', dedupe: true });
  assert.equal(r.text, '사과 맛 있다\n\n배');
  assert.equal(r.removed, 1);
  assert.deepEqual(clean('a', {}), { text: 'a', removed: 0 });
  assert.deepEqual(stats('가나\n다'), { lines: 2, chars: 4 });
  assert.deepEqual(stats(''), { lines: 0, chars: 0 });
});
