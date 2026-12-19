<script setup lang="ts">
// 마이크 테스트 UI. 소리 크기는 브라우저 안에서만 재고, 녹음은 이 페이지에서 다시 듣는 데만 쓴다 (저장·전송 안 함).
import { ref, onBeforeUnmount } from 'vue';
import { mediaError, rms, toDb, levelPercent, levelLabel } from '../../lib/device.js';

const REC_SEC = 5;
const stream = ref<MediaStream | null>(null);
const devices = ref<MediaDeviceInfo[]>([]);
const deviceId = ref('');
const label = ref('');
const error = ref('');
const busy = ref(false);
const pct = ref(0);
const db = ref(-100);
const peak = ref(0);
const heard = ref(false); // 한 번이라도 소리가 들어왔는지
const rec = ref<'' | 'rec'>('');
const recLeft = ref(0);
const playUrl = ref('');

let ctx: AudioContext | null = null;
let raf = 0;

async function start() {
  error.value = '';
  busy.value = true;
  stop();
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new TypeError('unsupported');
    // 마이크 원래 소리를 보려고 잡음 제거·자동 음량은 끈다
    const s = await navigator.mediaDevices.getUserMedia({
      audio: { deviceId: deviceId.value ? { exact: deviceId.value } : undefined, echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: false,
    });
    stream.value = s;
    const t = s.getAudioTracks()[0];
    label.value = t.label;
    deviceId.value = t.getSettings().deviceId ?? deviceId.value;
    devices.value = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput');
    ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(s);
    const an = ctx.createAnalyser();
    an.fftSize = 2048;
    src.connect(an);
    const buf = new Float32Array(an.fftSize);
    peak.value = 0; heard.value = false;
    const loop = () => {
      an.getFloatTimeDomainData(buf);
      const d = toDb(rms(buf));
      db.value = d;
      pct.value = levelPercent(d);
      if (pct.value > peak.value) peak.value = pct.value;
      if (d > -45) heard.value = true;
      raf = requestAnimationFrame(loop);
    };
    loop();
  } catch (e) {
    error.value = mediaError(e, '마이크');
  } finally {
    busy.value = false;
  }
}

function stop() {
  cancelAnimationFrame(raf);
  stream.value?.getTracks().forEach((t) => t.stop());
  stream.value = null;
  ctx?.close().catch(() => {});
  ctx = null;
  pct.value = 0; db.value = -100;
}

/** 5초 녹음 → 바로 다시 듣기 (파일로 저장하지 않음) */
function record() {
  if (!stream.value || typeof MediaRecorder === 'undefined') { error.value = '이 브라우저는 녹음을 지원하지 않아요. 소리 막대로만 확인해 주세요.'; return; }
  const chunks: Blob[] = [];
  const mr = new MediaRecorder(stream.value);
  mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  mr.onstop = () => {
    if (playUrl.value) URL.revokeObjectURL(playUrl.value);
    playUrl.value = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType }));
    rec.value = '';
  };
  rec.value = 'rec';
  recLeft.value = REC_SEC;
  mr.start();
  const timer = setInterval(() => {
    recLeft.value--;
    if (recLeft.value <= 0) { clearInterval(timer); if (mr.state !== 'inactive') mr.stop(); }
  }, 1000);
}

onBeforeUnmount(() => { stop(); if (playUrl.value) URL.revokeObjectURL(playUrl.value); });
</script>

<template>
  <div v-if="!stream">
    <button class="btn" type="button" :disabled="busy" @click="start">{{ busy ? '마이크 켜는 중…' : '마이크 켜기' }}</button>
    <p class="muted" style="margin: 8px 0 0">브라우저가 마이크 사용을 물으면 '허용'을 눌러 주세요. 소리는 어디에도 저장되거나 전송되지 않아요.</p>
  </div>
  <p v-if="error" class="error" role="alert">{{ error }}</p>

  <template v-if="stream">
    <p class="muted" style="margin: 0 0 8px">마이크에 대고 "아~" 하고 말해 보세요.</p>
    <div class="meter" role="meter" aria-label="마이크 소리 크기" :aria-valuenow="pct" aria-valuemin="0" aria-valuemax="100">
      <div class="bar" :style="{ width: pct + '%', background: pct > 90 ? '#e03131' : pct > 25 ? '#2f9e44' : '#adb5bd' }"></div>
      <div class="peak" :style="{ left: peak + '%' }"></div>
    </div>
    <div class="result" aria-live="polite" style="margin-top: 12px">
      <div class="sub">{{ heard ? '✓ 마이크에서 소리가 들어왔어요 (정상)' : '아직 소리가 들어오지 않았어요' }}</div>
      <div class="big" style="font-size: 1.4rem">지금: {{ levelLabel(db) }}</div>
      <p class="muted" style="margin: 6px 0 0">{{ label || '이름 없는 마이크' }} · 지금 {{ db <= -100 ? '-∞' : Math.round(db) }}dB</p>
    </div>
    <div v-if="devices.length > 1" class="field" style="margin-top: 12px">
      <label for="mic-sel">마이크 고르기</label>
      <select id="mic-sel" v-model="deviceId" @change="start">
        <option v-for="(d, i) in devices" :key="d.deviceId" :value="d.deviceId">{{ d.label || `마이크 ${i + 1}` }}</option>
      </select>
    </div>
    <div class="chips" style="margin-top: 12px">
      <button type="button" class="btn-sub" :disabled="rec === 'rec'" @click="record">{{ rec === 'rec' ? `녹음 중… ${recLeft}초` : `${REC_SEC}초 녹음하고 들어보기` }}</button>
      <button type="button" class="btn-sub" @click="stop">마이크 끄기</button>
    </div>
    <audio v-if="playUrl" :src="playUrl" controls autoplay style="width: 100%; margin-top: 10px"></audio>
  </template>
</template>

<style scoped>
.meter { position: relative; height: 22px; border-radius: 11px; background: var(--bg, #f1f3f5); border: 1px solid var(--line); overflow: hidden; }
.bar { height: 100%; transition: width 60ms linear; }
.peak { position: absolute; top: 0; bottom: 0; width: 2px; background: #495057; }
</style>
