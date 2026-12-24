// 교실 자리 배치 (순수 함수). 명단은 화면에만 있고 저장·전송하지 않는다.
// 자리 id는 'r-c' (r: 앞에서부터 줄 번호, c: 왼쪽에서부터 칸 번호, 학생이 칠판을 볼 때 기준, 0부터).

export const SEAT_LIMITS = { rows: [1, 12], cols: [1, 12] };
export const sid = (r, c) => `${r}-${c}`;
export const parseSid = (id) => id.split('-').map(Number);
const clamp = (n, [lo, hi]) => Math.min(hi, Math.max(lo, Math.round(Number(n) || lo)));

/** 명단: 한 줄(또는 쉼표)에 한 명. 같은 이름은 (2), (3)을 붙여 구분 */
export function parseNames(text) {
  const seen = new Map();
  const out = [];
  for (const raw of String(text ?? '').split(/[\n,\t]/)) {
    const n = raw.trim();
    if (!n) continue;
    const k = (seen.get(n) ?? 0) + 1;
    seen.set(n, k);
    out.push(k === 1 ? n : `${n}(${k})`);
  }
  return out;
}

/** 번호만으로 명단 (1번~n번) */
export const numberNames = (n) => Array.from({ length: clamp(n, [1, 144]) }, (_, i) => `${i + 1}번`);

/** 떨어뜨릴 학생 묶음: 한 줄에 두 명 이상 (쉼표·띄어쓰기·/ 로 구분), 명단에 있는 이름만 */
export function parseGroups(text, names) {
  const set = new Set(names);
  const groups = [];
  for (const line of String(text ?? '').split('\n')) {
    const g = [...new Set(line.split(/[,/·\s]+/).map((s) => s.trim()).filter((s) => set.has(s)))];
    if (g.length >= 2) groups.push(g);
  }
  return groups;
}

/** 쓸 수 있는 자리 목록 (앞줄부터, 왼쪽부터) */
export function seatList(rows, cols, off = []) {
  const r = clamp(rows, SEAT_LIMITS.rows), c = clamp(cols, SEAT_LIMITS.cols);
  const skip = new Set(off);
  const out = [];
  for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) if (!skip.has(sid(i, j))) out.push(sid(i, j));
  return out;
}

/** 두 자리가 붙어 있나 (앞뒤·옆·대각선 한 칸) */
export function near(a, b) {
  const [r1, c1] = parseSid(a), [r2, c2] = parseSid(b);
  return a !== b && Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1;
}

/** 짝 모드에서 같은 책상(두 칸 묶음)인가 */
export const deskmates = (a, b) => { const [r1, c1] = parseSid(a), [r2, c2] = parseSid(b); return r1 === r2 && Math.floor(c1 / 2) === Math.floor(c2 / 2) && c1 !== c2; };

function shuffle(a, rand) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** 떨어뜨릴 묶음 중 붙어 앉은 쌍 수 */
export function violations(map, groups) {
  const where = new Map(Object.entries(map).map(([s, n]) => [n, s]));
  let v = 0;
  for (const g of groups) for (let i = 0; i < g.length; i++) for (let k = i + 1; k < g.length; k++) {
    const a = where.get(g[i]), b = where.get(g[k]);
    if (a && b && near(a, b)) v++;
  }
  return v;
}

/**
 * 자리 배치
 * @param {{ names: string[], seats: string[], locks?: Record<string,string>, front?: string[], frontRows?: number, apart?: string[][], fillFront?: boolean, rand?: () => number, tries?: number }} o
 *   fillFront: 학생이 자리보다 적으면 앞줄부터 채우고 빈자리는 뒤쪽에 남긴다
 *   locks: 자리 id → 이름 (그 자리에 고정), front: 앞쪽 frontRows줄에 앉힐 학생, apart: 서로 붙지 않게 할 묶음
 * @returns {{ map: Record<string,string>, left: number, error?: 'TOO_MANY' | 'FRONT_FULL' }} left: 지키지 못한 '떨어뜨리기' 쌍 수
 */
export function arrange({ names, seats, locks = {}, front = [], frontRows = 1, apart = [], fillFront = false, rand = Math.random, tries = 3000 }) {
  if (names.length > seats.length) return { map: {}, left: 0, error: 'TOO_MANY' };
  const seatSet = new Set(seats);
  const fixed = Object.fromEntries(Object.entries(locks).filter(([s, n]) => seatSet.has(s) && names.includes(n)));
  const lockedNames = new Set(Object.values(fixed));
  const open = seats.filter((s) => !fixed[s]);
  const frontSet = new Set(front.filter((n) => names.includes(n) && !lockedNames.has(n)));
  const frontSeats = open.filter((s) => parseSid(s)[0] < frontRows);
  if (frontSet.size > frontSeats.length) return { map: {}, left: 0, error: 'FRONT_FULL' };
  const rest = names.filter((n) => !lockedNames.has(n) && !frontSet.has(n));

  const need = frontSet.size + rest.length;
  let best = null, bestV = Infinity;
  for (let t = 0; t < Math.max(1, tries); t++) {
    const map = { ...fixed };
    // 쓸 자리 고르기: fillFront면 앞줄부터 채우고 남는 자리는 뒤로 (같은 줄 안에서는 무작위)
    let pool = shuffle([...open], rand);
    if (fillFront) pool = pool.map((s, i) => [s, i]).sort((a, b) => parseSid(a[0])[0] - parseSid(b[0])[0] || a[1] - b[1]).map((x) => x[0]);
    let chosen = pool.slice(0, need);
    // 앞자리 학생 몫이 모자라면 앞쪽 빈자리를 끌어오고 뒤쪽 자리를 뺀다
    const isFront = (s) => parseSid(s)[0] < frontRows;
    let fs = chosen.filter(isFront);
    if (fs.length < frontSet.size) {
      const extra = shuffle(frontSeats.filter((s) => !chosen.includes(s)), rand).slice(0, frontSet.size - fs.length);
      const backs = chosen.filter((s) => !isFront(s));
      const drop = new Set(backs.slice(backs.length - extra.length));
      chosen = [...chosen.filter((s) => !drop.has(s)), ...extra];
      fs = chosen.filter(isFront);
    }
    fs = shuffle(fs, rand);
    const fn = shuffle([...frontSet], rand);
    fn.forEach((n, i) => (map[fs[i]] = n));
    const used = new Set(fs.slice(0, fn.length));
    const others = shuffle(chosen.filter((s) => !used.has(s)), rand);
    shuffle([...rest], rand).forEach((n, i) => (map[others[i]] = n));
    const v = apart.length ? violations(map, apart) : 0;
    if (v < bestV) { best = map; bestV = v; }
    if (v === 0) break;
  }
  return { map: best ?? {}, left: bestV === Infinity ? 0 : bestV };
}

/** 두 자리 바꾸기 (빈자리와도 바꿀 수 있음) */
export function swap(map, a, b) {
  const m = { ...map };
  const x = m[a], y = m[b];
  if (y === undefined) delete m[a]; else m[a] = y;
  if (x === undefined) delete m[b]; else m[b] = x;
  return m;
}
