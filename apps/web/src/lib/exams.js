// 자격증 시험일정 (순수 로직). 데이터는 /api/exams (정기 회차·종목 목록), /api/exams/jm?cd= (종목 하나, 상시 회차 포함)
// 원본: 한국산업인력공단 큐넷 공개 API. 날짜는 모두 'YYYY-MM-DD' 문자열(한국 날짜)로 비교한다.
import { normalize, toChosung } from './search.js';

/** @typedef {{ reg: [string, string][], exam: [string, string] | null, pass: string | null }} Part */
/** @typedef {{ year: number, seq: number, qual: string, grade: string, kind: string, title: string, doc: Part | null, prac: Part | null }} Round */
/** @typedef {{ cd: string, name: string, grade: string, qual: string, field: string, sub: string }} Jm */

export const GRADE_TABS = [['기사', '기사·산업기사'], ['기능사', '기능사'], ['기능장', '기능장'], ['기술사', '기술사']];
const DAY = 86400e3;
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
export const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`;
export const mdw = (d) => `${md(d)}(${WEEK[new Date(Date.parse(d)).getUTCDay()]})`;
/** '1/12(월) ~ 1/15(목)' (같은 날이면 하나만) */
export const range = (r) => (!r ? '-' : r[0] === r[1] ? mdw(r[0]) : `${mdw(r[0])} ~ ${mdw(r[1])}`);
/** '기사 (2026년도 제1회)' → '제1회' */
export const roundName = (r) => r.title.match(/제?\d+회(?:\s*\d차|\s*필기|\s*실기|\s*면접)?/)?.[0]?.replace(/^(\d)/, '제$1') ?? `${r.seq}회`;

/** 회차의 모든 일정 [{ part: '필기'|'실기'|'면접'(기술사 2차)|'시험'(전문자격), what: '접수'|'추가 접수'|'시험'|'발표', range: [s, e] }] (날짜순) */
export function events(r) {
  const out = [];
  for (const [key, part] of [['doc', r.qual === 'T' ? '필기' : '시험'], ['prac', r.grade === '기술사' ? '면접' : '실기']]) {
    const p = r[key];
    if (!p) continue;
    p.reg.forEach((w, i) => out.push({ part, what: i ? '추가 접수' : '접수', range: w }));
    if (p.exam) out.push({ part, what: '시험', range: p.exam });
    if (p.pass) out.push({ part, what: '발표', range: [p.pass, p.pass] });
  }
  return out.sort((a, b) => a.range[0].localeCompare(b.range[0]));
}

/** 회차의 마지막 날 (실기 발표 등) */
export const lastDay = (r) => events(r).reduce((m, e) => (e.range[1] > m ? e.range[1] : m), '0000');

/**
 * 오늘 기준 상태: 접수 중인 것과 다음 접수
 * @param {Round[]} rounds
 * @param {string} today
 * @returns {{ open: { round: Round, ev: any, left: number }[], next: { round: Round, ev: any, days: number } | null }}
 *   left: 접수 마감까지 남은 날 (0 = 오늘 마감)
 */
export function regStatus(rounds, today) {
  const open = [];
  let next = null;
  for (const round of rounds) {
    for (const ev of events(round)) {
      if (!ev.what.includes('접수')) continue;
      const [s, e] = ev.range;
      if (s <= today && today <= e) open.push({ round, ev, left: daysBetween(today, e) });
      else if (s > today && (!next || s < next.ev.range[0])) next = { round, ev, days: daysBetween(today, s) };
    }
  }
  open.sort((a, b) => a.ev.range[1].localeCompare(b.ev.range[1]));
  return { open, next };
}

/** 회차 상태 글자: '접수 중' | '진행 중' | 'D-n 접수' | '끝남' */
export function roundState(r, today) {
  const ev = events(r);
  if (!ev.length) return { key: 'none', text: '' };
  if (lastDay(r) < today) return { key: 'done', text: '끝남' };
  const reg = ev.find((e) => e.what.includes('접수') && e.range[0] <= today && today <= e.range[1]);
  if (reg) return { key: 'open', text: `${reg.part} ${reg.what} 중` };
  const up = ev.find((e) => e.what === '접수' && e.range[0] > today);
  if (ev[0].range[0] > today && up) return { key: 'soon', text: `${up.part} 접수 D-${daysBetween(today, up.range[0])}` };
  return { key: 'ing', text: '진행 중' };
}

/**
 * 처음 보여 줄 해: 올해 정기 회차가 다 끝났고 다음 해 일정이 있으면 다음 해
 * @param {Record<string, Round[]>} years
 */
export function defaultYear(years, today) {
  const y = Number(today.slice(0, 4));
  const cur = years?.[y] ?? [];
  const nxt = years?.[y + 1] ?? [];
  const allDone = cur.length > 0 && cur.every((r) => lastDay(r) < today);
  return (allDone || !cur.length) && nxt.length ? y + 1 : y;
}

/** 종목 검색: 이름(띄어쓰기 무시)·초성. 앞부분이 맞는 것, 짧은 이름 먼저 */
export function searchJm(list, query, limit = 8) {
  const q = normalize(query);
  if (!q) return [];
  const cho = /^[ㄱ-ㅎ]+$/.test(q);
  const scored = [];
  for (const j of list ?? []) {
    const n = normalize(j.name);
    const hay = cho ? toChosung(n) : n;
    const i = hay.indexOf(q);
    if (i < 0) continue;
    scored.push({ j, s: (i === 0 ? 0 : 100) + n.length });
  }
  return scored.sort((a, b) => a.s - b.s).slice(0, limit).map((x) => x.j);
}

/** 직무분야 목록 (국가기술자격, 종목 수 많은 순) */
export function fields(list) {
  const m = new Map();
  for (const j of list ?? []) if (j.qual === 'T' && j.field) m.set(j.field, (m.get(j.field) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name, n]) => ({ name, n }));
}

const GRADE_ORDER = ['기능사', '산업기사', '기사', '기능장', '기술사'];
/** 종목 이름으로 실제 등급 ('정보처리산업기사' → '산업기사'). 목록의 seriesnm은 산업기사도 '기사'로 온다 */
export const jmGrade = (j) => (j.qual !== 'T' ? '전문자격' : /산업기사$/.test(j.name) ? '산업기사' : j.grade);

/** 한 직무분야의 종목: 중분야별 → 등급 순 */
export function fieldJms(list, field) {
  const out = new Map();
  const rank = (j) => { const i = GRADE_ORDER.indexOf(jmGrade(j)); return i < 0 ? 9 : i; };
  for (const j of (list ?? []).filter((x) => x.qual === 'T' && x.field === field).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))) {
    const k = j.sub || field;
    if (!out.has(k)) out.set(k, []);
    out.get(k).push(j);
  }
  return [...out].map(([sub, jms]) => ({ sub, jms }));
}

/** 종목별 일정 정리: 정기 회차 전부 + 상시 회차는 오늘 이후 것만 (많으면 limit개) */
export function jmRounds(years, today, limit = 6) {
  const all = Object.values(years ?? {}).flat();
  const regular = all.filter((r) => r.kind === '정기');
  const always = all.filter((r) => r.kind === '상시' && lastDay(r) >= today).sort((a, b) => events(a)[0].range[0].localeCompare(events(b)[0].range[0]));
  return { regular, always: always.slice(0, limit), alwaysMore: Math.max(0, always.length - limit), hasAlways: all.some((r) => r.kind === '상시') };
}

const getJson = (fetchFn, url) => fetchFn(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
export const loadExams = (fetchFn = globalThis.fetch) => getJson(fetchFn, '/api/exams');
export const loadJm = (cd, fetchFn = globalThis.fetch) => getJson(fetchFn, `/api/exams/jm?cd=${encodeURIComponent(cd)}`);
