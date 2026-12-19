<script setup lang="ts">
// 10초 맞추기 (시간 감각 테스트) UI. 로직은 src/lib/games.js. 최고 기록은 이 기기(localStorage)에만 둔다.
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { TIME_TARGETS, timeScore, sec2, isBetter } from '../../lib/games.js';
import { shareOrCopy } from '../../lib/share.js';
import { footer } from '../../lib/shareText.js';

const target = ref(10);
const peek = ref(false); // 처음 3초는 시간을 보여 줌 (쉬운 모드)
const state = ref<'idle' | 'run' | 'done'>('idle');
const shown = ref('0.00');
const result = ref<ReturnType<typeof timeScore> | null>(null);
const best = ref<number | null>(null);
const newBest = ref(false);
const copied = ref(false);
let t0 = 0, raf = 0;

const key = computed(() => `ttukttak:time-sense:${target.value}${peek.value ? ':peek' : ''}`);
function loadBest() {
  try { const v = localStorage.getItem(key.value); best.value = v === null ? null : Number(v); } catch { best.value = null; }
}

function tick() {
  const s = (performance.now() - t0) / 1000;
  shown.value = peek.value && s < 3 ? sec2(s) : '?';
  raf = requestAnimationFrame(tick);
}
function press() {
  if (state.value === 'run') {
    cancelAnimationFrame(raf);
    const r = timeScore(performance.now() - t0, target.value);
    result.value = r;
    newBest.value = isBetter(r.abs, best.value, true);
    if (newBest.value) { best.value = r.abs; try { localStorage.setItem(key.value, String(r.abs)); } catch { /* 저장 못 해도 괜찮음 */ } }
    state.value = 'done';
  } else {
    result.value = null; copied.value = false;
    t0 = performance.now();
    state.value = 'run';
    tick();
  }
}
function onKey(e: KeyboardEvent) {
  if (e.code !== 'Space' || e.repeat || (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName))) return;
  e.preventDefault();
  press();
}
function pick(t: number) { if (state.value === 'run') return; target.value = t; state.value = 'idle'; result.value = null; loadBest(); }

async function share() {
  if (!result.value) return;
  const r = result.value;
  const text = `⏱️ ${target.value}초 맞추기 도전!\n내 기록: ${sec2(r.elapsed)}초 (오차 ${sec2(r.abs)}초) — ${r.grade}\n너는 몇 초에 멈출 수 있어?` + footer('10초 맞추기', 'time-sense-test');
  if ((await shareOrCopy({ title: '10초 맞추기', text })) === 'copied') { copied.value = true; setTimeout(() => (copied.value = false), 1500); }
}

onMounted(() => { loadBest(); window.addEventListener('keydown', onKey); });
onBeforeUnmount(() => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); });
</script>

<template>
  <div class="chips">
    <button v-for="t in TIME_TARGETS" :key="t" type="button" class="chip" :class="{ on: target === t }" :disabled="state === 'run'" @click="pick(t)">{{ t }}초 맞추기</button>
    <label class="check" style="margin: 0 0 0 6px"><input v-model="peek" type="checkbox" :disabled="state === 'run'" @change="loadBest" /> 처음 3초는 보여 주기 (쉬움)</label>
  </div>

  <button type="button" class="stage" :class="state" @click="press">
    <template v-if="state === 'idle'">
      <b>{{ target }}초</b>
      <span>눌러서 시작하고, 속으로 {{ target }}초를 센 뒤 다시 누르세요</span>
      <small>(스페이스바로도 돼요)</small>
    </template>
    <template v-else-if="state === 'run'">
      <b>{{ shown }}</b>
      <span>속으로 세고 있나요? {{ target }}초라고 생각되면 누르세요</span>
    </template>
    <template v-else-if="result">
      <b>{{ sec2(result.elapsed) }}초</b>
      <span>{{ result.grade }} · 오차 {{ sec2(result.abs) }}초 {{ result.diff > 0 ? '늦게' : result.diff < 0 ? '빨리' : '' }}</span>
      <small>다시 하려면 누르세요</small>
    </template>
  </button>

  <div class="result" aria-live="polite">
    <div class="sub">이 기기 최고 기록 ({{ target }}초{{ peek ? ', 쉬움' : '' }})</div>
    <div class="big" style="font-size: 1.3rem">{{ best === null ? '아직 없어요' : `오차 ${sec2(best)}초` }}<small v-if="newBest && state === 'done'" style="color: var(--accent); font-size: .95rem"> 🎉 새 기록!</small></div>
    <button v-if="result" type="button" class="btn-sub" style="margin-top: 10px" @click="share">{{ copied ? '복사됐어요' : '결과 공유하기 (카톡 등)' }}</button>
  </div>
</template>

<style scoped>
.stage { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 230px; margin-top: 14px; border: 0; border-radius: 18px; background: #fff4e6; color: var(--text); font: inherit; cursor: pointer; padding: 16px; text-align: center; word-break: keep-all; user-select: none; }
.stage b { font-size: 3.2rem; line-height: 1.1; font-variant-numeric: tabular-nums; }
.stage span { color: var(--text-soft); }
.stage small { color: var(--muted); }
.stage.run { background: #e7f5ff; }
.stage.done { background: #ebfbee; }
</style>
