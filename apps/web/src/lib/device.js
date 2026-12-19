// 기기 테스트(웹캠·마이크·스피커·불량화소) 공용 순수 로직.
// 카메라 화면과 마이크 소리는 브라우저 안에서만 쓰고 어디에도 보내거나 저장하지 않는다.

/** getUserMedia 오류 → 사용자 안내 문구 */
export function mediaError(err, what = '카메라') {
  const name = err?.name ?? '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return `${what} 사용을 허용하지 않았어요. 주소창 왼쪽 자물쇠(사이트 설정)에서 ${what}를 '허용'으로 바꾼 뒤 다시 눌러 주세요.`;
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return `연결된 ${what}를 찾지 못했어요. 케이블이 꽂혀 있는지, 다른 ${what}를 골랐는지 확인해 주세요.`;
  if (name === 'NotReadableError' || name === 'AbortError') return `${what}를 다른 프로그램(줌·카카오톡·팀즈 등)이 쓰고 있을 수 있어요. 그 프로그램을 끄고 다시 시도해 주세요.`;
  if (name === 'TypeError') return '이 브라우저에서는 테스트할 수 없어요. 크롬·엣지·사파리 최신 버전에서 열어 주세요.';
  return `${what}를 켜지 못했어요. 브라우저를 새로 고친 뒤 다시 시도해 주세요.`;
}

/** 해상도 → 흔히 부르는 이름 (세로 기준) */
export function resolutionName(w, h) {
  const s = Math.min(w, h);
  if (!(s > 0)) return '';
  if (s >= 2160) return '4K (2160p)';
  if (s >= 1440) return 'QHD (1440p)';
  if (s >= 1080) return 'Full HD (1080p)';
  if (s >= 720) return 'HD (720p)';
  if (s >= 480) return 'SD (480p)';
  return '저해상도';
}

/** 마이크 샘플(-1~1) → RMS(0~1) */
export function rms(samples) {
  if (!samples?.length) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

/** RMS → dBFS (무음은 -100) */
export const toDb = (r) => (r > 0 ? Math.max(-100, 20 * Math.log10(r)) : -100);

/** dBFS → 소리 막대 0~100 (-60dB 이하는 0) */
export const levelPercent = (db) => Math.round(Math.min(100, Math.max(0, ((db + 60) / 60) * 100)));

/** 소리 크기 상태 문구 */
export function levelLabel(db) {
  if (db < -55) return '조용해요 (소리가 거의 안 들어와요)';
  if (db < -35) return '작게 들어와요';
  if (db < -12) return '잘 들어와요';
  return '아주 커요 (너무 크면 소리가 깨질 수 있어요)';
}

/** 스피커 테스트 방향 → [왼쪽, 오른쪽] 음량 */
export const SIDES = [
  ['left', '왼쪽'],
  ['both', '양쪽'],
  ['right', '오른쪽'],
];
export function sideGains(side) {
  if (side === 'left') return [1, 0];
  if (side === 'right') return [0, 1];
  return [1, 1];
}

/** 불량화소 테스트 화면 색 */
export const PIXEL_COLORS = [
  ['#ff0000', '빨강'],
  ['#00ff00', '초록'],
  ['#0000ff', '파랑'],
  ['#ffffff', '흰색'],
  ['#000000', '검정'],
  ['#808080', '회색'],
];
/** 다음·이전 색 (끝에서 처음으로 돈다) */
export const stepColor = (i, dir = 1, n = PIXEL_COLORS.length) => (((i + dir) % n) + n) % n;
/** 배경색에 맞는 안내 글자색 */
export const textOn = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum > 140 ? '#000000' : '#ffffff';
};
