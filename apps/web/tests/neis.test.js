import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neisBytes, cutToBytes, bytesForHangul, hangulForBytes, unusualChars, tidy, enterCount, splitEntries, checkEntries, guessColumns, pickColumn } from '../src/lib/neis.js';
import { countText } from '../src/lib/charCount.js';

test('나이스 기준: 한글 3, 영문·숫자·공백 1, 엔터 1', () => {
  assert.equal(neisBytes('가'), 3);
  assert.equal(neisBytes('a1 '), 3);
  assert.equal(neisBytes('\n'), 1);
  assert.equal(neisBytes('\r\n'), 1); // 윈도우 줄바꿈도 1
  assert.equal(neisBytes('수학 탐구 활동에서 A+'), 3 * 8 + 5); // 한글 8자, 띄어쓰기 3, A+ 2
  assert.equal(neisBytes(''), 0);
  assert.equal(neisBytes(null), 0);
  assert.equal(neisBytes('가\r\n나'), countText('가\r\n나').bytesUtf8); // 글자수 세기의 한글 3바이트 값과 같다
});

test('한글 글자 수 ↔ 바이트', () => {
  assert.equal(bytesForHangul(500), 1500);
  assert.equal(bytesForHangul('300'), 900);
  assert.equal(hangulForBytes(1500), 500);
  assert.equal(hangulForBytes(1501), 500);
  assert.equal(hangulForBytes(-3), 0);
});

test('바이트 제한으로 자르기는 글자를 쪼개지 않는다', () => {
  assert.equal(cutToBytes('가나다', 7), '가나'); // 3+3=6, 다음 글자는 넘침
  assert.equal(cutToBytes('가나다', 9), '가나다');
  assert.equal(cutToBytes('ab가', 4), 'ab');
  assert.equal(cutToBytes('👍👍', 5), '👍');
  assert.equal(neisBytes(cutToBytes('가a\r\n나'.repeat(50), 100)) <= 100, true);
  assert.equal(cutToBytes('가', 0), '');
});

test('한글·영문과 바이트가 다른 글자 찾기', () => {
  const u = unusualChars('성실함·책임감👍 ㄱ ① 가나 abc ·');
  assert.deepEqual(u.map((x) => [x.ch, x.bytes, x.count]), [['·', 2, 2], ['👍', 4, 1], ['①', 3, 1]]);
  assert.deepEqual(unusualChars('한글과 영어 English 123.'), []);
});

test('붙여 넣은 글 정리', () => {
  assert.equal(tidy('  첫 줄   입니다.  \r\n\r\n\r\n\r\n둘째 줄\t\t끝  '), '첫 줄 입니다.\n\n둘째 줄 끝');
  assert.equal(enterCount('a\r\nb\nc'), 2);
});

test('여러 명: 빈 줄로 나누기', () => {
  const t = '첫째 학생 글\n둘째 줄\r\n\r\n둘째 학생\n  \n\n\n셋째 학생\n';
  assert.deepEqual(splitEntries(t, 'blank'), ['첫째 학생 글\n둘째 줄', '둘째 학생', '셋째 학생']);
  assert.deepEqual(splitEntries('', 'blank'), []);
});

test('여러 명: 엑셀 열 붙여넣기 (줄바꿈 든 칸은 따옴표)', () => {
  const t = '가나다\n"첫 줄\n둘째 줄에 ""인용"" 있음"\n\n"따옴표로 시작"하는 글\n마지막';
  assert.deepEqual(splitEntries(t, 'line'), ['가나다', '첫 줄\n둘째 줄에 "인용" 있음', '"따옴표로 시작"하는 글', '마지막']);
  assert.deepEqual(splitEntries('"닫히지 않은\n글', 'line'), ['"닫히지 않은', '글']);
});

test('여러 명: 바이트와 초과', () => {
  const r = checkEntries(['가나다', 'abcd', '가'.repeat(30)], 6);
  assert.deepEqual(r.map((x) => [x.no, x.bytes, x.over]), [[1, 9, 3], [2, 4, -2], [3, 90, 84]]);
  assert.equal(r[2].preview, '가'.repeat(18) + '…');
  assert.equal(checkEntries(['가'], 0)[0].over, 0);
});

test('엑셀 표에서 글 열·이름 열·제목 줄 짐작', () => {
  const rows = [
    ['번호', '이름', '과목', '세부능력 및 특기사항'],
    ['1', '김하나', '수학', '수학 탐구 시간에 일상 속 비율 문제를 스스로 찾아 해결 과정을 정리함.'],
    ['2', '이두리', '수학', ''],
    ['3', '박세나', '수학', '실험 조건을 꼼꼼하게 기록하고 결과를 다시 확인하는 태도가 돋보임.'],
  ];
  assert.deepEqual(guessColumns(rows), { header: true, text: 3, label: 1 });
  assert.deepEqual(pickColumn(rows, { header: true, text: 3, label: 1 }).map((x) => [x.row, x.label]), [[1, '김하나'], [3, '박세나']]);
  // 제목 줄 없이 글만 있는 표
  const plain = [['첫째 학생 글이 여기에 꽤 길게 들어가 있음'], ['둘째 학생 글도 비슷하게 길게 들어가 있음']];
  assert.deepEqual(guessColumns(plain), { header: false, text: 0, label: -1 });
  assert.equal(pickColumn(plain, guessColumns(plain)).length, 2);
  assert.deepEqual(guessColumns([]), { header: false, text: 0, label: -1 });
});
