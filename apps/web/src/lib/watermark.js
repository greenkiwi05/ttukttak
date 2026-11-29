// 신분증 사본 워터마크 (순수 로직). 그리기는 브라우저 canvas가 한다.
// 사진 위에 "○○ 제출용 · 그 외 사용 금지 · 날짜" 같은 글자를 비스듬히 반복해서 깐다.

export const PURPOSES = ['본인 확인용', '계좌 개설용', '입사 서류용', '임대차 계약용', '대출 서류용'];
export const COLORS = [
  { id: 'gray', label: '회색', css: '#555555' },
  { id: 'red', label: '빨강', css: '#d6336c' },
  { id: 'blue', label: '파랑', css: '#1c7ed6' },
  { id: 'white', label: '흰색', css: '#ffffff' },
];
export const SIZES = { small: 0.035, medium: 0.05, large: 0.07 };
export const MAX_TEXT = 60;
export const MAX_SIDE = 6000; // 이보다 큰 사진은 긴 변을 줄인다 (메모리 보호)

/** Date → '2026.11.29' */
export function fmtDate(d) {
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * 워터마크 문구 만들기
 * @param {{ to?: string, purpose?: string, date?: Date|null, ban?: boolean }} o
 * 예) { to: '○○은행', purpose: '계좌 개설용', date } → '○○은행 계좌 개설용 · 그 외 사용 금지 · 2026.11.29'
 */
export function buildText({ to = '', purpose = '', date = null, ban = true } = {}) {
  const head = [clean(to), clean(purpose)].filter(Boolean).join(' ');
  const parts = [head || '제출용', ban ? '그 외 사용 금지' : '', date ? fmtDate(date) : ''].filter(Boolean);
  return cutText(parts.join(' · '));
}

/** 줄바꿈·연속 공백 정리 */
export const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

/** 너무 긴 문구 자르기 (글자 단위, 이모지 안 깨지게) */
export function cutText(s, max = MAX_TEXT) {
  const a = [...clean(s)];
  return a.length > max ? a.slice(0, max).join('') : a.join('');
}

/** 사진 크기 → 글자 크기(px). 짧은 변 기준이라 세로·가로 사진 모두 비슷한 비율 */
export function fontSize(w, h, size = 'medium') {
  return Math.max(12, Math.round(Math.min(w, h) * (SIZES[size] ?? SIZES.medium)));
}

/** 너무 큰 사진은 긴 변을 MAX_SIDE로 */
export function fitSize(w, h, max = MAX_SIDE) {
  const s = Math.min(1, max / Math.max(w, h));
  return { w: Math.round(w * s), h: Math.round(h * s) };
}

/**
 * 비스듬히 반복할 글자 위치. 사진 가운데를 기준으로 돌린 좌표계에서 쓴다.
 * 돌려도 빈 귀퉁이가 없게 대각선 길이만큼 덮는다.
 * @param {number} w 사진 너비 @param {number} h 높이
 * @param {number} textW 글자 한 줄 폭(px) @param {number} font 글자 크기(px)
 * @param {number} density 0.5(듬성) ~ 2(촘촘)
 * @returns {{ x: number, y: number }[]} 글자 가운데 좌표 (사진 가운데가 0,0)
 */
export function tilePositions(w, h, textW, font, density = 1) {
  const d = Math.max(0.5, Math.min(2, density));
  const half = Math.ceil(Math.hypot(w, h) / 2);
  const stepX = Math.max(textW + font * 2, 1) / d;
  const stepY = (font * 4.5) / d;
  const out = [];
  let row = 0;
  for (let y = -half; y <= half; y += stepY, row++) {
    const shift = row % 2 ? stepX / 2 : 0; // 줄마다 반 칸 엇갈리게
    for (let x = -half - stepX + shift; x <= half + stepX; x += stepX) out.push({ x: Math.round(x), y: Math.round(y) });
  }
  return out;
}

/** 'IMG_1234.HEIC' 등 → 'IMG_1234_워터마크.jpg' */
export function markedName(name) {
  return `${String(name ?? 'photo').replace(/\.[^.]+$/, '') || 'photo'}_워터마크.jpg`;
}
