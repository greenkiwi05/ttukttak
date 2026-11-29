<script setup lang="ts">
// 신분증 사본 워터마크 UI. 문구·배치 계산은 src/lib/watermark.js, 그리기는 canvas.
// 사진은 서버로 보내지 않는다. canvas로 다시 저장하므로 위치정보(EXIF)도 함께 빠진다.
import { ref, computed, watch, onBeforeUnmount, nextTick } from 'vue';
import { PURPOSES, COLORS, buildText, cutText, fontSize, fitSize, tilePositions, markedName, MAX_TEXT } from '../../lib/watermark.js';
import { filterFiles } from '../../lib/files.js';
import { formatBytes } from '../../lib/compress.js';
import { downloadBlob } from '../../lib/download.js';

const PREVIEW_MAX = 1400; // 미리보기는 줄여서 빠르게, 저장은 원래 크기로
const FONT = "700 {px}px 'Pretendard Variable', Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

const file = ref<File | null>(null);
const bmp = ref<ImageBitmap | null>(null);
const busy = ref<'' | 'read' | 'save'>('');
const error = ref('');
const over = ref(false);

const to = ref('');
const purpose = ref(PURPOSES[0]);
const withDate = ref(true);
const custom = ref(false); // 직접 쓰기
const customText = ref('');
const color = ref('gray');
const opacity = ref(40);
const size = ref<'small' | 'medium' | 'large'>('medium');
const density = ref(1);
const angle = ref(-30);

const canvas = ref<HTMLCanvasElement | null>(null);
const saved = ref<{ size: number; name: string } | null>(null);

const text = computed(() => (custom.value ? cutText(customText.value) : buildText({ to: to.value, purpose: purpose.value, date: withDate.value ? new Date() : null })));
const dims = computed(() => (bmp.value ? fitSize(bmp.value.width, bmp.value.height) : null));

async function setFile(list: FileList | null | undefined) {
  error.value = '';
  const f = list?.[0];
  if (!f) return;
  const r = filterFiles([f], { exts: ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'], maxSize: 50 * 1024 * 1024, maxCount: 1 });
  if (!r.accepted.length) { error.value = r.rejected[0].reason; return; }
  busy.value = 'read';
  saved.value = null;
  try {
    let src: Blob = f;
    let b: ImageBitmap | null = null;
    try { b = await createImageBitmap(src); } catch { b = null; }
    if (!b && /\.(heic|heif)$/i.test(f.name)) {
      // 아이폰 사진(HEIC): 브라우저가 못 읽으면 변환 라이브러리를 그때만 불러온다
      const { default: heic2any } = await import('heic2any');
      const out = await heic2any({ blob: f, toType: 'image/jpeg', quality: 0.95 });
      src = Array.isArray(out) ? out[0] : out;
      b = await createImageBitmap(src);
    }
    if (!b) throw new Error('decode');
    bmp.value?.close();
    bmp.value = b;
    file.value = f;
  } catch {
    error.value = '이 사진을 열 수 없어요. JPG·PNG 사진인지 확인해 주세요.';
  } finally {
    busy.value = '';
  }
}

/** 사진 + 워터마크 그리기 */
function draw(cv: HTMLCanvasElement, w: number, h: number) {
  const ctx = cv.getContext('2d')!;
  cv.width = w; cv.height = h;
  ctx.drawImage(bmp.value!, 0, 0, w, h);
  const t = text.value;
  if (!t) return;
  const px = fontSize(w, h, size.value);
  ctx.font = FONT.replace('{px}', String(px));
  const tw = ctx.measureText(t).width;
  const css = COLORS.find((c) => c.id === color.value)!.css;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate((angle.value * Math.PI) / 180);
  ctx.globalAlpha = opacity.value / 100;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1, px * 0.08);
  ctx.strokeStyle = color.value === 'white' ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.6)'; // 어두운·밝은 배경 모두에서 보이게 테두리
  ctx.fillStyle = css;
  for (const p of tilePositions(w, h, tw, px, density.value)) {
    ctx.strokeText(t, p.x, p.y);
    ctx.fillText(t, p.x, p.y);
  }
  ctx.restore();
}

let raf = 0;
async function render() {
  if (!bmp.value || !dims.value) return;
  await nextTick();
  if (!canvas.value) return;
  try { await document.fonts.load(FONT.replace('{px}', '20'), text.value || '가'); } catch { /* 글꼴 못 불러와도 기본 글꼴로 */ }
  const s = Math.min(1, PREVIEW_MAX / Math.max(dims.value.w, dims.value.h));
  draw(canvas.value, Math.round(dims.value.w * s), Math.round(dims.value.h * s));
}
watch([bmp, text, color, opacity, size, density, angle], () => {
  saved.value = null;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(() => { render(); });
});

async function save() {
  if (!bmp.value || !dims.value || !file.value) return;
  busy.value = 'save';
  try {
    const cv = document.createElement('canvas');
    draw(cv, dims.value.w, dims.value.h);
    const blob = await new Promise<Blob | null>((res) => cv.toBlob(res, 'image/jpeg', 0.92));
    if (!blob) throw new Error('encode');
    const name = markedName(file.value.name);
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
    <strong>{{ file ? file.name : '신분증·통장 사본 사진을 끌어다 놓거나 눌러서 고르세요' }}</strong><br />
    <small class="muted" v-if="file && dims">{{ formatBytes(file.size) }} · {{ dims.w }}×{{ dims.h }}</small>
    <small class="muted" v-else>{{ busy === 'read' ? '사진을 여는 중…' : 'JPG · PNG · HEIC(아이폰) · 서버로 올라가지 않아요' }}</small>
  </label>
  <p v-if="error" class="error" role="alert">{{ error }}</p>
  <canvas v-if="bmp" ref="canvas" class="wm-preview" aria-label="워터마크 미리보기"></canvas>

  <div class="tabs" role="tablist" style="margin-top: 16px">
    <button type="button" role="tab" :aria-selected="!custom" @click="custom = false">문구 고르기</button>
    <button type="button" role="tab" :aria-selected="custom" @click="if (!custom && !customText) customText = text; custom = true">직접 쓰기</button>
  </div>
  <template v-if="!custom">
    <div class="field">
      <label for="wm-to">제출처 (선택)</label>
      <input id="wm-to" v-model="to" type="text" maxlength="20" placeholder="예: ○○은행, ○○부동산" autocomplete="off" />
    </div>
    <div class="field">
      <label>용도</label>
      <div class="chips">
        <button v-for="p in PURPOSES" :key="p" type="button" class="chip" :class="{ on: purpose === p }" @click="purpose = p">{{ p }}</button>
      </div>
    </div>
    <label class="check"><input v-model="withDate" type="checkbox" /> 오늘 날짜 넣기</label>
  </template>
  <div v-else class="field">
    <label for="wm-text">워터마크 문구 (최대 {{ MAX_TEXT }}자)</label>
    <input id="wm-text" v-model="customText" type="text" :maxlength="MAX_TEXT * 2" placeholder="예: ○○ 제출용 · 그 외 사용 금지" autocomplete="off" />
  </div>
  <p class="notice" style="word-break: keep-all">들어갈 문구: <b>{{ text || '(문구를 입력해 주세요)' }}</b></p>

  <div class="row" style="margin-top: 14px">
    <div class="field">
      <label>글자 색</label>
      <div class="chips" style="margin-top: 0">
        <button v-for="c in COLORS" :key="c.id" type="button" class="chip" :class="{ on: color === c.id }" @click="color = c.id">{{ c.label }}</button>
      </div>
    </div>
    <div class="field">
      <label for="wm-op">진하기: {{ opacity }}%</label>
      <input id="wm-op" v-model.number="opacity" type="range" min="15" max="80" step="5" style="width: 100%" />
    </div>
  </div>
  <div class="row" style="margin-top: 12px">
    <div class="field">
      <label>글자 크기</label>
      <div class="chips" style="margin-top: 0">
        <button v-for="[k, l] in [['small', '작게'], ['medium', '보통'], ['large', '크게']]" :key="k" type="button" class="chip" :class="{ on: size === k }" @click="size = k as any">{{ l }}</button>
      </div>
    </div>
    <div class="field">
      <label>간격</label>
      <div class="chips" style="margin-top: 0">
        <button v-for="[k, l] in [[0.7, '듬성'], [1, '보통'], [1.5, '촘촘']]" :key="k" type="button" class="chip" :class="{ on: density === k }" @click="density = k as number">{{ l }}</button>
      </div>
    </div>
  </div>
  <div class="field" style="margin-top: 12px">
    <label>방향</label>
    <div class="chips" style="margin-top: 0">
      <button v-for="[k, l] in [[-30, '비스듬히'], [0, '가로'], [-45, '대각선']]" :key="k" type="button" class="chip" :class="{ on: angle === k }" @click="angle = k as number">{{ l }}</button>
    </div>
  </div>

  <template v-if="bmp">
    <button class="btn" type="button" style="margin-top: 16px" :disabled="!!busy || !text" @click="save">{{ busy === 'save' ? '저장하는 중…' : '워터마크 넣은 사진 저장 (JPG)' }}</button>
    <p v-if="saved" class="muted" style="margin: 8px 0 0">{{ saved.name }} ({{ formatBytes(saved.size) }}) 저장했어요. 사진 속 위치정보도 함께 지워졌어요.</p>
  </template>
</template>

<style scoped>
.wm-preview { display: block; width: 100%; height: auto; max-height: 50vh; object-fit: contain; margin-top: 16px; border-radius: 10px; border: 1px solid var(--line); background: #f1f3f5; }
</style>
