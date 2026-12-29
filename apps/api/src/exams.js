// 국가자격 시험일정: 한국산업인력공단(큐넷) 공개 API를 받아 KV에 두고, 종목별 일정은 요청 때 받아 캐시한다.
// 키: HOLIDAY_KEY (공휴일과 같은 공공데이터포털 일반 인증키, Decoding). 출처 표시: 한국산업인력공단 큐넷.
// - 시험일정: 국가자격 시험일정 조회 서비스 (apis.data.go.kr/B490007/qualExamSchd, JSON, 한 페이지 최대 50개)
// - 종목 목록: 국가자격 종목 목록 정보 (openapi.q-net.or.kr, XML, 한 번에 전체)
// - 다음 해 일정은 큐넷이 API에 올린 뒤에야 나온다 (보통 해가 바뀔 무렵). 없으면 빈 목록으로 둔다.
// 응답 형식이 바뀌면 이 파일만 고친다.

export const EXAM_API = 'https://apis.data.go.kr/B490007/qualExamSchd/getQualExamSchdList';
export const JM_API = 'http://openapi.q-net.or.kr/api/service/rest/InquiryListNationalQualifcationSVC/getList';
export const EXAMS_KV = 'exams:latest';
export const EXAM_SOURCE = '한국산업인력공단 큐넷 (국가자격 시험일정)';
const PAGE_ROWS = 50; // API 최대
const MAX_PAGES = 4;
const REFRESH_MS = 12 * 3600e3; // 하루 두 번이면 충분 (공고된 일정은 거의 안 바뀜)

export const GRADES = ['기능사', '기사', '기능장', '기술사'];
const ymd = (s) => { const d = String(s ?? '').trim(); return /^\d{8}$/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : null; };
const span = (a, b) => { const s = ymd(a), e = ymd(b) ?? s; return s ? [s, e && e >= s ? e : s] : null; };
export const kstYear = (now = Date.now()) => new Date(now + 9 * 3600e3).getUTCFullYear();

/** '국가기술자격 기사 (2026년도 제3회)' → '기사' (기사 회차는 산업기사도 함께 본다) */
export function gradeOf(description, qual) {
  if (qual !== 'T') return qual === 'S' ? '전문자격' : '기타';
  const m = String(description ?? '').match(/국가기술자격\s*(기능사|기사|기능장|기술사)/);
  return m ? m[1] : '기타';
}

/**
 * 회차 종류: '정기' | '상시' | '기타'
 * - 기사·기능장·기술사·전문자격은 정기 회차만 온다.
 * - 기능사는 정기(1~4회)와 상시 회차가 같은 번호로 섞여 온다. 상시 필기는 시험 첫날 바로 발표돼서
 *   (발표일 = 시험 시작일) 이것으로 가른다. 5~199회는 상시, 0회·200회 이상은 특별 검정 등 기타.
 *   (큐넷 종목별 시험정보 API의 '정기 기능사 N회'·'상시 기능사 N회' 구분과 맞춰 확인함)
 */
export function kindOf(grade, seq, doc) {
  if (grade !== '기능사') return '정기';
  if (!(seq >= 1) || seq >= 200) return '기타';
  if (seq >= 5) return '상시';
  return doc && doc.exam && doc.pass === doc.exam[0] ? '상시' : '정기';
}

/** 응답 한 줄 → 회차 */
function toRound(o) {
  const qual = String(o?.qualgbCd ?? '').trim();
  const seq = Number(o?.implSeq);
  const grade = gradeOf(o?.description, qual);
  const part = (p) => {
    const reg = span(o?.[`${p}RegStartDt`], o?.[`${p}RegEndDt`]);
    const exam = span(o?.[`${p}ExamStartDt`], o?.[`${p}ExamEndDt`]);
    const pass = ymd(o?.[`${p}PassDt`]);
    return reg || exam || pass ? { reg: reg ? [reg] : [], exam, pass } : null;
  };
  const doc = part('doc'), prac = part('prac');
  return {
    year: Number(o?.implYy), seq, qual, grade, kind: kindOf(grade, seq, doc),
    title: String(o?.description ?? '').replace(/^국가기술자격\s*/, '').trim(),
    doc, prac,
  };
}

const firstDate = (r) => r.doc?.reg[0]?.[0] ?? r.doc?.exam?.[0] ?? r.prac?.reg[0]?.[0] ?? r.prac?.exam?.[0] ?? '9999';

/** 같은 회차(이름·종류·시험 날짜가 같음)가 접수 기간만 다르게 여러 줄로 오면 하나로 합치고 접수 기간을 모은다 */
export function mergeRounds(rounds) {
  const map = new Map();
  for (const r of rounds) {
    const k = `${r.year}|${r.qual}|${r.title}|${r.kind}|${r.doc?.exam ?? ""}|${r.prac?.exam ?? ""}`;
    const m = map.get(k);
    if (!m) { map.set(k, structuredClone(r)); continue; }
    for (const p of ['doc', 'prac']) {
      if (!r[p]) continue;
      if (!m[p]) { m[p] = structuredClone(r[p]); continue; }
      for (const w of r[p].reg) if (!m[p].reg.some((x) => x[0] === w[0] && x[1] === w[1])) m[p].reg.push(w);
      m[p].reg.sort((a, b) => a[0].localeCompare(b[0]));
      m[p].exam ??= r[p].exam;
      m[p].pass ??= r[p].pass;
    }
  }
  return [...map.values()].sort((a, b) => firstDate(a).localeCompare(firstDate(b)) || a.seq - b.seq);
}

/** 응답 → { items: 회차[], total } | { error } */
export function parseSchedule(body) {
  const gw = body?.OpenAPI_ServiceResponse?.cmmMsgHeader;
  if (gw) return { error: `${gw.returnAuthMsg ?? gw.errMsg ?? '오류'} (${gw.returnReasonCode ?? '?'})` };
  const head = body?.header ?? body?.response?.header;
  if (!head) return { error: '응답 형식이 달라요' };
  if (String(head.resultCode) !== '00') return { error: `${head.resultMsg ?? '오류'} (${head.resultCode})` };
  const b = body?.body ?? body?.response?.body;
  const raw = b?.items?.item ?? b?.items;
  const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw] : [];
  return { items: list.map(toRound).filter((r) => r.year && (r.doc || r.prac)), total: Number(b?.totalCount) || 0 };
}

/** 종목 목록 XML → [{ cd, name, grade, qual, field, sub }] (국가기술자격·국가전문자격) */
export function parseJmList(xml) {
  const s = String(xml ?? '');
  const code = s.match(/<resultCode>([^<]*)<\/resultCode>/)?.[1];
  if (code !== '00') return { error: `${s.match(/<resultMsg>([^<]*)<\/resultMsg>/)?.[1] ?? s.match(/<returnAuthMsg>([^<]*)/)?.[1] ?? '응답 형식이 달라요'} (${code ?? '?'})` };
  const tag = (blk, t) => (blk.match(new RegExp(`<${t}>([^<]*)</${t}>`))?.[1] ?? '').trim();
  const list = [...s.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => ({
    cd: tag(m[1], 'jmcd'), name: tag(m[1], 'jmfldnm'), grade: tag(m[1], 'seriesnm'),
    qual: tag(m[1], 'qualgbcd'), field: tag(m[1], 'obligfldnm'), sub: tag(m[1], 'mdobligfldnm'),
  })).filter((j) => /^\d{4}$/.test(j.cd) && j.name);
  if (!list.length) return { error: '종목이 없어요' };
  return { list };
}

async function getText(fetch, url, accept) {
  try {
    const res = await fetch(url, { headers: { accept }, signal: AbortSignal.timeout(20000) }); // 큐넷 API가 가끔 아주 느리다
    const text = await res.text();
    return res.ok ? { text } : { error: `HTTP ${res.status}` };
  } catch (e) {
    return { error: '요청 실패: ' + (e instanceof Error ? e.message : String(e)) };
  }
}

/** 한 해(와 종목) 시험일정 전부 (페이지 넘기며) */
export async function fetchYear({ key, fetch, year, qual = '', jmCd = '' }) {
  const all = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const q = new URLSearchParams({ serviceKey: key, numOfRows: String(PAGE_ROWS), pageNo: String(page), dataFormat: 'json', implYy: String(year) });
    if (qual) q.set('qualgbCd', qual);
    if (jmCd) q.set('jmCd', jmCd);
    const r = await getText(fetch, `${EXAM_API}?${q}`, 'application/json');
    if ('error' in r) return r;
    let body;
    try { body = JSON.parse(r.text); } catch { return { error: '응답이 JSON이 아니에요 (키 오류 가능성)' }; }
    const p = parseSchedule(body);
    if ('error' in p) return p;
    all.push(...p.items);
    if (page * PAGE_ROWS >= p.total) break;
  }
  return { rounds: mergeRounds(all) };
}

/** 정기 작업: 12시간마다 올해·다음 해 국가기술자격 일정과 종목 목록 (호출 약 5회) */
export async function refreshExams({ kv, key, fetch, now = Date.now() }) {
  const saved = await kv.get(EXAMS_KV, 'json');
  if (saved?.fetchedAt && now - Date.parse(saved.fetchedAt) < REFRESH_MS - 120e3) return { skipped: true };
  if (!key) return { error: 'API 키가 없어요 (HOLIDAY_KEY)' };
  const y = kstYear(now);
  const years = {};
  for (const year of [y, y + 1]) {
    const r = await fetchYear({ key, fetch, year, qual: 'T' });
    if ('error' in r) {
      if (!saved?.years?.[year]) return r; // 처음이면 실패로 알리고, 전에 받은 값이 있으면 그대로 둔다
      years[year] = saved.years[year];
    } else years[year] = r.rounds.filter((x) => x.kind === '정기' && GRADES.includes(x.grade));
  }
  let jm = saved?.jm ?? [];
  const j = await getText(fetch, `${JM_API}?${new URLSearchParams({ serviceKey: key })}`, 'application/xml');
  if (!('error' in j)) { const p = parseJmList(j.text); if ('list' in p) jm = p.list; }
  if (!jm.length) return { error: '종목 목록을 받지 못했어요' };
  const data = { source: EXAM_SOURCE, fetchedAt: new Date(now).toISOString(), years, jm };
  await kv.put(EXAMS_KV, JSON.stringify(data));
  return { updated: true, counts: Object.fromEntries(Object.entries(years).map(([k, v]) => [k, v.length])) };
}

/** 종목 하나의 올해·다음 해 일정 (상시 회차 포함). 요청 때 부르고 결과는 캐시한다 */
export async function jmSchedule({ key, fetch, cd, now = Date.now() }) {
  if (!/^\d{4}$/.test(cd)) return { error: '종목 코드(4자리)를 보내 주세요', status: 400 };
  if (!key) return { error: 'API 키가 없어요', status: 503 };
  const y = kstYear(now);
  const years = {};
  for (const year of [y, y + 1]) {
    const r = await fetchYear({ key, fetch, year, jmCd: cd });
    if ('error' in r) return { error: r.error, status: 502 };
    years[year] = r.rounds;
  }
  return { cd, fetchedAt: new Date(now).toISOString(), years };
}
