<script setup lang="ts">
// 스피커·이어폰 좌우 테스트 UI. 브라우저에서 짧은 소리를 만들어 왼쪽·오른쪽에 따로 보낸다 (파일·서버 없음).
import { ref, onBeforeUnmount } from 'vue';
import { SIDES, sideGains } from '../../lib/device.js';

const volume = ref(30);
const playing = ref('');
const error = ref('');
let ctx: AudioContext | null = null;
let timers: number[] = [];

/** 삐-삐-삐 세 번 (side 쪽으로만) */
function beep(side: string, at = 0) {
  if (!ctx) ctx = new AudioContext();
  const c = ctx;
  const [l, r] = sideGains(side);
  const merger = c.createChannelMerger(2);
  merger.connect(c.destination);
  const gl = c.createGain(), gr = c.createGain();
  gl.gain.value = l; gr.gain.value = r;
  gl.connect(merger, 0, 0); gr.connect(merger, 0, 1);
  const env = c.createGain();
  env.connect(gl); env.connect(gr);
  const osc = c.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = side === 'left' ? 523.25 : side === 'right' ? 659.25 : 587.33; // 도·미·레: 쪽마다 음을 조금 다르게
  osc.connect(env);
  const v = (volume.value / 100) * 0.6;
  const t0 = c.currentTime + at;
  env.gain.setValueAtTime(0, t0);
  for (let i = 0; i < 3; i++) {
    const s = t0 + i * 0.35;
    env.gain.linearRampToValueAtTime(v, s + 0.02);
    env.gain.setValueAtTime(v, s + 0.2);
    env.gain.linearRampToValueAtTime(0, s + 0.24);
  }
  osc.start(t0);
  osc.stop(t0 + 1.1);
  return 1.2;
}

async function play(side: string) {
  error.value = '';
  try {
    if (!ctx) ctx = new AudioContext();
    await ctx.resume();
    clear();
    playing.value = side;
    const d = beep(side);
    timers.push(window.setTimeout(() => (playing.value = ''), d * 1000));
  } catch {
    error.value = '소리를 낼 수 없어요. 브라우저를 새로 고치거나 다른 브라우저에서 열어 주세요.';
  }
}

/** 왼쪽 → 오른쪽 → 양쪽 차례로 */
async function sequence() {
  error.value = '';
  try {
    if (!ctx) ctx = new AudioContext();
    await ctx.resume();
    clear();
    let at = 0;
    for (const s of ['left', 'right', 'both']) {
      const start = at;
      timers.push(window.setTimeout(() => (playing.value = s), start * 1000));
      at += beep(s, at) + 0.3;
    }
    timers.push(window.setTimeout(() => (playing.value = ''), at * 1000));
  } catch {
    error.value = '소리를 낼 수 없어요. 브라우저를 새로 고치거나 다른 브라우저에서 열어 주세요.';
  }
}

function clear() { timers.forEach(clearTimeout); timers = []; }
onBeforeUnmount(() => { clear(); ctx?.close().catch(() => {}); });
</script>

<template>
  <p class="notice" style="margin-top: 0">처음에는 <b>기기 음량을 낮춘 뒤</b> 눌러 보세요. 이어폰을 꼈다면 특히 조심하세요.</p>
  <div class="field" style="margin-top: 12px">
    <label for="spk-vol">테스트 소리 크기: {{ volume }}%</label>
    <input id="spk-vol" v-model.number="volume" type="range" min="5" max="100" step="5" style="width: 100%" />
  </div>
  <div class="sides">
    <button v-for="[k, l] in SIDES" :key="k" type="button" class="side" :class="{ on: playing === k }" @click="play(k)">
      <span class="ico" aria-hidden="true">{{ k === 'left' ? '◀' : k === 'right' ? '▶' : '◀▶' }}</span>
      <b>{{ l }}</b>
      <small>{{ k === 'both' ? '두 쪽 다 들려야 해요' : `${l}에서만 들려야 해요` }}</small>
    </button>
  </div>
  <button class="btn" type="button" style="margin-top: 12px" @click="sequence">왼쪽 → 오른쪽 → 양쪽 차례로 듣기</button>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <p class="muted" style="margin: 10px 0 0" aria-live="polite">{{ playing ? `지금 ${SIDES.find(([k]) => k === playing)?.[1]} 소리가 나요` : '버튼을 누르면 삐-삐-삐 소리가 세 번 나요. 왼쪽은 낮은 음, 오른쪽은 높은 음이에요.' }}</p>
</template>

<style scoped>
.sides { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 14px; }
.side { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 18px 8px; border: 1px solid var(--line); border-radius: 14px; background: #fff; cursor: pointer; font: inherit; color: inherit; }
.side .ico { font-size: 1.4rem; color: var(--accent); }
.side small { color: var(--muted); font-size: .8rem; text-align: center; word-break: keep-all; }
.side.on { border-color: var(--accent); background: #fff4e6; }
</style>
