// 시간 계산기 (순수 로직). 모든 계산은 초 단위 정수.
//  - 시간(기간) 입력: '1:30'(1시간 30분), '1:30:15', '1시간 30분 15초', '90분', '45초', '1.5시간', 숫자만 쓰면 '분'
//  - 시각 입력: workHours.js의 parseTime ('0930', '9:30', '21시 5분')
import { parseTime } from './workHours.js';

/** 기간 문자열 → 초 (앞에 '-'를 붙이면 빼기). 해석 불가면 null */
export function parseDuration(str) {
  let s = String(str ?? '').trim().replace(/\s+/g, '');
  if (!s) return null;
  let sign = 1;
  if (s[0] === '-' || s[0] === '−') { sign = -1; s = s.slice(1); }
  else if (s[0] === '+') s = s.slice(1);
  let sec = null;
  let m;
  if ((m = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(s))) {
    if (+m[2] > 59 || (m[3] && +m[3] > 59)) return null;
    sec = +m[1] * 3600 + +m[2] * 60 + (m[3] ? +m[3] : 0);
  } else if ((m = /^(?:(\d+(?:\.\d+)?)(?:시간|h))?(?:(\d+(?:\.\d+)?)(?:분|m|min))?(?:(\d+(?:\.\d+)?)(?:초|s|sec))?$/i.exec(s)) && (m[1] || m[2] || m[3])) {
    sec = Math.round((+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0)));
  } else if (/^\d+(?:\.\d+)?$/.test(s)) {
    sec = Math.round(+s * 60); // 숫자만 쓰면 분
  } else return null;
  return sign * sec;
}

/** 초 → '2시간 15분 30초' (0인 부분 생략, 음수는 앞에 '-') */
export function fmtHMS(sec) {
  const neg = sec < 0;
  let s = Math.abs(Math.round(sec));
  const h = Math.floor(s / 3600); s %= 3600;
  const m = Math.floor(s / 60), r = s % 60;
  const parts = [];
  if (h) parts.push(`${h}시간`);
  if (m) parts.push(`${m}분`);
  if (r || !parts.length) parts.push(`${r}초`);
  return (neg ? '-' : '') + parts.join(' ');
}

/** 초 → 'H:MM' 또는 'H:MM:SS' */
export function fmtColon(sec) {
  const neg = sec < 0;
  let s = Math.abs(Math.round(sec));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return (neg ? '-' : '') + `${h}:${String(m).padStart(2, '0')}` + (r ? `:${String(r).padStart(2, '0')}` : '');
}

/**
 * 기준 시각 ± 기간 → 결과 시각과 날짜 이동
 * @returns {{ time:string, dayOffset:number } | { error:string }}
 */
export function addToClock(clockStr, deltaSec) {
  const c = parseTime(clockStr);
  if (c === null) return { error: '기준 시각을 확인해 주세요. 예: 09:30' };
  if (deltaSec === null || deltaSec === undefined || Number.isNaN(deltaSec)) return { error: '더하거나 뺄 시간을 확인해 주세요. 예: 1:30, 90분' };
  const total = c * 60 + deltaSec;
  const day = 86400;
  const dayOffset = Math.floor(total / day);
  const t = ((total % day) + day) % day;
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return { time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` + (s ? `:${String(s).padStart(2, '0')}` : ''), dayOffset };
}

/** 두 시각 사이 (끝이 시작보다 이르면 다음 날로 본다) */
export function clockDiff(startStr, endStr) {
  const s = parseTime(startStr), e = parseTime(endStr);
  if (s === null) return { error: '시작 시각을 확인해 주세요. 예: 09:30' };
  if (e === null) return { error: '끝 시각을 확인해 주세요. 예: 18:00' };
  const overnight = e < s;
  return { sec: ((overnight ? e + 1440 : e) - s) * 60, overnight };
}

/** 여러 기간 합계. 줄마다 하나씩, '-'로 시작하면 뺀다 */
export function sumDurations(text) {
  const lines = String(text ?? '').split(/[\n,]/).map((x) => x.trim()).filter(Boolean);
  let total = 0;
  const bad = [];
  for (const l of lines) {
    const v = parseDuration(l);
    if (v === null) bad.push(l); else total += v;
  }
  return { total, count: lines.length - bad.length, bad };
}

// ── 24시간제 ↔ 오전·오후 변환 ──
const AM_RE = /^(오전|am|a\.m\.?)\s*/i;
const PM_RE = /^(오후|pm|p\.m\.?)\s*/i;

/**
 * 시각 문자열 → { min, from } ('오후 8시 30분'·'pm 8:30'이면 from '12', '20:30'·'20시 30분'이면 from '24').
 * '오전·오후'가 붙으면 시는 0~12만 받는다 (오전 12시 = 0시, 오후 12시 = 12시). 해석 불가면 null
 */
export function parseClock(str) {
  let s = String(str ?? '').trim().replace(/\s+/g, ' ');
  if (!s) return null;
  // 'pm 8:30', '8:30 pm', '8시 오후' 모두 받기
  const tail = /\s*(오전|오후|am|pm|a\.m\.?|p\.m\.?)$/i.exec(s);
  if (tail && !AM_RE.test(s) && !PM_RE.test(s)) s = `${tail[1]} ${s.slice(0, tail.index)}`;
  let half = null;
  if (AM_RE.test(s)) { half = 'am'; s = s.replace(AM_RE, ''); }
  else if (PM_RE.test(s)) { half = 'pm'; s = s.replace(PM_RE, ''); }
  if (!half) {
    const m = parseTime(s);
    return m === null ? null : { min: m % 1440, from: '24' };
  }
  const parts = s.split(/[^\d]+/).filter(Boolean);
  if (!parts.length || parts.length > 2) return null;
  let h, mm;
  if (parts.length === 2) { h = +parts[0]; mm = +parts[1]; }
  else if (parts[0].length <= 2) { h = +parts[0]; mm = 0; }
  else if (parts[0].length <= 4) { h = +parts[0].slice(0, -2); mm = +parts[0].slice(-2); }
  else return null;
  if (h > 12 || mm > 59) return null;
  const h24 = half === 'am' ? (h === 12 ? 0 : h) : (h === 12 ? 12 : h + 12);
  return { min: h24 * 60 + mm, from: '12' };
}

/** 분(0~1439) → '오후 8시 30분'. 0시는 '오전 12시 (자정)', 12시는 '오후 12시 (정오)' */
export function to12h(min) {
  const h = Math.floor(min / 60) % 24, m = min % 60;
  const half = h < 12 ? '오전' : '오후';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const note = m === 0 && h === 0 ? ' (자정)' : m === 0 && h === 12 ? ' (정오)' : '';
  return `${half} ${h12}시${m ? ` ${m}분` : ''}${note}`;
}

/** 분 → { colon: '20:30', ko: '20시 30분' } */
export function to24h(min) {
  const h = Math.floor(min / 60) % 24, m = min % 60;
  return { colon: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, ko: `${h}시${m ? ` ${m}분` : ''}` };
}

/** 0~23시 변환표 [[24시간제 시, '오전 12시 (자정)'], ...] */
export const AMPM_TABLE = Array.from({ length: 24 }, (_, h) => [h, to12h(h * 60)]);
