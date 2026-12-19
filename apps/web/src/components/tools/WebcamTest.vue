<script setup lang="ts">
// 웹캠 테스트 UI. 카메라 화면은 이 페이지 안에서만 보여 주고 어디에도 보내거나 저장하지 않는다.
import { ref, computed, onBeforeUnmount, nextTick } from 'vue';
import { mediaError, resolutionName } from '../../lib/device.js';
import { downloadBlob } from '../../lib/download.js';

const video = ref<HTMLVideoElement | null>(null);
const stream = ref<MediaStream | null>(null);
const devices = ref<MediaDeviceInfo[]>([]);
const deviceId = ref('');
const mirror = ref(true);
const error = ref('');
const busy = ref(false);
const info = ref<{ w: number; h: number; fps: number | null; label: string } | null>(null);
const measuredFps = ref<number | null>(null);

const resName = computed(() => (info.value ? resolutionName(info.value.w, info.value.h) : ''));

async function start() {
  error.value = '';
  busy.value = true;
  stop();
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new TypeError('unsupported');
    const s = await navigator.mediaDevices.getUserMedia({
      video: { deviceId: deviceId.value ? { exact: deviceId.value } : undefined, width: { ideal: 1920 }, height: { ideal: 1080 } },
      audio: false,
    });
    stream.value = s;
    await nextTick();
    if (video.value) { video.value.srcObject = s; await video.value.play().catch(() => {}); }
    const t = s.getVideoTracks()[0];
    const st = t.getSettings();
    info.value = { w: st.width ?? video.value?.videoWidth ?? 0, h: st.height ?? video.value?.videoHeight ?? 0, fps: st.frameRate ? Math.round(st.frameRate) : null, label: t.label };
    deviceId.value = st.deviceId ?? deviceId.value;
    devices.value = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
    measureFps();
  } catch (e) {
    error.value = mediaError(e, '카메라');
  } finally {
    busy.value = false;
  }
}

/** 실제로 화면이 몇 번 바뀌는지 1초 동안 센다 (requestVideoFrameCallback 지원 브라우저만) */
function measureFps() {
  measuredFps.value = null;
  const v = video.value as (HTMLVideoElement & { requestVideoFrameCallback?: (cb: () => void) => number }) | null;
  if (!v?.requestVideoFrameCallback) return;
  let n = 0;
  const t0 = performance.now();
  const tick = () => {
    if (!stream.value) return;
    n++;
    if (performance.now() - t0 < 2000) v.requestVideoFrameCallback!(tick);
    else measuredFps.value = Math.round((n * 1000) / (performance.now() - t0));
  };
  v.requestVideoFrameCallback(tick);
}

function stop() {
  stream.value?.getTracks().forEach((t) => t.stop());
  stream.value = null;
  info.value = null;
  measuredFps.value = null;
}

/** 지금 화면을 사진으로 저장 (내 기기에만) */
function snapshot() {
  const v = video.value;
  if (!v || !v.videoWidth) return;
  const c = document.createElement('canvas');
  c.width = v.videoWidth; c.height = v.videoHeight;
  const ctx = c.getContext('2d')!;
  if (mirror.value) { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(v, 0, 0);
  c.toBlob((b) => b && downloadBlob(b, `웹캠_${c.width}x${c.height}.png`), 'image/png');
}

onBeforeUnmount(stop);
</script>

<template>
  <div v-if="!stream" class="dt-start">
    <button class="btn" type="button" :disabled="busy" @click="start">{{ busy ? '카메라 켜는 중…' : '카메라 켜기' }}</button>
    <p class="muted" style="margin: 8px 0 0">브라우저가 카메라 사용을 물으면 '허용'을 눌러 주세요. 화면은 어디에도 저장되거나 전송되지 않아요.</p>
  </div>
  <p v-if="error" class="error" role="alert">{{ error }}</p>

  <template v-if="stream">
    <video ref="video" class="cam" :class="{ mirror }" autoplay muted playsinline></video>
    <div v-if="info" class="result" aria-live="polite" style="margin-top: 12px">
      <div class="sub">카메라가 잘 작동해요</div>
      <div class="big" style="font-size: 1.5rem">{{ info.w }}×{{ info.h }} <small class="muted" style="font-size: 1rem">{{ resName }}</small></div>
      <p class="sub" style="margin: 6px 0 0">
        초당 프레임: <b>{{ measuredFps ?? info.fps ?? '-' }}</b>{{ measuredFps || info.fps ? 'fps' : '' }}
        <template v-if="measuredFps && info.fps && Math.abs(measuredFps - info.fps) > 3"> (설정 {{ info.fps }}fps, 어두우면 줄어들 수 있어요)</template>
      </p>
      <p class="muted" style="margin: 4px 0 0">{{ info.label || '이름 없는 카메라' }}</p>
    </div>
    <div class="row" style="margin-top: 12px">
      <div v-if="devices.length > 1" class="field">
        <label for="cam-sel">카메라 고르기</label>
        <select id="cam-sel" v-model="deviceId" @change="start">
          <option v-for="(d, i) in devices" :key="d.deviceId" :value="d.deviceId">{{ d.label || `카메라 ${i + 1}` }}</option>
        </select>
      </div>
      <label class="check" style="align-self: end"><input v-model="mirror" type="checkbox" /> 거울처럼 좌우 반전</label>
    </div>
    <div class="chips" style="margin-top: 12px">
      <button type="button" class="btn-sub" @click="snapshot">지금 화면 사진으로 저장</button>
      <button type="button" class="btn-sub" @click="stop">카메라 끄기</button>
    </div>
  </template>
</template>

<style scoped>
.cam { display: block; width: 100%; max-height: 60vh; background: #111; border-radius: 12px; object-fit: contain; }
.cam.mirror { transform: scaleX(-1); }
</style>
