<script setup lang="ts">
// 모기 소리(고주파) 테스트 UI. 브라우저가 그 자리에서 소리를 만든다(파일·서버 없음). 주파수 목록은 src/lib/games.js
import { ref, computed, onBeforeUnmount } from 'vue';
import { FREQ_STEPS, fmtHz } from '../../lib/games.js';
import { shareOrCopy } from '../../lib/share.js';
import { footer } from '../../lib/shareText.js';

const volume = ref(20);
const idx = ref(0);
const state = ref<'idle' | 'ask' | 'done'>('idle');
const playing = ref(false);
const heard = ref<number | null>(null); // 들린 가장 높은 주파수
const error = ref('');
const copied = ref(false);
let ctx: AudioContext | null = null;
let stopAt = 0;

const freq = computed(() => FREQ_STEPS[idx.value]);

/** 1.5초 동안 소리 (부드럽게 켜고 끔) */
async function play() {
  error.value = '';
  try {
    if (!ctx) ctx = new AudioContext();
    await ctx.resume();
    const c = ctx;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq.value;
    osc.connect(g); g.connect(c.destination);
    const v = (volume.value / 100) * 0.5;
    const t = c.currentTime;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(v, t + 0.08);
    g.gain.setValueAtTime(v, t + 1.4);
    g.gain.linearRampToValueAtTime(0, t + 1.5);
    osc.start(t); osc.stop(t + 1.55);
    playing.value = true;
    clearTimeout(stopAt);
    stopAt = window.setTimeout(() => (playing.value = false), 1550);
  } catch {
    error.value = '소리를 낼 수 없어요. 브라우저를 새로 고치거나 다른 브라우저에서 열어 주세요.';
  }
}
function start() { idx.value = 0; heard.value = null; state.value = 'ask'; copied.value = false; play(); }
function answer(yes: boolean) {
  if (yes) {
    heard.value = freq.value;
    if (idx.value < FREQ_STEPS.length - 1) { idx.value++; play(); return; }
  }
  state.value = 'done';
}
async function share() {
  const text = `🦟 모기 소리 테스트: 나는 ${heard.value ? fmtHz(heard.value) : '8kHz 아래'}까지 들려!\n너는 어디까지 들려? (이어폰 끼고 해 봐)` + footer('모기 소리 테스트', 'mosquito-sound-test');
  if ((await shareOrCopy({ title: '모기 소리 테스트', text })) === 'copied') { copied.value = true; setTimeout(() => (copied.value = false), 1500); }
}
onBeforeUnmount(() => { clearTimeout(stopAt); ctx?.close().catch(() => {}); });
</script>

<template>
  <p class="notice" style="margin-top: 0">⚠ 높은 소리는 크게 들으면 귀에 좋지 않아요. <b>기기 음량을 낮춘 뒤</b> 시작하고, 아무리 높여도 안 들리면 무리하게 키우지 마세요.</p>
  <div class="field" style="margin-top: 12px">
    <label for="mq-vol">테스트 소리 크기: {{ volume }}%</label>
    <input id="mq-vol" v-model.number="volume" type="range" min="5" max="60" step="5" style="width: 100%" />
  </div>

  <button v-if="state !== 'ask'" class="btn" type="button" style="margin-top: 12px" @click="start">{{ state === 'done' ? '처음부터 다시' : '테스트 시작 (8kHz부터)' }}</button>

  <div v-if="state === 'ask'" class="ask">
    <div class="sub">지금 소리</div>
    <div class="hz" :class="{ on: playing }">{{ fmtHz(freq) }}</div>
    <p class="muted" style="margin: 0">"삐—" 하는 높은 소리가 들리나요?</p>
    <div class="chips" style="justify-content: center; margin-top: 12px">
      <button type="button" class="btn-sub" @click="play">🔁 다시 듣기</button>
      <button type="button" class="btn" style="width: auto; padding: 10px 22px" @click="answer(true)">들려요 → 더 높게</button>
      <button type="button" class="btn-sub" @click="answer(false)">안 들려요</button>
    </div>
    <div class="steps" aria-hidden="true">
      <span v-for="(f, i) in FREQ_STEPS" :key="f" :class="{ done: i < idx, cur: i === idx }"></span>
    </div>
  </div>
  <p v-if="error" class="error" role="alert">{{ error }}</p>

  <div v-if="state === 'done'" class="result" aria-live="polite">
    <div class="sub">들린 가장 높은 소리</div>
    <div class="big">{{ heard ? fmtHz(heard) : '8kHz도 안 들렸어요' }}</div>
    <p class="muted" style="margin: 6px 0 0">
      {{ heard === FREQ_STEPS.at(-1) ? '20kHz까지 모두 들렸어요! 사람이 들을 수 있는 거의 끝이에요.' : '이어폰·스피커가 높은 소리를 못 내면 실제보다 낮게 나올 수 있어요. 다른 이어폰으로도 해 보세요.' }}
    </p>
    <button type="button" class="btn-sub" style="margin-top: 10px" @click="share">{{ copied ? '복사됐어요' : '결과 공유하기 (카톡 등)' }}</button>
  </div>
  <p class="muted" style="margin: 10px 0 0">재미로 하는 테스트예요. 청력 검사가 아니니, 귀가 불편하면 병원에서 검사를 받으세요.</p>
</template>

<style scoped>
.ask { margin-top: 14px; padding: 18px; border-radius: 16px; background: #f8f9fa; text-align: center; }
.hz { font-size: 2.6rem; font-weight: 800; font-variant-numeric: tabular-nums; margin: 4px 0; transition: color .2s; }
.hz.on { color: var(--accent); }
.steps { display: flex; gap: 3px; margin-top: 14px; }
.steps span { flex: 1; height: 6px; border-radius: 3px; background: #dee2e6; }
.steps span.done { background: #8ce99a; }
.steps span.cur { background: var(--accent); }
</style>
