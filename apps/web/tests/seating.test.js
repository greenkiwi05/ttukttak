import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNames, numberNames, parseGroups, seatList, near, deskmates, arrange, violations, swap, sid } from '../src/lib/seating.js';

// 재현 가능한 난수
const seeded = (s = 1) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

test('명단 읽기: 빈 줄·쉼표·같은 이름', () => {
  assert.deepEqual(parseNames('김하나\n\n이두리, 박세나\n김하나\n 김하나 '), ['김하나', '이두리', '박세나', '김하나(2)', '김하나(3)']);
  assert.deepEqual(numberNames(3), ['1번', '2번', '3번']);
  assert.equal(numberNames(500).length, 144);
});

test('떨어뜨릴 묶음: 명단에 있는 이름만, 두 명 이상', () => {
  const names = ['가', '나', '다', '라'];
  assert.deepEqual(parseGroups('가, 나\n다 / 없는사람\n라·가·다', names), [['가', '나'], ['라', '가', '다']]);
});

test('자리 목록과 빈자리', () => {
  assert.deepEqual(seatList(2, 3, ['0-1']), ['0-0', '0-2', '1-0', '1-1', '1-2']);
  assert.equal(seatList(99, 99).length, 144); // 최대 12×12
});

test('붙어 있는 자리, 같은 책상', () => {
  assert.equal(near('1-1', '2-2'), true);
  assert.equal(near('1-1', '1-3'), false);
  assert.equal(near('1-1', '1-1'), false);
  assert.equal(deskmates('0-0', '0-1'), true);
  assert.equal(deskmates('0-1', '0-2'), false); // 다른 책상
});

test('배치: 모두 한 자리씩, 고정·앞자리 지킴', () => {
  const names = parseNames('가\n나\n다\n라\n마\n바\n사\n아\n자\n차');
  const seats = seatList(3, 4); // 12자리
  for (let k = 1; k <= 30; k++) {
    const { map, error } = arrange({ names, seats, locks: { '2-3': '가' }, front: ['나', '다'], frontRows: 1, rand: seeded(k) });
    assert.equal(error, undefined);
    const placed = Object.values(map);
    assert.equal(placed.length, 10);
    assert.equal(new Set(placed).size, 10);
    assert.equal(map['2-3'], '가');
    for (const [s, n] of Object.entries(map)) if (n === '나' || n === '다') assert.equal(s[0], '0');
  }
});

test('배치: 떨어뜨리기 조건을 지킨다 (가능할 때)', () => {
  const names = numberNames(20);
  const seats = seatList(4, 6);
  const apart = [['1번', '2번', '3번'], ['4번', '5번']];
  for (let k = 1; k <= 20; k++) {
    const r = arrange({ names, seats, apart, rand: seeded(k) });
    assert.equal(r.left, 0);
    assert.equal(violations(r.map, apart), 0);
  }
  // 불가능하면 가장 적게 어긴 배치와 남은 수
  const tight = arrange({ names: ['가', '나'], seats: seatList(1, 2), apart: [['가', '나']], rand: seeded(3), tries: 50 });
  assert.equal(tight.left, 1);
});

test('배치: 자리보다 많거나 앞자리가 모자라면 오류', () => {
  assert.equal(arrange({ names: numberNames(5), seats: seatList(2, 2) }).error, 'TOO_MANY');
  assert.equal(arrange({ names: numberNames(4), seats: seatList(2, 2), front: ['1번', '2번', '3번'], frontRows: 1 }).error, 'FRONT_FULL');
});

test('자리 바꾸기 (빈자리 포함)', () => {
  assert.deepEqual(swap({ [sid(0, 0)]: '가', [sid(0, 1)]: '나' }, '0-0', '0-1'), { '0-0': '나', '0-1': '가' });
  assert.deepEqual(swap({ '0-0': '가' }, '0-0', '1-1'), { '1-1': '가' });
});

test('앞줄부터 채우기: 빈자리는 뒤쪽에', () => {
  const seats = seatList(4, 5); // 20자리
  for (let k = 1; k <= 20; k++) {
    const { map } = arrange({ names: numberNames(12), seats, fillFront: true, rand: seeded(k) });
    const rowsUsed = Object.keys(map).map((s) => Number(s.split('-')[0]));
    assert.equal(rowsUsed.filter((r) => r <= 1).length, 10); // 앞 두 줄은 꽉
    assert.equal(rowsUsed.filter((r) => r === 2).length, 2); // 셋째 줄에 2명
    assert.equal(rowsUsed.filter((r) => r === 3).length, 0);
  }
  // 앞자리 학생이 많아도 앞쪽에 앉는다
  const r = arrange({ names: numberNames(3), seats: seatList(3, 2), fillFront: true, front: ['3번'], frontRows: 1, rand: seeded(5) });
  assert.equal(Object.entries(r.map).find(([, n]) => n === '3번')[0][0], '0');
});
