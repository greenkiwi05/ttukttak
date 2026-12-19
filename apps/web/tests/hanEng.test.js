import { test } from 'node:test';
import assert from 'node:assert/strict';
import { engToKor, korToEng, convert, detect, choseong, joinJamo } from '../src/lib/hanEng.js';

test('영타 → 한글 (기본·받침 옮기기·겹받침·겹모음·쌍자음)', () => {
  assert.equal(engToKor('dkssudgktpdy'), '안녕하세요');
  assert.equal(engToKor('rkskek'), '가나다');
  assert.equal(engToKor('ekfrdmf'), '닭을');
  assert.equal(engToKor('ekfrdl'), '닭이');
  assert.equal(engToKor('rkqt'), '값');
  assert.equal(engToKor('rkqtl'), '갑시'); // 겹받침 뒤쪽이 다음 글자로
  assert.equal(engToKor('dkswdk'), '앉아');
  assert.equal(engToKor('rhoscksgdk'), '괜찮아');
  assert.equal(engToKor('qnpfr'), '뷁');
  assert.equal(engToKor('Qkd'), '빵');
  assert.equal(engToKor('dhksfy'), '완료');
  assert.equal(engToKor('dmlwk'), '의자');
  assert.equal(engToKor('tkfkdgo'), '사랑해');
});

test('영타 → 한글: 띄어쓰기·숫자·기호·대문자', () => {
  assert.equal(engToKor('dkssud, gktpdy!'), '안녕, 하세요!');
  assert.equal(engToKor('2026sus'), '2026년');
  assert.equal(engToKor('DKSSUD'), '안녕'); // Shift 영향 없는 키는 소문자와 같다
  assert.equal(engToKor('rrr'), 'ㄱㄱㄱ');
  assert.equal(engToKor('kkk'), 'ㅏㅏㅏ');
  assert.equal(engToKor('ㅋㅋ gk'), 'ㅋㅋ 하');
});

test('한글 → 영타', () => {
  assert.equal(korToEng('ㅗ디ㅣㅐ'), 'hello');
  assert.equal(korToEng('안녕하세요'), 'dkssudgktpdy');
  assert.equal(korToEng('괜찮아'), 'rhoscksgdk');
  assert.equal(korToEng('값'), 'rkqt');
  assert.equal(korToEng('빵'), 'Qkd');
  assert.equal(korToEng('ㅙ'), 'ho');
  assert.equal(korToEng('ㅎㅐ개 ㅈㅐ깅!'), 'goro world!'); // 한/영 안 바꾸고 친 'goro world!'
});

test('되돌리면 원래대로', () => {
  for (const w of ['안녕하세요', '닭볶음탕', '읽어 주세요', '뷁', '괜찮습니다', '없어요', '많이']) assert.equal(engToKor(korToEng(w)), w, w);
});

test('자동 방향, 초성', () => {
  assert.equal(detect('dkssud'), 'e2k');
  assert.equal(detect('ㅗ디ㅣㅐ'), 'k2e');
  assert.equal(detect('1234 !'), null);
  assert.deepEqual(convert('dkssud'), { mode: 'e2k', text: '안녕' });
  assert.deepEqual(convert('ㅗ디ㅣㅐ'), { mode: 'k2e', text: 'hello' });
  assert.deepEqual(convert('안녕', 'k2e'), { mode: 'k2e', text: 'dkssud' });
  assert.equal(choseong('안녕하세요 반가워요!'), 'ㅇㄴㅎㅅㅇ ㅂㄱㅇㅇ!');
  assert.equal(choseong('뚝딱 tools'), 'ㄸㄸ tools');
  assert.equal(joinJamo(['ㅇ', 'ㅏ', 'ㄴ']), '안');
});
