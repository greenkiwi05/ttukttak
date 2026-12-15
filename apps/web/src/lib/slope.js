// 경사도 계산. 모든 값은 '경사 %'(= 높이 ÷ 수평 거리 × 100)를 기준으로 서로 바꾼다.
// - 각도(°) = atan(높이 ÷ 수평 거리)
// - 비율 1:N = 높이 1에 수평 거리 N (N = 100 ÷ %)

const round = (n, digits = 2) => Math.round(n * 10 ** digits) / 10 ** digits;
const DEG = 180 / Math.PI;

/** 입력 문자열 → 0 이상 숫자. 쉼표·공백·끝의 %·° 허용. 비었거나 이상하면 null */
export function parseNum(str) {
  const s = String(str ?? '').replace(/[,\s%°]/g, '');
  if (!/^\d*\.?\d+$/.test(s) && !/^\d+\.$/.test(s)) return null;
  return Number(s);
}

/**
 * 경사 %에서 나머지 값을 모두 구한다.
 * @param {number} percent 0 이상
 * @returns {{ percent: number, degrees: number, ratio: number|null, rawPercent: number }}
 *   ratio는 1:N의 N (수평이면 null)
 */
export function fromPercent(percent) {
  if (!Number.isFinite(percent) || percent < 0) throw new Error('경사는 0 이상이어야 해요.');
  return {
    rawPercent: percent,
    percent: round(percent),
    degrees: round(Math.atan(percent / 100) * DEG),
    ratio: percent === 0 ? null : round(100 / percent),
  };
}

/** 각도(°) → 경사. 0 이상 90 미만 */
export function fromDegrees(deg) {
  if (!Number.isFinite(deg) || deg < 0 || deg >= 90) throw new Error('각도는 0° 이상 90° 미만으로 넣어 주세요.');
  return fromPercent(Math.tan(deg / DEG) * 100);
}

/** 비율 1:N → 경사. N은 0보다 커야 한다 */
export function fromRatio(n) {
  if (!Number.isFinite(n) || n <= 0) throw new Error('비율의 N은 0보다 커야 해요.');
  return fromPercent(100 / n);
}

/** 높이·수평 거리(같은 단위) → 경사 + 빗변(경사면) 길이 */
export function fromRiseRun(rise, run) {
  if (!Number.isFinite(rise) || rise < 0) throw new Error('높이는 0 이상이어야 해요.');
  if (!Number.isFinite(run) || run <= 0) throw new Error('수평 거리는 0보다 커야 해요.');
  return { ...fromPercent((rise / run) * 100), length: round(Math.hypot(rise, run)) };
}

/** 경사 %와 높이 → 필요한 수평 거리와 경사면 길이 */
export function runForRise(percent, rise) {
  if (!Number.isFinite(percent) || percent <= 0) throw new Error('경사는 0보다 커야 해요.');
  if (!Number.isFinite(rise) || rise < 0) throw new Error('높이는 0 이상이어야 해요.');
  const run = rise / (percent / 100);
  return { run: round(run), length: round(Math.hypot(rise, run)) };
}

/** 경사 %와 수평 거리 → 올라가는 높이와 경사면 길이 */
export function riseForRun(percent, run) {
  if (!Number.isFinite(percent) || percent < 0) throw new Error('경사는 0 이상이어야 해요.');
  if (!Number.isFinite(run) || run < 0) throw new Error('수평 거리는 0 이상이어야 해요.');
  const rise = run * (percent / 100);
  return { rise: round(rise), length: round(Math.hypot(rise, run)) };
}

/** 그림용: 경사 %를 0~1 사이 그림 비율(높이/너비)로. 너무 가파르거나 완만하면 보기 좋게 자른다 */
export function drawRatio(percent) {
  return Math.min(Math.max(percent / 100, 0.02), 1.6);
}

/** 자주 쓰는 경사 (비율 1:N) */
export const COMMON_RATIOS = [8, 10, 12, 15, 18, 20];
