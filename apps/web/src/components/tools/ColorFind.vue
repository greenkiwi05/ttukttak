<script setup lang="ts">
// 다른 색 찾기 (색감 테스트) UI. 로직은 src/lib/games.js. 최고 단계는 이 기기(localStorage)에만 둔다.
// 한 판에 10초 제한. 시간이 지나거나 게임이 끝나면 정답 칸에 '정답' 표시를 크게 보여 준다.
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { colorRound, colorDelta, isBetter } from '../../lib/games.js';
import { shareOrCopy } from '../../lib/share.js';
import { footer } from '../../lib/shareText.js';

const LIVES = 3;
const LIMIT = 10; // 한 판 제한 시간(초)
const KEY = 'ttukttak:color-find:best';
const level = ref(1);
const lives = ref(LIVES);
const round = ref(colorRound(1, () => 0.5)); // 서버 렌더링과 처음 화면이 같도록 고정값, 화면에 붙은 뒤 섞는다
const state = ref<'ready' | 'play' | 'reveal' | 'over'>('ready');
const why = ref<'time' | 'wrong' | ''>(''); // 정답을 보여 주는 까닭
const wrong = ref<number | null>(null);
const best = ref<number | null>(null);
const newBest = ref(false);
const copied = ref(false);
const left = ref(LIMIT);
let tick = 0, wrongTimer = 0, revealTimer = 0, endAt = 0;

const showAns = computed(() => state.value === 'reveal' || state.value === 'over');
const pct = computed(() => Math.max(0, Math.min(100, (left.value / LIMIT) * 100)));

function stopClock() { clearInterval(tick); tick = 0; }
function startClock() {
  stopClock();
  endAt = performance.now() + LIMIT * 1000;
  left.value = LIMIT;
  tick = window.setInterval(() => {
    left.value = Math.max(0, (endAt - performance.now()) / 1000);
    if (left.value <= 0) timeUp();
  }, 100);
}
function newRound() {
  round.value = colorRound(level.value);
  wrong.value = null; why.value = '';
  state.value = 'play';
  startClock();
}
function start() { level.value = 1; lives.value = LIVES; newBest.value = false; copied.value = false; newRound(); }

/** 시간 초과: 하트 하나 잃고, 정답을 1.5초 보여 준 뒤 같은 단계 새 판 */
function timeUp() {
  stopClock();
  lives.value--;
  why.value = 'time';
  if (lives.value <= 0) return finish();
  state.value = 'reveal';
  clearTimeout(revealTimer);
  revealTimer = window.setTimeout(() => { if (state.value === 'reveal') newRound(); }, 1500);
}
function pick(i: number) {
  if (state.value !== 'play') return;
  if (i === round.value.odd) { level.value++; newRound(); return; }
  lives.value--;
  wrong.value = i;
  clearTimeout(wrongTimer);
  wrongTimer = window.setTimeout(() => { if (state.value === 'play') wrong.value = null; }, 700);
  if (lives.value <= 0) { why.value = 'wrong'; finish(); }
}
function finish() {
  stopClock();
  state.value = 'over';
  const score = level.value - 1;
  newBest.value = isBetter(score, best.value) && score > 0;
  if (newBest.value) { best.value = score; try { localStorage.setItem(KEY, String(score)); } catch { /* 괜찮음 */ } }
}
async function share() {
  const text = `🎨 다른 색 찾기 ${level.value - 1}단계까지 통과!\n마지막 색 차이 ${colorDelta(level.value)}%p — 너는 몇 단계까지 보여?` + footer('다른 색 찾기', 'color-test');
  if ((await shareOrCopy({ title: '다른 색 찾기', text })) === 'copied') { copied.value = true; setTimeout(() => (copied.value = false), 1500); }
}
onMounted(() => {
  try { const v = localStorage.getItem(KEY); best.value = v === null ? null : Number(v); } catch { /* 괜찮음 */ }
  round.value = colorRound(1); // 서버에서 그린 판과 상관없이 새로 섞기
});
onBeforeUnmount(() => { stopClock(); clearTimeout(wrongTimer); clearTimeout(revealTimer); });
</script>

<template>
  <div class="hud" aria-live="polite">
    <span>{{ level }}단계</span>
    <span>{{ '❤️'.repeat(Math.max(0, lives)) }}{{ '🤍'.repeat(LIVES - Math.max(0, lives)) }}</span>
    <span class="muted">최고 {{ best ?? 0 }}단계</span>
  </div>
  <div class="timer" :class="{ low: state === 'play' && left <= 3 }" aria-hidden="true"><div :style="{ width: (state === 'ready' ? 100 : pct) + '%' }"></div></div>
  <p class="tl" :class="{ low: state === 'play' && left <= 3 }">{{ state === 'play' ? `⏱ ${Math.ceil(left)}초` : state === 'ready' ? `한 판에 ${LIMIT}초` : '' }}</p>

  <div class="wrap">
    <div class="board" :style="{ gridTemplateColumns: `repeat(${round.n}, 1fr)` }" :class="{ stop: state !== 'play', blur: state === 'ready' }">
      <button
        v-for="i in round.n * round.n" :key="`${level}-${i}`" type="button" class="cell"
        :class="{ x: wrong === i - 1, ans: showAns && round.odd === i - 1 }"
        :style="{ background: i - 1 === round.odd && state !== 'ready' ? round.oddColor : round.base }"
        :aria-label="showAns && round.odd === i - 1 ? `${i}번 칸 (정답)` : `${i}번 칸`" @click="pick(i - 1)"
      ><span v-if="showAns && round.odd === i - 1" class="tag">정답</span><span v-else-if="wrong === i - 1" class="xm">✕</span></button>
    </div>
    <div v-if="state === 'ready'" class="cover">
      <button type="button" class="btn" style="width: auto; padding: 14px 30px" @click="start">▶ 시작하기</button>
      <small>판마다 {{ LIMIT }}초 안에 찾아야 해요</small>
    </div>
    <div v-if="state === 'reveal'" class="flash" role="status">⏰ 시간 초과! 정답은 여기예요</div>
  </div>
  <p class="muted" style="margin: 8px 0 0">색이 살짝 다른 칸 하나를 {{ LIMIT }}초 안에 찾아 누르세요. 틀리거나 시간이 지나면 하트가 하나 줄어요.</p>

  <div v-if="state === 'over'" class="result" aria-live="polite">
    <div class="sub">게임 끝{{ why === 'time' ? ' · 시간 초과' : '' }}</div>
    <div class="big" style="font-size: 1.4rem">{{ level - 1 }}단계 통과 <small v-if="newBest" style="color: var(--accent); font-size: .95rem">🎉 새 기록!</small></div>
    <p class="muted" style="margin: 6px 0 0">'정답' 표시가 있는 칸이 다른 색이었어요. 마지막 색 차이는 밝기 {{ colorDelta(level) }}%p였어요.</p>
    <div class="chips" style="margin-top: 10px">
      <button type="button" class="btn-sub" @click="start">다시 하기</button>
      <button type="button" class="btn-sub" @click="share">{{ copied ? '복사됐어요' : '결과 공유하기 (카톡 등)' }}</button>
    </div>
  </div>
</template>

<style scoped>
.hud { display: flex; justify-content: space-between; align-items: center; font-weight: 700; margin-bottom: 8px; }
.timer { height: 8px; border-radius: 4px; background: #e9ecef; overflow: hidden; width: min(100%, 440px); margin: 0 auto; }
.timer div { height: 100%; background: var(--accent); transition: width .1s linear; }
.timer.low div { background: #e03131; }
.tl { text-align: center; margin: 4px 0 8px; font-weight: 700; font-variant-numeric: tabular-nums; color: var(--text-soft); min-height: 1.4em; }
.tl.low { color: #e03131; }
.wrap { position: relative; width: min(100%, 440px); margin: 0 auto; }
.board { display: grid; gap: 6px; width: 100%; aspect-ratio: 1; }
.board.blur { filter: blur(6px) saturate(.6); }
.cell { position: relative; border: 0; border-radius: 10px; cursor: pointer; padding: 0; min-width: 0; transition: transform .08s; display: flex; align-items: center; justify-content: center; }
.cell:active { transform: scale(.96); }
.board.stop .cell { cursor: default; }
.cell.x { outline: 3px solid #e03131; outline-offset: -3px; } /* 색은 그대로 둔다 (흐리게 하면 다른 색처럼 보여 헷갈림) */
.xm { color: #fff; font-weight: 900; font-size: clamp(1rem, 4vw, 1.6rem); text-shadow: 0 0 3px rgba(0, 0, 0, .6); }
.cell.ans { outline: 5px solid #fff; outline-offset: -5px; box-shadow: 0 0 0 4px #212529, 0 0 18px 4px rgba(0, 0, 0, .35); z-index: 1; animation: pulse 0.9s ease-in-out infinite alternate; }
.tag { padding: 3px 8px; border-radius: 999px; background: #212529; color: #fff; font-weight: 800; font-size: clamp(.7rem, 2.6vw, .95rem); white-space: nowrap; }
@keyframes pulse { from { transform: scale(1); } to { transform: scale(1.08); } }
@media (prefers-reduced-motion: reduce) { .cell.ans { animation: none; } }
.cover { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; }
.cover small { color: var(--text-soft); font-weight: 600; background: rgba(255, 255, 255, .85); padding: 2px 10px; border-radius: 999px; }
.flash { position: absolute; left: 50%; top: -6px; transform: translate(-50%, -100%); background: #212529; color: #fff; font-weight: 800; padding: 6px 14px; border-radius: 999px; white-space: nowrap; z-index: 2; }
</style>
