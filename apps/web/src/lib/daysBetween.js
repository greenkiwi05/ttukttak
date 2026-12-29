// 두 날짜 사이 기간. 종료일 - 시작일 = 일수, includeStart면 +1(시작일을 1일째로).
// 평일 수는 실제로 세는 날짜 범위(포함 여부 반영)에서 월~금만 센다. 공휴일은 빼지 않는다.
import { toDayNum, monthsAndDays, fromDayNum, addMonths, formatKo } from './date.js';

/** fromNum~toNum(양 끝 포함, 일수) 중 월~금 개수 */
export function countWeekdays(fromNum, toNum) {
  if (toNum < fromNum) return 0;
  const total = toNum - fromNum + 1;
  let count = Math.floor(total / 7) * 5;
  const startWd = new Date(fromNum * 86400000).getUTCDay();
  for (let i = 0; i < total % 7; i++) {
    const wd = (startWd + i) % 7;
    if (wd !== 0 && wd !== 6) count++;
  }
  return count;
}

/** @returns {{ days:number, weeks:number, restDays:number, months:number, monthRestDays:number, weekdays:number, swapped:boolean } | { error:string }} */
export function daysBetween(startStr, endStr, includeStart = false) {
  let s = toDayNum(startStr), e = toDayNum(endStr);
  if (s === null) return { error: '시작일을 올바르게 입력해 주세요.' };
  if (e === null) return { error: '종료일을 올바르게 입력해 주세요.' };
  const swapped = s > e;
  if (swapped) [s, e] = [e, s];
  const plus = includeStart ? 1 : 0;
  const days = e - s + plus;
  // 시작일을 포함하면 종료일 다음 날까지로 개월을 센다 (1/1~12/31 → 12개월 0일)
  const md = monthsAndDays(fromDayNum(s), fromDayNum(e + plus));
  return {
    days,
    weeks: Math.floor(days / 7), restDays: days % 7,
    months: md.months, monthRestDays: md.days,
    weekdays: countWeekdays(includeStart ? s : s + 1, e),
    swapped,
  };
}

// ── 날짜 더하기·빼기 ("오늘부터 30일 후는?") ──

export const SHIFT_UNITS = [['day', '일'], ['week', '주'], ['month', '개월'], ['year', '년']];
/** 자주 찾는 값 [n, unit, 라벨] */
export const SHIFT_PRESETS = [[3, 'day', '3일'], [7, 'day', '7일'], [30, 'day', '30일'], [100, 'day', '100일'], [6, 'month', '6개월'], [1, 'year', '1년']];

/**
 * 기준일에서 n(일·주·개월·년) 뒤(sign 1)·전(sign -1) 날짜.
 * countBase: 기준일을 1일째로 센다(기념일 방식, '일' 단위만) → 100일째 = 기준일 + 99일.
 * 개월·년은 말일을 넘으면 그 달 말일 (1/31 + 1개월 = 2/28).
 * @returns {{ date:string, label:string, diff:number } | { error:string }}  diff: 기준일과 실제로 며칠 차이인지(부호 포함)
 */
export function shiftDate(baseStr, n, unit = 'day', sign = 1, countBase = false) {
  const b = toDayNum(baseStr);
  if (b === null) return { error: '기준일을 올바르게 입력해 주세요.' };
  const k = Number(n);
  if (!Number.isInteger(k) || k < 0 || k > 100000) return { error: '0 이상의 정수를 넣어 주세요. 예: 30' };
  let date;
  if (unit === 'day' || unit === 'week') {
    let d = k * (unit === 'week' ? 7 : 1);
    if (countBase && unit === 'day' && k > 0) d -= 1;
    date = fromDayNum(b + sign * d);
  } else if (unit === 'month' || unit === 'year') {
    date = addMonths(fromDayNum(b), sign * k * (unit === 'year' ? 12 : 1));
  } else return { error: '단위를 골라 주세요.' };
  const y = +date.slice(0, 4);
  if (y < 1 || y > 9999) return { error: '계산할 수 있는 범위를 넘었어요.' };
  return { date, label: formatKo(date), diff: toDayNum(date) - b };
}

/** 여행 일정: 출발일·도착일 사이 → 몇 박 며칠 (같은 날이면 당일치기) */
export function nightsDays(days) {
  return days <= 0 ? '당일치기' : `${days}박 ${days + 1}일`;
}
