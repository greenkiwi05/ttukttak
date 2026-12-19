// 텍스트 정리 (순수 로직): 줄바꿈 합치기·공백 정리·빈 줄 정리·중복 줄 지우기·정렬.
// 입력한 글은 브라우저 안에서만 바꾸고 저장·전송하지 않는다.

const norm = (s) => String(s ?? '').replace(/\r\n?/g, '\n').replace(/ /g, ' ');

/**
 * 줄바꿈 합치기 (PDF·웹에서 복사한 글용).
 * mode 'para': 빈 줄(문단 사이)은 남기고 문단 안의 줄바꿈만 띄어쓰기로 합친다.
 * mode 'all': 모든 줄바꿈을 띄어쓰기로.
 * 영어 단어가 줄 끝에서 '-'로 나뉘어 있으면 붙인다 (infor-\nmation → information).
 */
export function joinLines(text, mode = 'para') {
  const s = norm(text);
  const join = (block) => block.split('\n').map((l) => l.trim()).filter(Boolean)
    .reduce((acc, l) => (!acc ? l : /[A-Za-z]-$/.test(acc) && /^[a-z]/.test(l) ? acc.slice(0, -1) + l : `${acc} ${l}`), '');
  if (mode === 'all') return join(s);
  return s.split(/\n[ \t]*\n+/).map(join).filter(Boolean).join('\n\n');
}

/** 공백 정리: 줄마다 앞뒤 공백을 지우고, 여러 칸 띄어쓰기·탭을 한 칸으로 */
export const tidySpaces = (text) => norm(text).split('\n').map((l) => l.replace(/[ \t　]+/g, ' ').trim()).join('\n');

/** 빈 줄: 'one' 여러 줄을 한 줄로, 'all' 모두 지우기. 맨 앞뒤 빈 줄은 지운다 */
export function blankLines(text, mode = 'one') {
  const lines = norm(text).split('\n');
  const out = [];
  for (const l of lines) {
    const blank = !l.trim();
    if (blank && (mode === 'all' || !out.length || !out[out.length - 1].trim())) continue;
    out.push(blank ? '' : l);
  }
  while (out.length && !out[out.length - 1].trim()) out.pop();
  return out.join('\n');
}

/** 중복 줄 지우기 (처음 나온 줄만 남김). ignoreSpace: 앞뒤 공백 차이는 같은 줄로 */
export function dedupe(text, ignoreSpace = true) {
  const seen = new Set();
  let removed = 0;
  const out = [];
  for (const l of norm(text).split('\n')) {
    const key = ignoreSpace ? l.trim() : l;
    if (key && seen.has(key)) { removed++; continue; }
    if (key) seen.add(key);
    out.push(l);
  }
  return { text: out.join('\n'), removed };
}

const collator = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' });
/** 줄 정렬 (가나다·ABC·숫자 크기순). 빈 줄은 빼고 정렬한다 */
export function sortLines(text, dir = 'asc') {
  const lines = norm(text).split('\n').filter((l) => l.trim());
  lines.sort((a, b) => collator.compare(a.trim(), b.trim()));
  if (dir === 'desc') lines.reverse();
  return lines.join('\n');
}

/**
 * 고른 정리를 정해진 순서로 적용: 줄바꿈 합치기 → 공백 → 중복 → 빈 줄 → 정렬
 * @param {{ join?: ''|'para'|'all', spaces?: boolean, blank?: ''|'one'|'all', dedupe?: boolean, sort?: ''|'asc'|'desc' }} o
 */
export function clean(text, o = {}) {
  let t = norm(text);
  let removed = 0;
  if (o.join) t = joinLines(t, o.join);
  if (o.spaces) t = tidySpaces(t);
  if (o.dedupe) { const r = dedupe(t); t = r.text; removed = r.removed; }
  if (o.blank) t = blankLines(t, o.blank); // 중복을 지우고 남은 빈 줄까지 정리
  if (o.sort) t = sortLines(t, o.sort);
  return { text: t, removed };
}

/** 줄 수·글자 수 (공백 포함) */
export function stats(text) {
  const s = norm(text);
  return { lines: s ? s.split('\n').length : 0, chars: [...s].length };
}
