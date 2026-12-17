<script setup lang="ts">
// 금값 계산기 UI. 로직은 src/lib/gold.js.
// 시세: 열 때마다 /api/gold(금융위원회 일반상품시세정보, KRX 금시장 최근 종가)를 받아 채운다.
// 직접 넣은 값은 이 기기에 기억해 두지만, 시세를 못 받아 올 때만 다시 쓴다 (예전 값이 새 시세를 가리지 않게).
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { UNITS, PURITY, WEIGHT_PRESETS, pricePerGram, valueOf, weightFor, convert, priceTable, fmtWeight, num, loadMarket, marketInput, chartPoints, CHART_PERIODS } from '../../lib/gold.js';
import { geometry, nearest, stats, dateKo as dateLong } from '../../lib/fxHistory.js';

type Unit = keyof typeof UNITS;
type Pur = keyof typeof PURITY;
const KEY = 'ttukttak:gold';
// 다른 곳(금은방·은행) 시세도 보고 넣을 수 있게 네이버 금시세 검색을 새 창으로 연다 (입력값은 보내지 않음)
const NAVER_GOLD = 'https://search.naver.com/search.naver?query=' + encodeURIComponent('금시세');
const price = ref('');
const basis = ref<'don' | 'g'>('don');
const tab = ref<'weight' | 'budget' | 'unit'>('weight');
const weight = ref('1');
const unit = ref<Unit>('don');
const purity = ref<Pur>('24k');
const budget = ref('');
const uWeight = ref('1');
const uFrom = ref<Unit>('don');
const loaded = ref(false);
type Market = { date: string; perGram: number; perDon: number; diff: number | null; source: string; history: [string, number][] };
const market = ref<Market | null>(null);
const marketText = computed(() => (market.value ? marketInput(market.value, basis.value) : null));
const isMarket = computed(() => marketText.value !== null && num(price.value) === num(marketText.value));
function useMarket() { if (marketText.value) price.value = marketText.value; }

onMounted(async () => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s?.price) price.value = String(s.price);
    if (s?.basis === 'g' || s?.basis === 'don') basis.value = s.basis;
  } catch { /* 저장 불가 */ }
  loaded.value = true;
  market.value = await loadMarket();
  useMarket(); // 받아 온 최신 시세가 우선. 못 받으면 위에서 넣은 저장값 그대로
});
// 1돈/1g을 바꿀 때 자동으로 채운 시세면 그 기준 값으로 바꿔 준다
watch(basis, (b, old) => {
  if (market.value && num(price.value) === num(marketInput(market.value, old))) price.value = marketInput(market.value, b);
});
watch([price, basis], () => {
  if (!loaded.value) return;
  const mine = isMarket.value ? '' : price.value; // 자동으로 채운 시세는 기억하지 않는다
  try { localStorage.setItem(KEY, JSON.stringify({ price: mine, basis: basis.value })); } catch { /* 저장 불가 */ }
});
const dateKo = (d: string) => { const [, m, day] = d.split('-').map(Number); return `${m}월 ${day}일`; };

const perGram = computed(() => pricePerGram(price.value, basis.value));
const priceBad = computed(() => price.value.trim() !== '' && !perGram.value);
const v = computed(() => (perGram.value ? valueOf(weight.value, unit.value, purity.value, perGram.value) : null));
const w = computed(() => (perGram.value ? weightFor(budget.value, purity.value, perGram.value) : null));
const table = computed(() => (perGram.value ? priceTable(perGram.value) : []));
const won = (n: number) => Math.round(n).toLocaleString('ko-KR') + '원';
// 한눈에 보기 표는 휴대폰 폭에 맞게 만 원 단위 (소수 첫째 자리까지). 정확한 금액은 위 계산 결과에 나온다
const man = (n: number) => (Math.round(n / 1000) / 10).toLocaleString('ko-KR', { maximumFractionDigits: 1 });
const units = Object.entries(UNITS) as [Unit, { label: string; grams: number }][];
const purities = Object.entries(PURITY) as [Pur, { label: string; ratio: number }][];
const presetLabel = (d: number) => (d === 0.5 ? '반 돈' : d === 10 ? '10돈 (1냥)' : `${d}돈`);
function setPreset(d: number) { weight.value = String(d); unit.value = 'don'; }
const isPreset = (d: number) => unit.value === 'don' && num(weight.value) === d;

// ── 시세 그래프 (환율 그래프와 같은 그리기 함수)
const period = ref(90);
const points = computed<[string, number][]>(() => (market.value ? chartPoints(market.value.history, period.value, basis.value) : []));
const st = computed(() => (points.value.length > 1 ? stats(points.value) : null));
const unitName = computed(() => (basis.value === 'g' ? '1g' : '1돈'));
const box = ref<HTMLElement | null>(null);
const width = ref(640);
const H = 240;
const BOX = computed(() => ({ w: width.value, h: H, left: 64, right: 12, top: 12, bottom: 28 }));
const geo = computed(() => (points.value.length > 1 ? geometry(points.value, BOX.value) : null));
const hover = ref<number | null>(null);
watch([period, basis], () => { hover.value = null; });
function onMove(e: PointerEvent) {
  if (!geo.value) return;
  const r = (e.currentTarget as SVGElement).getBoundingClientRect();
  hover.value = nearest(geo.value.xs, e.clientX - r.left);
}
const tip = computed(() => {
  if (hover.value === null || !geo.value || !points.value[hover.value]) return null;
  const i = hover.value, x = geo.value.xs[i];
  return { x, y: geo.value.ys[i], date: points.value[i][0], v: points.value[i][1], left: Math.min(Math.max(x - 75, 0), width.value - 150) };
});
// 세로 눈금은 만 원 단위로 짧게 (예: 60만)
const yLabel = (v: number) => (v >= 10000 ? (v / 10000).toLocaleString('ko-KR', { maximumFractionDigits: 1 }) + '만' : v.toLocaleString('ko-KR'));
const xLabel = (d: string) => `${Number(d.slice(5, 7))}.${Number(d.slice(8))}`;
let ro: ResizeObserver | null = null;
watch(box, (el) => {
  ro?.disconnect();
  if (!el) return;
  width.value = el.clientWidth || 640;
  ro = new ResizeObserver(() => { width.value = el.clientWidth || width.value; });
  ro.observe(el);
});
onBeforeUnmount(() => ro?.disconnect());
</script>

<template>
  <div class="field">
    <label for="gp">오늘 순금(24K) 시세 <small class="muted">어느 가격인지 아래에서 골라요</small></label>
    <div class="price-row">
      <input id="gp" v-model="price" type="text" inputmode="numeric" :placeholder="basis === 'don' ? '1돈 가격 (예: 750000)' : '1g 가격 (예: 200000)'" autocomplete="off" />
      <span class="won">원</span>
    </div>
    <div class="chips">
      <button type="button" class="chip" :class="{ on: basis === 'don' }" @click="basis = 'don'">1돈 가격</button>
      <button type="button" class="chip" :class="{ on: basis === 'g' }" @click="basis = 'g'">1g 가격</button>
    </div>
    <p v-if="priceBad" class="error">시세는 숫자로 넣어 주세요.</p>
    <p v-else-if="perGram && !isMarket" class="muted hint">1g {{ won(perGram) }} · 1돈 {{ won(perGram * 3.75) }} 기준으로 계산해요</p>
    <p v-else class="muted hint">금거래소·은행·뉴스에서 본 순금 시세를 넣으세요. 이 기기에 기억해 둬요.</p>
    <div v-if="market" class="market">
      <div><b>{{ dateKo(market.date) }} KRX 금시장 종가</b> 1g {{ won(market.perGram) }} · 1돈 {{ won(market.perDon) }}<span v-if="market.diff" :class="market.diff > 0 ? 'up' : 'down'"> ({{ market.diff > 0 ? '▲' : '▼' }}{{ won(Math.abs(market.diff)) }}/g)</span></div>
      <p class="muted">{{ isMarket ? '이 시세로 계산하고 있어요.' : '직접 넣은 시세로 계산하고 있어요.' }} 거래소 가격이라 부가가치세와 가게 수수료가 빠져 있어서, 금은방에서 살 때 가격보다 낮아요.</p>
      <button v-if="!isMarket" type="button" class="btn-sub" @click="useMarket">이 시세 넣기</button>
      <p class="muted src">출처: {{ market.source }}, 공공데이터포털</p>
    </div>
    <a class="btn-sub see" :href="NAVER_GOLD" target="_blank" rel="noopener">다른 금 시세 보러 가기 ↗</a>
  </div>

  <div class="tabs" role="tablist" style="margin-top: 16px">
    <button type="button" role="tab" :aria-selected="tab === 'weight'" @click="tab = 'weight'">무게로</button>
    <button type="button" role="tab" :aria-selected="tab === 'budget'" @click="tab = 'budget'">금액으로</button>
    <button type="button" role="tab" :aria-selected="tab === 'unit'" @click="tab = 'unit'">단위 환산</button>
  </div>

  <template v-if="tab !== 'unit'">
    <div class="field">
      <label>순도</label>
      <div class="chips"><button v-for="[k, p] in purities" :key="k" type="button" class="chip" :class="{ on: purity === k }" @click="purity = k">{{ p.label }}</button></div>
    </div>
  </template>

  <template v-if="tab === 'weight'">
    <div class="row" style="margin-top: 14px">
      <div class="field"><label for="gw">무게</label><input id="gw" v-model="weight" type="text" inputmode="decimal" placeholder="예: 1" /></div>
      <div class="field"><label for="gu">단위</label><select id="gu" v-model="unit"><option v-for="[k, u] in units" :key="k" :value="k">{{ u.label }}</option></select></div>
    </div>
    <div class="chips"><button v-for="d in WEIGHT_PRESETS" :key="d" type="button" class="chip" :class="{ on: isPreset(d) }" @click="setPreset(d)">{{ presetLabel(d) }}</button></div>
    <div v-if="v" class="result" aria-live="polite">
      <div class="sub">{{ PURITY[purity].label }} {{ fmtWeight(num(weight)) }}{{ UNITS[unit].label }}</div>
      <div class="big">{{ won(v.won) }}</div>
      <div class="sub">{{ fmtWeight(v.grams) }}g · {{ fmtWeight(v.don) }}돈</div>
      <p v-if="purity !== '24k'" class="sub" style="margin: 8px 0 0">금 함량({{ PURITY[purity].ratio * 100 }}%) 기준 값이에요. 금은방에서 실제로 쳐주는 {{ PURITY[purity].label }} 가격은 이보다 낮을 수 있어요.</p>
    </div>
  </template>

  <template v-else-if="tab === 'budget'">
    <div class="field" style="margin-top: 14px">
      <label for="gb">예산</label>
      <div class="price-row"><input id="gb" v-model="budget" type="text" inputmode="numeric" placeholder="예: 1000000" /><span class="won">원</span></div>
    </div>
    <div v-if="w" class="result" aria-live="polite">
      <div class="sub">{{ won(num(budget)) }}으로 살 수 있는 {{ PURITY[purity].label }}</div>
      <div class="big">약 {{ fmtWeight(w.don) }}돈</div>
      <div class="sub">{{ fmtWeight(w.grams) }}g · 부가세·수수료를 빼기 전 금 값만 계산했어요</div>
    </div>
  </template>

  <template v-else>
    <div class="row" style="margin-top: 14px">
      <div class="field"><label for="uw">무게</label><input id="uw" v-model="uWeight" type="text" inputmode="decimal" /></div>
      <div class="field"><label for="uf">단위</label><select id="uf" v-model="uFrom"><option v-for="[k, u] in units" :key="k" :value="k">{{ u.label }}</option></select></div>
    </div>
    <div class="table-wrap">
      <table class="table">
        <tbody><tr v-for="[k, u] in units" :key="k" :class="{ next: k === uFrom }"><td>{{ u.label }}</td><td>{{ fmtWeight(convert(uWeight, uFrom, k) ?? NaN, 4) }}</td></tr></tbody>
      </table>
    </div>
  </template>

  <p v-if="tab !== 'unit' && !perGram && !priceBad" class="notice">위에 오늘 순금 시세를 넣으면 금액이 바로 나와요.</p>

  <template v-if="table.length && tab !== 'unit'">
    <h3 class="tt">한눈에 보기 <small class="muted">(단위: 만 원 · 금 함량 기준)</small></h3>
    <div class="table-wrap">
      <table class="table glance">
        <thead><tr><th>무게</th><th v-for="[k, p] in purities" :key="k">{{ p.label.replace(' (24K)', '') }}</th></tr></thead>
        <tbody><tr v-for="r in table" :key="r.don"><td>{{ r.don }}돈</td><td v-for="[k] in purities" :key="k">{{ man(r.values[k]) }}</td></tr></tbody>
      </table>
    </div>
  </template>

  <template v-if="market && market.history.length > 1">
    <h3 class="tt">금 시세 추이 <small class="muted">(KRX 금시장 종가, 원 / {{ unitName }})</small></h3>
    <div class="chips" role="group" aria-label="그래프 기간">
      <button v-for="p in CHART_PERIODS" :key="p.days" type="button" class="chip" :class="{ on: period === p.days }" @click="period = p.days">{{ p.label }}</button>
    </div>
    <div ref="box" class="chart">
      <svg v-if="geo" :width="width" :height="H" role="img" :aria-label="`최근 금 시세 그래프, ${unitName} 기준`" @pointermove="onMove" @pointerdown="onMove" @pointerleave="hover = null">
        <g class="grid"><line v-for="t in geo.yTicks" :key="'y' + t.v" :x1="BOX.left" :x2="width - BOX.right" :y1="t.y" :y2="t.y" /></g>
        <g class="axis">
          <text v-for="t in geo.yTicks" :key="'yl' + t.v" :x="BOX.left - 8" :y="t.y + 4" text-anchor="end">{{ yLabel(t.v) }}</text>
          <text v-for="t in geo.xTicks" :key="'xl' + t.d" :x="t.x" :y="H - 8" text-anchor="middle">{{ xLabel(t.d) }}</text>
        </g>
        <path :d="geo.path" class="line" />
        <template v-if="tip">
          <line class="cross" :x1="tip.x" :x2="tip.x" :y1="BOX.top" :y2="H - BOX.bottom" />
          <circle :cx="tip.x" :cy="tip.y" r="5" class="dot" />
        </template>
        <rect :x="BOX.left" :y="0" :width="Math.max(0, width - BOX.left - BOX.right)" :height="H" fill="transparent" />
      </svg>
      <div v-if="tip" class="tip" :style="{ left: tip.left + 'px' }"><small>{{ dateLong(tip.date) }}</small><b>{{ won(tip.v) }}</b></div>
    </div>
    <div v-if="st" class="stat-grid">
      <div class="stat"><small>기간 최고</small><b>{{ won(st.max.v) }}</b><small>{{ dateKo(st.max.date) }}</small></div>
      <div class="stat"><small>기간 최저</small><b>{{ won(st.min.v) }}</b><small>{{ dateKo(st.min.date) }}</small></div>
      <div class="stat"><small>기간 변동</small><b :class="st.diff > 0 ? 'up' : st.diff < 0 ? 'down' : ''">{{ st.diff > 0 ? '+' : '' }}{{ st.pct }}%</b><small>{{ dateKo(st.first.date) }}부터</small></div>
    </div>
    <p class="muted src" style="margin: 8px 0 0">그래프를 누르거나 손가락으로 훑으면 그날 가격이 보여요. 1돈/1g은 위 시세 기준을 따라가요.</p>
  </template>
</template>

<style scoped>
.price-row { display: flex; align-items: center; gap: 8px; }
.price-row input { flex: 1; min-width: 0; }
.won { font-weight: 600; }
.hint { margin: 8px 0 0; }
.market { margin-top: 10px; padding: 10px 12px; border: 1px solid var(--line); border-radius: var(--radius); }
.market p { margin: 6px 0 0; }
.market .btn-sub { margin-top: 8px; }
.market .src { font-size: .85rem; }
.chart { position: relative; min-height: 240px; }
.chart svg { display: block; touch-action: pan-y; user-select: none; }
.grid line { stroke: var(--line); stroke-width: 1; }
.axis text { font-size: 12px; fill: var(--muted); }
.line { fill: none; stroke: var(--accent); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
.cross { stroke: var(--muted); stroke-width: 1; stroke-dasharray: 3 3; }
.dot { fill: var(--accent); stroke: #fff; stroke-width: 2; }
.tip { position: absolute; top: 0; width: 150px; pointer-events: none; background: var(--text); color: #fff; border-radius: 8px; padding: 6px 10px; display: flex; flex-direction: column; font-size: .85rem; line-height: 1.35; }
.tip small { opacity: .8; }
.stat-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
.stat { background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; display: flex; flex-direction: column; min-width: 0; }
.stat small { color: var(--muted); font-size: .78rem; }
.stat b { font-size: 1rem; white-space: nowrap; }
/* 휴대폰: 한 줄에 하나씩 (이름 · 값 · 날짜) */
@media (max-width: 560px) {
  .stat-grid { grid-template-columns: 1fr; gap: 6px; }
  .stat { flex-direction: row; align-items: baseline; gap: 8px; }
  .stat small:first-child { width: 4.5em; flex: none; }
  .stat small:last-child { margin-left: auto; }
}
.up { color: #d33; }
.down { color: #2463d6; }
.see { display: inline-block; margin-top: 10px; text-decoration: none; font-weight: 600; }
.tt { margin: 22px 0 6px; font-size: 1rem; }
/* 휴대폰에서도 네 칸이 한 화면에 들어가게 */
.glance th, .glance td { padding: 8px 6px; }
@media (max-width: 420px) { .glance { font-size: .92rem; } }
</style>
