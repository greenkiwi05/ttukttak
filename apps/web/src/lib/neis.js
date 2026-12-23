// 나이스(NEIS) 바이트 계산 (순수 함수).
// 교육부 학교생활기록부 종합지원포털 답변: 한글 1자 3Byte, 영문·숫자 1Byte, 엔터 1Byte → UTF-8 바이트 수와 같다(줄바꿈은 \n 하나로 센다).
// 항목별 최대 글자수는 해마다 바뀌므로 하드코딩하지 않고 사용자가 넣는다.
import { graphemes } from './charCount.js';

const enc = new TextEncoder();
const norm = (t) => String(t ?? '').replace(/\r\n?/g, '\n');
const bytesOf = (s) => enc.encode(s).length;

/** 나이스 기준 바이트 수 */
export const neisBytes = (text) => bytesOf(norm(text));

/** 바이트 제한 안으로 자르기 (글자 중간을 자르지 않는다) */
export function cutToBytes(text, limit) {
  const t = norm(text);
  if (!(limit > 0)) return '';
  let used = 0, out = '';
  for (const g of graphemes(t)) {
    const b = bytesOf(g);
    if (used + b > limit) break;
    used += b; out += g;
  }
  return out;
}

/** 한글 글자 수 ↔ 바이트 (한글 1자 = 3바이트) */
export const bytesForHangul = (chars) => Math.max(0, Math.round(Number(chars) || 0)) * 3;
export const hangulForBytes = (bytes) => Math.floor(Math.max(0, Number(bytes) || 0) / 3);

/**
 * 바이트가 한글(3)·영문(1)과 다른 글자 (가운뎃점 2바이트, 이모지 4바이트 등)
 * @returns {{ ch: string, bytes: number, count: number }[]}
 */
export function unusualChars(text) {
  const m = new Map();
  for (const g of graphemes(norm(text))) {
    const b = bytesOf(g);
    if (b === 1 || (b === 3 && /^[가-힣ㄱ-ㆎ]$/.test(g))) continue;
    const e = m.get(g) ?? { ch: g, bytes: b, count: 0 };
    e.count++; m.set(g, e);
  }
  return [...m.values()].sort((a, b) => b.count - a.count);
}

/** 붙여 넣은 글 정리: 줄 끝 공백 삭제, 겹친 띄어쓰기를 하나로, 빈 줄은 최대 한 줄, 앞뒤 공백 삭제 */
export function tidy(text) {
  return norm(text)
    .replace(/[ 　]/g, ' ')
    .replace(/[ \t]+$/gm, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** 줄바꿈(엔터) 수 */
export const enterCount = (text) => (norm(text).match(/\n/g) ?? []).length;

// ── 여러 명 한꺼번에 세기 ──

/** 엑셀 열 붙여넣기: 줄바꿈이 든 칸은 "..."로 감싸져 오고 안의 "는 ""로 바뀐다 */
function excelCells(t) {
  const out = [];
  let i = 0;
  while (i <= t.length) {
    let cell = null, end = -1;
    if (t[i] === '"') {
      // 따옴표로 감싼 칸인지 확인 (닫는 따옴표 뒤가 줄 끝이고, 안에 줄바꿈이 있을 때만)
      let j = i + 1, s = '';
      for (; j < t.length; j++) {
        if (t[j] === '"') { if (t[j + 1] === '"') { s += '"'; j++; continue; } break; }
        s += t[j];
      }
      if (j < t.length && (t[j + 1] === '\n' || j + 1 === t.length) && s.includes('\n')) { cell = s; end = j + 1; }
    }
    if (cell === null) { end = t.indexOf('\n', i); if (end < 0) end = t.length; cell = t.slice(i, end); }
    out.push(cell);
    i = end + 1;
  }
  return out;
}

/**
 * 여러 명의 글 나누기.
 * mode 'blank': 빈 줄로 구분 (한 사람 글 안의 줄바꿈은 그대로)
 * mode 'line' : 한 줄에 한 명 (엑셀 열을 복사해 붙여 넣은 경우, 줄바꿈이 든 칸도 한 명으로)
 */
export function splitEntries(text, mode = 'blank') {
  const t = norm(text);
  const parts = mode === 'line' ? excelCells(t) : t.split(/\n[ \t　]*\n/);
  return parts.map((s) => s.replace(/^\n+|\n+$/g, '')).filter((s) => s.trim());
}

/** 글마다 바이트·초과 여부 (limit 0이면 초과 판단 안 함) */
export function checkEntries(entries, limit = 0) {
  return entries.map((text, i) => {
    const bytes = neisBytes(text);
    const g = graphemes(text.replace(/\s+/g, ' ').trim());
    return { no: i + 1, text, bytes, over: limit > 0 ? bytes - limit : 0, preview: g.length > 18 ? g.slice(0, 18).join('') + '…' : g.join('') };
  });
}
