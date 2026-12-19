<script setup lang="ts">
// 다른 색 찾기 (색감 테스트) UI. 로직은 src/lib/games.js. 최고 단계는 이 기기(localStorage)에만 둔다.
import { ref, onMounted } from 'vue';
import { colorRound, colorDelta, isBetter } from '../../lib/games.js';
import { shareOrCopy } from '../../lib/share.js';
import { footer } from '../../lib/shareText.js';

const LIVES = 3;
const KEY = 'ttukttak:color-find:best';
const level = ref(1);
const lives = ref(LIVES);
const round = ref(colorRound(1, () => 0.5)); // 서버 렌더링과 처음 화면이 같도록 고정값, 화면에 붙은 뒤 섞는다
const over = ref(false);
const wrong = ref<number | null>(null);
const best = ref<number | null>(null);
const newBest = ref(false);
const copied = ref(false);
let wrongTimer = 0;

function pick(i: number) {
  if (over.value) return;
  if (i === round.value.odd) {
    level.value++;
    round.value = colorRound(level.value);
    wrong.value = null;
  } else {
    lives.value--;
    wrong.value = i;
    clearTimeout(wrongTimer);
    wrongTimer = window.setTimeout(() => { if (!over.value) wrong.value = null; }, 600);
    if (lives.value <= 0) finish();
  }
}
function finish() {
  over.value = true;
  const score = level.value - 1;
  newBest.value = isBetter(score, best.value) && score > 0;
  if (newBest.value) { best.value = score; try { localStorage.setItem(KEY, String(score)); } catch { /* 괜찮음 */ } }
}
function restart() {
  level.value = 1; lives.value = LIVES; over.value = false; wrong.value = null; newBest.value = false; copied.value = false;
  round.value = colorRound(1);
}
async function share() {
  const text = `🎨 다른 색 찾기 ${level.value - 1}단계까지 통과!\n마지막 색 차이 ${colorDelta(level.value)}%p — 너는 몇 단계까지 보여?` + footer('다른 색 찾기', 'color-test');
  if ((await shareOrCopy({ title: '다른 색 찾기', text })) === 'copied') { copied.value = true; setTimeout(() => (copied.value = false), 1500); }
}
onMounted(() => {
  try { const v = localStorage.getItem(KEY); best.value = v === null ? null : Number(v); } catch { /* 괜찮음 */ }
  round.value = colorRound(1); // 서버에서 그린 판과 상관없이 새로 섞기
});
</script>

<template>
  <div class="hud" aria-live="polite">
    <span>{{ level }}단계</span>
    <span>{{ '❤️'.repeat(lives) }}{{ '🤍'.repeat(LIVES - lives) }}</span>
    <span class="muted">최고 {{ best ?? 0 }}단계</span>
  </div>
  <div class="board" :style="{ gridTemplateColumns: `repeat(${round.n}, 1fr)` }" :class="{ over }">
    <button
      v-for="i in round.n * round.n" :key="`${level}-${i}`" type="button" class="cell"
      :class="{ x: wrong === i - 1, ans: over && round.odd === i - 1 }"
      :style="{ background: i - 1 === round.odd ? round.oddColor : round.base }"
      :aria-label="`${i}번 칸`" @click="pick(i - 1)"
    ></button>
  </div>
  <p class="muted" style="margin: 8px 0 0">색이 살짝 다른 칸 하나를 찾아 누르세요. 틀려도 {{ LIVES }}번까지 괜찮아요.</p>

  <div v-if="over" class="result" aria-live="polite">
    <div class="sub">게임 끝</div>
    <div class="big" style="font-size: 1.4rem">{{ level - 1 }}단계 통과 <small v-if="newBest" style="color: var(--accent); font-size: .95rem">🎉 새 기록!</small></div>
    <p class="muted" style="margin: 6px 0 0">테두리가 있는 칸이 정답이었어요. 마지막 색 차이는 밝기 {{ colorDelta(level) }}%p였어요.</p>
    <div class="chips" style="margin-top: 10px">
      <button type="button" class="btn-sub" @click="restart">다시 하기</button>
      <button type="button" class="btn-sub" @click="share">{{ copied ? '복사됐어요' : '결과 공유하기 (카톡 등)' }}</button>
    </div>
  </div>
</template>

<style scoped>
.hud { display: flex; justify-content: space-between; align-items: center; font-weight: 700; margin-bottom: 10px; }
.board { display: grid; gap: 6px; width: min(100%, 440px); aspect-ratio: 1; margin: 0 auto; }
.cell { border: 0; border-radius: 10px; cursor: pointer; padding: 0; min-width: 0; transition: transform .08s; }
.cell:active { transform: scale(.96); }
.cell.x { outline: 3px solid #e03131; outline-offset: -3px; } /* 색은 그대로 둔다 (흐리게 하면 다른 색처럼 보여 헷갈림) */
.cell.ans { outline: 4px solid #212529; outline-offset: -4px; }
.board.over .cell { cursor: default; }
</style>
