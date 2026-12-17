// 금 시세: 금융위원회 일반상품시세정보(공공데이터포털) V2의 KRX 금시장 시세를 받아 KV에 둔다.
// 키: HOLIDAY_KEY (공휴일과 같은 공공데이터포털 일반 인증키, Decoding). 출처 표시: 금융위원회 일반상품시세정보(KRX 금시장).
// - 2026년 말 V1(GetGeneralProductInfoService/getGoldPriceInfo)은 폐기되고 V2 주소로 바뀌었다.
// - 갱신: 기준일 다음 영업일 오후 1시 이후 하루 1회 (금요일 값은 월요일에). 가격은 1g당 원.
// 응답 형식이 바뀌면 이 파일만 고친다.

export const GOLD_API = 'https://apis.data.go.kr/1160100/GetGeneralProductInfoService_V2/getGoldPriceInfo_V2';
export const GOLD_KV = 'gold:latest';
export const GOLD_SOURCE = '금융위원회 일반상품시세정보(KRX 금시장)';
/** 대표 종목: 거래가 가장 많은 1kg 종목 (값은 1g당 가격). 없으면 다른 금 종목 */
const MAIN = /99\.99_1kg/i;
// 새 값은 영업일 오후 1시 이후 하루 한 번 → 13~18시(KST)는 1시간마다, 그 밖에는 3시간마다
const refreshMs = (now) => { const h = new Date(now + 9 * 3600e3).getUTCHours(); return h >= 13 && h <= 18 ? 3600e3 : 3 * 3600e3; };
const HISTORY_DAYS = 370; // 그래프용 최근 1년 (영업일 약 250일 × 종목 2개 ≈ 500줄)
const PAGE_ROWS = 1000;
const MAX_PAGES = 3;

const num = (v) => { const n = Number(String(v ?? '').replace(/,/g, '').trim()); return Number.isFinite(n) ? n : null; };
const ymd = (s) => { const d = String(s ?? '').trim(); return /^\d{8}$/.test(d) ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : null; };
const compact = (date) => date.replaceAll('-', '');

/** 한국 날짜 YYYY-MM-DD (days만큼 이전) */
export function kstDay(now = Date.now(), days = 0) {
  return new Date(now + 9 * 3600e3 - days * 86400e3).toISOString().slice(0, 10);
}

/**
 * 응답 → { date, name, price, diff, rate, open, high, low, history: [[date, price], ...] } | { error }
 * history는 대표 종목의 날짜 오름차순 종가
 */
export function parseGold(body) {
  const gw = body?.OpenAPI_ServiceResponse?.cmmMsgHeader; // 게이트웨이 오류 (키 오류 등)
  if (gw) return { error: `${gw.returnAuthMsg ?? gw.errMsg ?? '오류'} (${gw.returnReasonCode ?? '?'})` };
  const head = body?.response?.header;
  if (!head) return { error: '응답 형식이 달라요' };
  if (String(head.resultCode) !== '00') return { error: `${head.resultMsg ?? '오류'} (${head.resultCode})` };
  const raw = body?.response?.body?.items?.item;
  const items = (Array.isArray(raw) ? raw : raw ? [raw] : [])
    .map((o) => ({ date: ymd(o?.basDt), name: String(o?.itmsNm ?? '').trim(), price: num(o?.clpr), diff: num(o?.vs), rate: num(o?.fltRt), open: num(o?.mkp), high: num(o?.hipr), low: num(o?.lopr) }))
    .filter((x) => x.date && x.name && x.price > 0);
  if (!items.length) return { error: '금 시세 항목이 없어요' };
  const names = [...new Set(items.map((x) => x.name))];
  const name = names.find((n) => MAIN.test(n)) ?? names.find((n) => !/미니/.test(n)) ?? names[0];
  const mine = items.filter((x) => x.name === name).sort((a, b) => a.date.localeCompare(b.date));
  const byDate = new Map(mine.map((x) => [x.date, x.price])); // 같은 날이 두 번 오면 하나만
  const last = mine[mine.length - 1];
  return { ...last, history: [...byDate] };
}

async function getJson(fetch, url) {
  try {
    const res = await fetch(url, { headers: { accept: 'application/json' } });
    const text = await res.text();
    try { return { body: JSON.parse(text) }; } catch { return { error: res.ok ? '응답이 JSON이 아니에요 (키 오류 가능성)' : `HTTP ${res.status}` }; }
  } catch (e) {
    return { error: '요청 실패: ' + (e instanceof Error ? e.message : String(e)) };
  }
}

/** 1~3시간이 지났으면 최근 1년치를 받는다 (보통 호출 1회, 많아도 3회). cron이 몇 초 늦게 돌아도 건너뛰지 않게 2분 여유 */
export async function refreshGold({ kv, key, fetch, now = Date.now() }) {
  const saved = await kv.get(GOLD_KV, 'json');
  if (saved?.fetchedAt && now - Date.parse(saved.fetchedAt) < refreshMs(now) - 120e3) return { skipped: true };
  if (!key) return { error: 'API 키가 없어요 (HOLIDAY_KEY)' };
  const all = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const q = new URLSearchParams({ serviceKey: key, resultType: 'json', numOfRows: String(PAGE_ROWS), pageNo: String(page), beginBasDt: compact(kstDay(now, HISTORY_DAYS)) });
    const r = await getJson(fetch, `${GOLD_API}?${q}`);
    if ('error' in r) return r;
    const check = parseGold(r.body); // 오류 응답 확인
    if ('error' in check && !(page > 1 && check.error === '금 시세 항목이 없어요')) return check;
    const raw = r.body?.response?.body?.items?.item;
    const rows = Array.isArray(raw) ? raw : raw ? [raw] : [];
    all.push(...rows);
    const total = Number(r.body?.response?.body?.totalCount);
    if (rows.length < PAGE_ROWS || !(all.length < total)) break;
  }
  const g = parseGold({ response: { header: { resultCode: '00' }, body: { items: { item: all } } } });
  if ('error' in g) return g;
  const data = { source: GOLD_SOURCE, unit: '원/g', fetchedAt: new Date(now).toISOString(), ...g };
  await kv.put(GOLD_KV, JSON.stringify(data));
  return { updated: true, date: g.date };
}
