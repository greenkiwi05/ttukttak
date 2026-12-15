<script setup lang="ts">
// 경사도 계산기 UI. 로직은 src/lib/slope.js
import { ref, computed } from 'vue';
import { parseNum, fromPercent, fromDegrees, fromRatio, fromRiseRun, runForRise, drawRatio, COMMON_RATIOS } from '../../lib/slope.js';

type Mode = 'rise' | 'convert' | 'length';
const mode = ref<Mode>('rise');
const MODES: { id: Mode; label: string }[] = [
  { id: 'rise', label: '높이·거리로' },
  { id: 'convert', label: '%·각도·비율 변환' },
  { id: 'length', label: '필요한 길이' },
];

const fmt = (n: number) => n.toLocaleString('ko-KR', { maximumFractionDigits: 2 });
const ratioText = (n: number | null) => (n === null ? '수평' : `1 : ${fmt(n)}`);

// 1) 높이·거리
const rise = ref('');
const run = ref('');
const riseOut = computed(() => {
  const h = parseNum(rise.value), d = parseNum(run.value);
  if (h === null || d === null) return { res: null, err: '' };
  try { return { res: fromRiseRun(h, d), err: '' }; } catch (e) { return { res: null, err: (e as Error).message }; }
});
const riseRes = computed(() => riseOut.value.res);

// 2) 단위 변환: 하나를 고치면 나머지가 바뀐다
const pct = ref('');
const deg = ref('');
const ratio = ref('');
const convError = ref('');
function fill(r: { percent: number; degrees: number; ratio: number | null }, skip: 'pct' | 'deg' | 'ratio') {
  if (skip !== 'pct') pct.value = String(r.percent);
  if (skip !== 'deg') deg.value = String(r.degrees);
  if (skip !== 'ratio') ratio.value = r.ratio === null ? '' : String(r.ratio);
}
function onConv(which: 'pct' | 'deg' | 'ratio') {
  convError.value = '';
  const src = { pct, deg, ratio }[which].value;
  const v = parseNum(src);
  if (v === null) {
    if (src.trim()) convError.value = '숫자만 넣어 주세요.';
    return;
  }
  try {
    fill(which === 'pct' ? fromPercent(v) : which === 'deg' ? fromDegrees(v) : fromRatio(v), which);
  } catch (e) {
    convError.value = (e as Error).message;
  }
}
function pickRatio(n: number) {
  mode.value = 'convert';
  ratio.value = String(n);
  onConv('ratio');
}
const convPercent = computed(() => (convError.value ? null : parseNum(pct.value)));

// 3) 필요한 길이: 경사 + 높이 → 수평 거리
type Unit = 'pct' | 'deg' | 'ratio';
const UNITS: { id: Unit; label: string; ph: string }[] = [
  { id: 'ratio', label: '비율 1:N', ph: '예: 12' },
  { id: 'pct', label: '경사 %', ph: '예: 8.33' },
  { id: 'deg', label: '각도 °', ph: '예: 4.76' },
];
const unit = ref<Unit>('ratio');
const slopeIn = ref('');
const height = ref('');
const unitInfo = computed(() => UNITS.find((u) => u.id === unit.value)!);
const lenOut = computed(() => {
  const s = parseNum(slopeIn.value), h = parseNum(height.value);
  if (s === null || h === null) return { res: null, err: '' };
  try {
    const sl = unit.value === 'pct' ? fromPercent(s) : unit.value === 'deg' ? fromDegrees(s) : fromRatio(s);
    return { res: { slope: sl, ...runForRise(sl.rawPercent, h) }, err: '' };
  } catch (e) {
    return { res: null, err: (e as Error).message };
  }
});
const lenRes = computed(() => lenOut.value.res);

// 그림에 쓸 경사 %
const shownPercent = computed<number | null>(() => {
  if (mode.value === 'rise') return riseRes.value ? riseRes.value.percent : null;
  if (mode.value === 'convert') return convPercent.value;
  return lenRes.value ? lenRes.value.slope.percent : null;
});
const tri = computed(() => {
  if (shownPercent.value === null) return null;
  const r = drawRatio(shownPercent.value);
  const W = 260, maxH = 150;
  const w = r > maxH / W ? maxH / r : W;
  const h = w * r;
  return { w, h, x0: 20 + (W - w) / 2, y0: 12 + h, vh: h + 34 };
});
</script>

<template>
  <div class="tabs" role="tablist">
    <button v-for="m in MODES" :key="m.id" type="button" role="tab" :aria-selected="mode === m.id" @click="mode = m.id">{{ m.label }}</button>
  </div>

  <template v-if="mode === 'rise'">
    <div class="row">
      <div class="field">
        <label for="sl-rise">높이 (올라가는 높이)</label>
        <input id="sl-rise" v-model="rise" type="text" inputmode="decimal" placeholder="예: 0.6" />
      </div>
      <div class="field">
        <label for="sl-run">수평 거리</label>
        <input id="sl-run" v-model="run" type="text" inputmode="decimal" placeholder="예: 7.2" />
      </div>
    </div>
    <p class="muted" style="margin: 8px 0 0">높이와 거리는 같은 단위(m, cm 등)로 넣어 주세요. 경사면을 따라 잰 길이가 아니라 바닥 기준 수평 거리예요.</p>
    <p v-if="riseOut.err" class="error" role="alert">{{ riseOut.err }}</p>
    <div v-else-if="riseRes" class="result" aria-live="polite">
      <div class="sub">경사도</div>
      <div class="big">{{ fmt(riseRes.percent) }}%</div>
      <p class="sub" style="margin: 8px 0 0">각도 <b>{{ fmt(riseRes.degrees) }}°</b> · 비율 <b>{{ ratioText(riseRes.ratio) }}</b> · 경사면 길이 <b>{{ fmt(riseRes.length) }}</b></p>
    </div>
  </template>

  <template v-else-if="mode === 'convert'">
    <div class="row three">
      <div class="field">
        <label for="sl-pct">경사 (%)</label>
        <input id="sl-pct" v-model="pct" type="text" inputmode="decimal" placeholder="예: 10" @input="onConv('pct')" />
      </div>
      <div class="field">
        <label for="sl-deg">각도 (°)</label>
        <input id="sl-deg" v-model="deg" type="text" inputmode="decimal" placeholder="예: 5.71" @input="onConv('deg')" />
      </div>
      <div class="field">
        <label for="sl-ratio">비율 (1 : N)</label>
        <input id="sl-ratio" v-model="ratio" type="text" inputmode="decimal" placeholder="예: 10" @input="onConv('ratio')" />
      </div>
    </div>
    <p class="muted" style="margin: 8px 0 0">셋 중 아무 칸이나 넣으면 나머지가 바로 바뀌어요.</p>
    <p v-if="convError" class="error" role="alert">{{ convError }}</p>
  </template>

  <template v-else>
    <div class="field">
      <label>경사 단위</label>
      <div class="chips" style="margin-top: 0">
        <button v-for="u in UNITS" :key="u.id" type="button" class="chip" :class="{ on: unit === u.id }" @click="unit = u.id">{{ u.label }}</button>
      </div>
    </div>
    <div class="row">
      <div class="field">
        <label for="sl-in">{{ unitInfo.label }}</label>
        <input id="sl-in" v-model="slopeIn" type="text" inputmode="decimal" :placeholder="unitInfo.ph" />
      </div>
      <div class="field">
        <label for="sl-h">올라갈 높이</label>
        <input id="sl-h" v-model="height" type="text" inputmode="decimal" placeholder="예: 0.6" />
      </div>
    </div>
    <p v-if="lenOut.err" class="error" role="alert">{{ lenOut.err }}</p>
    <div v-else-if="lenRes" class="result" aria-live="polite">
      <div class="sub">필요한 수평 거리</div>
      <div class="big">{{ fmt(lenRes.run) }}</div>
      <p class="sub" style="margin: 8px 0 0">경사면 길이 <b>{{ fmt(lenRes.length) }}</b> · 경사 {{ fmt(lenRes.slope.percent) }}% = {{ fmt(lenRes.slope.degrees) }}° = {{ ratioText(lenRes.slope.ratio) }}</p>
      <p class="muted" style="margin: 6px 0 0">높이와 같은 단위예요. 높이를 m로 넣었으면 결과도 m예요.</p>
    </div>
  </template>

  <svg v-if="tri" class="slope-fig" :viewBox="`0 0 330 ${tri.vh}`" role="img" :aria-label="`경사 ${fmt(shownPercent!)}% 그림`">
    <polygon :points="`${tri.x0},${tri.y0} ${tri.x0 + tri.w},${tri.y0} ${tri.x0 + tri.w},${tri.y0 - tri.h}`" class="slope-shape" />
    <text :x="tri.x0 + tri.w / 2" :y="tri.y0 + 16" text-anchor="middle">수평 거리</text>
    <text :x="tri.x0 + tri.w + 6" :y="tri.y0 - tri.h / 2 + 4">높이</text>
    <text :x="tri.x0 + 34" :y="tri.y0 - 6">{{ fmt(fromPercent(shownPercent!).degrees) }}°</text>
  </svg>

  <h3 style="margin: 22px 0 6px; font-size: 1rem">자주 쓰는 경사</h3>
  <div class="table-wrap">
    <table class="table">
      <thead><tr><th>비율</th><th>경사 %</th><th>각도</th><th></th></tr></thead>
      <tbody>
        <tr v-for="n in COMMON_RATIOS" :key="n">
          <td>1 : {{ n }}</td><td>{{ fmt(fromRatio(n).percent) }}%</td><td>{{ fmt(fromRatio(n).degrees) }}°</td>
          <td><button type="button" class="btn-sub" @click="pickRatio(n)">입력</button></td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
@media (max-width: 520px) { .three { grid-template-columns: 1fr; } }
.slope-fig { display: block; width: 100%; max-width: 360px; margin: 16px auto 0; }
.slope-shape { fill: color-mix(in srgb, var(--accent) 18%, transparent); stroke: var(--accent); stroke-width: 2; }
.slope-fig text { font-size: 12px; fill: var(--muted); }
</style>
