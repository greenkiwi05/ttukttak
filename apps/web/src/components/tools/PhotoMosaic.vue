<script setup lang="ts">
// 사진 모자이크·흐리게·검은 칸 UI. 픽셀 처리는 src/lib/mosaic.js, 그리기는 canvas.
// 사진은 서버로 보내지 않는다. canvas로 다시 저장하므로 위치정보(EXIF)도 함께 빠진다.
import { ref, computed, watch, onBeforeUnmount, nextTick } from 'vue';
import { MODES, LEVELS, normRect, scaleRect, applyAll, maskedName } from '../../lib/mosaic.js';
import { fitSize } from '../../lib/watermark.js';
import { filterFiles } from '../../lib/files.js';
import { formatBytes } from '../../lib/compress.js';
import { downloadBlob } from '../../lib/download.js';

type Rect = { x: number; y: number; w: number; h: number };
const PREVIEW_MAX = 1400; // 미리보기는 줄여서 빠르게, 저장은 원래 크기로

const file = ref<File | null>(null);
const bmp = ref<ImageBitmap | null>(null);
const busy = ref<'' | 'read' | 'save'>('');
const error = ref('');
const over = ref(false);
const mode = ref('mosaic');
const level = ref('2');
const rects = ref<Rect[]>([]);
const drag = ref<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
const saved = ref<{ size: number; name: string } | null>(null);
const canvas = ref<HTMLCanvasElement | null>(null);

const dims = computed(() => (bmp.value ? fitSize(bmp.value.width, bmp.value.height) : null));
// 세로로 긴 사진도 화면 높이 70%를 넘지 않게 폭을 줄인다 (캔버스 크기 = 실제 그려진 크기라 좌표가 어긋나지 않음)
const previewWidth = computed(() => (dims.value ? `min(100%, calc(70vh * ${(dims.value.w / dims.value.h).toFixed(4)}))` : '100%'));
const scale = computed(() => (dims.value ? Math.min(1, PREVIEW_MAX / Math.max(dims.value.w, dims.value.h)) : 1));
let base: ImageData | null = null; // 효과 넣기 전 미리보기 픽셀

async function setFile(list: FileList | null | undefined) {
  error.value = '';
  const f = list?.[0];
  if (!f) return;
  const r = filterFiles([f], { exts: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'], maxSize: 50 * 1024 * 1024, maxCount: 1 });
  if (!r.accepted.length) { error.value = r.rejected[0].reason; return; }
  busy.value = 'read';
  saved.value = null;
  try {
    let b: ImageBitmap | null = null;
    try { b = await createImageBitmap(f); } catch { b = null; }
    if (!b && /\.(heic|heif)$/i.test(f.name)) {
      // 아이폰 사진(HEIC): 브라우저가 못 읽으면 변환 라이브러리를 그때만 불러온다
      const { default: heic2any } = await import('heic2any');
      const out = await heic2any({ blob: f, toType: 'image/jpeg', quality: 0.95 });
      b = await createImageBitmap(Array.isArray(out) ? out[0] : out);
    }
    if (!b) throw new Error('decode');
    bmp.value?.close();
    bmp.value = b;
    file.value = f;
    rects.value = [];
    base = null;
  } catch {
    error.value = '이 사진을 열 수 없어요. JPG·PNG 사진인지 확인해 주세요.';
  } finally {
    busy.value = '';
  }
}

/** 미리보기: 원본(축소) → 효과 → 영역 테두리 → 드래그 중인 사각형 */
async function render() {
  if (!bmp.value || !dims.value) return;
  await nextTick();
  const cv = canvas.value;
  if (!cv) return;
  const s = scale.value;
  const w = Math.round(dims.value.w * s), h = Math.round(dims.value.h * s);
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  if (!base || base.width !== w || base.height !== h) {
    cv.width = w; cv.height = h;
    ctx.drawImage(bmp.value, 0, 0, w, h);
    base = ctx.getImageData(0, 0, w, h);
  }
  const img = new ImageData(new Uint8ClampedArray(base.data), w, h);
  const scaled = rects.value.map((r) => scaleRect(r, s));
  applyAll(img.data, w, h, scaled, mode.value, Number(level.value));
  ctx.putImageData(img, 0, 0);
  ctx.save();
  ctx.lineWidth = Math.max(2, w / 400);
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = '#e8590c';
  for (const r of scaled) ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
  if (drag.value) {
    const d = drag.value;
    ctx.strokeStyle = '#1c7ed6';
    ctx.fillStyle = 'rgba(28,126,214,.15)';
    const x = Math.min(d.x0, d.x1) * s, y = Math.min(d.y0, d.y1) * s;
    const rw = Math.abs(d.x1 - d.x0) * s, rh = Math.abs(d.y1 - d.y0) * s;
    ctx.fillRect(x, y, rw, rh);
    ctx.strokeRect(x, y, rw, rh);
  }
  ctx.restore();
}
let raf = 0;
const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { render(); }); };
watch([bmp, rects, mode, level, drag], () => { saved.value = null; schedule(); }, { deep: true });

/** 화면 좌표 → 원본 사진 좌표 */
function toImg(e: PointerEvent) {
  const cv = canvas.value!, b = cv.getBoundingClientRect();
  // 테두리(clientLeft/Top)를 빼고 그림 영역(clientWidth/Height) 기준으로
  const x = e.clientX - b.left - cv.clientLeft, y = e.clientY - b.top - cv.clientTop;
  return { x: (x / cv.clientWidth) * dims.value!.w, y: (y / cv.clientHeight) * dims.value!.h };
}
function down(e: PointerEvent) {
  if (!dims.value) return;
  (e.target as HTMLElement).setPointerCapture(e.pointerId);
  const p = toImg(e);
  drag.value = { x0: p.x, y0: p.y, x1: p.x, y1: p.y };
}
function move(e: PointerEvent) {
  if (!drag.value) return;
  const p = toImg(e);
  drag.value = { ...drag.value, x1: p.x, y1: p.y };
}
function up() {
  const d = drag.value;
  drag.value = null;
  if (!d || !dims.value) return;
  const min = Math.max(4, Math.round(Math.max(dims.value.w, dims.value.h) / 200));
  const r = normRect(d.x0, d.y0, d.x1, d.y1, dims.value.w, dims.value.h, min);
  if (r) rects.value = [...rects.value, r];
}

async function save() {
  if (!bmp.value || !dims.value || !file.value || !rects.value.length) return;
  busy.value = 'save';
  error.value = '';
  try {
    const { w, h } = dims.value;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(bmp.value, 0, 0, w, h);
    const img = ctx.getImageData(0, 0, w, h);
    applyAll(img.data, w, h, rects.value, mode.value, Number(level.value));
    ctx.putImageData(img, 0, 0);
    const name = maskedName(file.value.name);
    const png = name.endsWith('.png');
    const blob = await new Promise<Blob | null>((res) => cv.toBlob(res, png ? 'image/png' : 'image/jpeg', 0.92));
    if (!blob) throw new Error('encode');
    downloadBlob(blob, name);
    saved.value = { size: blob.size, name };
    cv.width = cv.height = 0;
  } catch {
    error.value = '저장하지 못했어요. 사진이 너무 크면 다른 사진으로 시도해 주세요.';
  } finally {
    busy.value = '';
  }
}

onBeforeUnmount(() => { cancelAnimationFrame(raf); bmp.value?.close(); });
</script>

<template>
  <label class="drop" :class="{ over }" @dragover.prevent="over = true" @dragleave="over = false" @drop.prevent="over = false; setFile($event.dataTransfer?.files)">
    <input type="file" accept="image/*,.heic,.heif" @change="setFile(($event.target as HTMLInputElement).files); ($event.target as HTMLInputElement).value = ''" />
    <strong>{{ file ? file.name : '가릴 사진이나 캡처를 끌어다 놓거나 눌러서 고르세요' }}</strong><br />
    <small class="muted" v-if="file && dims">{{ formatBytes(file.size) }} · {{ dims.w }}×{{ dims.h }}</small>
    <small class="muted" v-else>{{ busy === 'read' ? '사진을 여는 중…' : 'JPG · PNG · HEIC(아이폰) · 서버로 올라가지 않아요' }}</small>
  </label>
  <p v-if="error" class="error" role="alert">{{ error }}</p>

  <template v-if="bmp">
    <div class="field" style="margin-top: 16px">
      <label>가리는 방법</label>
      <div class="chips" style="margin-top: 0">
        <button v-for="[k, l] in MODES" :key="k" type="button" class="chip" :class="{ on: mode === k }" @click="mode = k">{{ l }}</button>
        <template v-if="mode !== 'box'">
          <span style="width: 10px"></span>
          <button v-for="[k, l] in LEVELS" :key="k" type="button" class="chip" :class="{ on: level === k }" @click="level = k">{{ l }}</button>
        </template>
      </div>
    </div>
    <p class="muted" style="margin: 10px 0 6px">가릴 부분을 손가락이나 마우스로 <b>끌어서</b> 네모로 고르세요. 여러 곳을 고를 수 있어요.</p>
    <canvas
      ref="canvas"
      class="mz-preview"
      :style="{ width: previewWidth }"
      aria-label="가릴 영역을 끌어서 고르는 사진 미리보기"
      @pointerdown.prevent="down" @pointermove="move" @pointerup="up" @pointercancel="drag = null"
    ></canvas>
    <div class="chips" style="margin-top: 10px">
      <span class="muted" style="align-self: center">고른 영역 {{ rects.length }}곳</span>
      <button type="button" class="chip" :disabled="!rects.length" @click="rects = rects.slice(0, -1)">↶ 마지막 영역 취소</button>
      <button type="button" class="chip" :disabled="!rects.length" @click="rects = []">모두 지우기</button>
    </div>
    <p v-if="mode !== 'box'" class="notice" style="margin-top: 10px">주민등록번호·계좌번호처럼 꼭 숨겨야 하는 글자는 <b>검은 칸</b>을 쓰세요. 모자이크·흐리게는 글자 모양이 어렴풋이 남을 수 있어요.</p>
    <button class="btn" type="button" style="margin-top: 14px" :disabled="!!busy || !rects.length" @click="save">
      {{ busy === 'save' ? '저장하는 중…' : rects.length ? '가린 사진 저장' : '먼저 가릴 영역을 골라 주세요' }}
    </button>
    <p v-if="saved" class="muted" style="margin: 8px 0 0">{{ saved.name }} ({{ formatBytes(saved.size) }}) 저장했어요. 사진 속 위치정보도 함께 지워졌어요.</p>
  </template>
</template>

<style scoped>
.mz-preview { display: block; height: auto; margin: 0 auto; border-radius: 10px; border: 1px solid var(--line); background: #f1f3f5; touch-action: none; cursor: crosshair; }
</style>
