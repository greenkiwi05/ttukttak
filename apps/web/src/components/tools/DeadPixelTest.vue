<script setup lang="ts">
// 모니터 불량화소 테스트 UI. 화면 전체를 한 가지 색으로 채워서 튀는 점(불량화소)을 찾는다.
// 깜빡이는 화면은 쓰지 않는다 (빛에 민감한 사람 보호).
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue';
import { PIXEL_COLORS, stepColor, textOn } from '../../lib/device.js';

const idx = ref(0);
const open = ref(false);
const hint = ref(true);
const auto = ref(false);
const box = ref<HTMLElement | null>(null);
let hintTimer = 0, autoTimer = 0;

const color = computed(() => PIXEL_COLORS[idx.value][0]);
const name = computed(() => PIXEL_COLORS[idx.value][1]);

function showHint() {
  hint.value = true;
  clearTimeout(hintTimer);
  hintTimer = window.setTimeout(() => (hint.value = false), 2500);
}
function next(dir = 1) { idx.value = stepColor(idx.value, dir); showHint(); }

async function begin(i = idx.value) {
  idx.value = i;
  open.value = true;
  showHint();
  document.addEventListener('keydown', onKey);
  // 전체 화면을 지원하면 쓰고, 안 되면(아이폰 등) 화면을 덮는 칸으로 대신한다
  try { await box.value?.requestFullscreen?.(); } catch { /* 덮는 칸으로 계속 */ }
}
function close() {
  open.value = false;
  auto.value = false;
  document.removeEventListener('keydown', onKey);
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') close();
  else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); next(-1); }
}
function onFs() { if (!document.fullscreenElement && open.value) close(); }
onMounted(() => document.addEventListener('fullscreenchange', onFs));

watch(auto, (on) => {
  clearInterval(autoTimer);
  if (on) autoTimer = window.setInterval(() => (idx.value = stepColor(idx.value, 1)), 3000);
});

onBeforeUnmount(() => {
  clearTimeout(hintTimer); clearInterval(autoTimer);
  document.removeEventListener('keydown', onKey);
  document.removeEventListener('fullscreenchange', onFs);
});
</script>

<template>
  <div class="swatches">
    <button v-for="([c, l], i) in PIXEL_COLORS" :key="c" type="button" class="sw" :style="{ background: c, color: textOn(c) }" @click="begin(i)">{{ l }}</button>
  </div>
  <button class="btn" type="button" style="margin-top: 12px" @click="begin(0)">전체 화면으로 테스트 시작</button>
  <p class="muted" style="margin: 8px 0 0">화면을 누르거나 → 키를 누르면 다음 색으로 넘어가요. 끝내려면 Esc 키를 누르거나 '끝내기'를 누르세요.</p>

  <div ref="box" class="pix" :class="{ open }" :style="{ background: color }" @click="next(1)">
    <div v-if="open && hint" class="pix-hint" :style="{ color: textOn(color), borderColor: textOn(color) }">
      <b>{{ name }}</b> 화면 · 눌러서 다음 색
    </div>
    <div v-if="open" class="pix-bar" :class="{ dim: !hint }" @click.stop>
      <button type="button" @click="next(-1)">◀ 이전</button>
      <label><input v-model="auto" type="checkbox" /> 3초마다 자동</label>
      <button type="button" @click="next(1)">다음 ▶</button>
      <button type="button" @click="close">끝내기 ✕</button>
    </div>
  </div>
</template>

<style scoped>
.swatches { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.sw { height: 56px; border: 1px solid var(--line); border-radius: 12px; font: inherit; font-weight: 700; cursor: pointer; }
.pix { display: none; }
.pix.open { display: block; position: fixed; inset: 0; z-index: 9999; cursor: pointer; }
.pix:fullscreen { display: block; }
.pix-hint { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); padding: 10px 16px; border: 2px solid; border-radius: 12px; font-size: 1.05rem; pointer-events: none; }
.pix-bar { position: absolute; left: 50%; bottom: 20px; transform: translateX(-50%); display: flex; gap: 6px; align-items: center; padding: 6px; border-radius: 12px; background: rgba(0, 0, 0, .55); color: #fff; font-size: .9rem; transition: opacity .3s; white-space: nowrap; }
.pix-bar.dim { opacity: 0; }
.pix-bar.dim:hover, .pix-bar:focus-within { opacity: 1; }
.pix-bar button { font: inherit; color: #fff; background: rgba(255, 255, 255, .15); border: 0; border-radius: 8px; padding: 8px 10px; cursor: pointer; }
.pix-bar label { display: flex; gap: 4px; align-items: center; padding: 0 4px; }
</style>
