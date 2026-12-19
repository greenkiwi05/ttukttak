<script setup lang="ts">
// 마우스 클릭·더블클릭 테스트 UI. 한 번 눌렀는데 두 번 눌리는 고장(채터링)을 클릭 간격으로 찾는다. 판정은 src/lib/inputTest.js
import { ref, computed } from 'vue';
import { MOUSE_BUTTONS, clickKind, fmtMs, CHATTER_MS } from '../../lib/inputTest.js';

type Row = { button: number; interval: number | null; kind: string };
const BUTTONS = MOUSE_BUTTONS as [number, string][];
const counts = ref<Record<number, number>>({});
const chatters = ref<Record<number, number>>({});
const held = ref(new Set<number>());
const log = ref<Row[]>([]);
const wheel = ref({ up: 0, down: 0 });
const limit = ref(CHATTER_MS.mouse);
const lastDown = new Map<number, number>();

const nameOf = (b: number) => BUTTONS.find(([k]) => k === b)?.[1] ?? `버튼 ${b}`;
const totalChatter = computed(() => Object.values(chatters.value).reduce((s, n) => s + n, 0));
const KIND = { chatter: '⚠ 두 번 눌림 의심', double: '더블클릭', single: '한 번 클릭' } as Record<string, string>;

function onDown(e: MouseEvent) {
  e.preventDefault(); // 가운데 버튼 자동 스크롤, 글자 선택 막기
  const now = performance.now();
  const prev = lastDown.get(e.button);
  const interval = prev === undefined ? null : now - prev;
  const kind = interval === null ? 'single' : clickKind(interval, limit.value);
  lastDown.set(e.button, now);
  counts.value = { ...counts.value, [e.button]: (counts.value[e.button] ?? 0) + 1 };
  if (kind === 'chatter') chatters.value = { ...chatters.value, [e.button]: (chatters.value[e.button] ?? 0) + 1 };
  held.value = new Set(held.value).add(e.button);
  log.value = [{ button: e.button, interval, kind }, ...log.value].slice(0, 12);
}
function onUp(e: MouseEvent) {
  e.preventDefault(); // 뒤로·앞으로 버튼이 페이지를 넘기지 않게
  const h = new Set(held.value); h.delete(e.button); held.value = h;
}
function onWheel(e: WheelEvent) {
  if (e.deltaY < 0) wheel.value = { ...wheel.value, up: wheel.value.up + 1 };
  else if (e.deltaY > 0) wheel.value = { ...wheel.value, down: wheel.value.down + 1 };
}
function reset() {
  counts.value = {}; chatters.value = {}; log.value = []; wheel.value = { up: 0, down: 0 }; lastDown.clear(); held.value = new Set();
}
</script>

<template>
  <div
    class="pad"
    :class="{ alert: totalChatter > 0 }"
    role="application"
    aria-label="마우스 테스트 영역. 여기를 클릭하세요"
    @mousedown="onDown" @mouseup="onUp" @contextmenu.prevent @auxclick.prevent @wheel.prevent="onWheel" @dragstart.prevent
  >
    <b>여기를 클릭하세요</b>
    <small>왼쪽·오른쪽·휠 클릭, 휠 굴리기, 옆 버튼(뒤로·앞으로)</small>
  </div>

  <div class="btns">
    <div v-for="[b, l] in BUTTONS" :key="b" class="btn-cell" :class="{ on: held.has(b), ok: counts[b], bad: chatters[b] }">
      <span>{{ l }}</span>
      <b>{{ counts[b] ?? 0 }}번</b>
      <small v-if="chatters[b]">두 번 눌림 {{ chatters[b] }}번</small>
    </div>
    <div class="btn-cell" :class="{ ok: wheel.up || wheel.down }">
      <span>휠 굴리기</span>
      <b>▲{{ wheel.up }} ▼{{ wheel.down }}</b>
    </div>
  </div>

  <div class="result" aria-live="polite" style="margin-top: 12px">
    <template v-if="!log.length">
      <div class="sub">더블클릭 고장 확인</div>
      <div class="big" style="font-size: 1.25rem">왼쪽 버튼을 천천히 한 번씩 10~20번 눌러 보세요</div>
    </template>
    <template v-else-if="totalChatter">
      <div class="sub">결과</div>
      <div class="big" style="font-size: 1.3rem; color: #e03131">한 번 눌렀는데 두 번 눌린 적이 {{ totalChatter }}번 있어요</div>
      <p class="muted" style="margin: 6px 0 0">{{ limit }}ms보다 짧은 간격으로 같은 버튼이 다시 눌렸어요. 일부러 빠르게 누른 게 아니라면 스위치 고장(더블클릭 현상)일 가능성이 커요.</p>
    </template>
    <template v-else>
      <div class="sub">결과</div>
      <div class="big" style="font-size: 1.3rem">아직 두 번 눌림이 없어요</div>
      <p class="muted" style="margin: 6px 0 0">천천히 한 번씩 눌렀는데도 '두 번 눌림 의심'이 뜨면 고장이에요. 여러 번 해 볼수록 정확해요.</p>
    </template>
  </div>

  <div v-if="log.length" class="table-wrap">
    <table class="table">
      <thead><tr><th>버튼</th><th>앞 클릭과 간격</th><th>판정</th></tr></thead>
      <tbody>
        <tr v-for="(r, i) in log" :key="log.length - i" :class="{ bad: r.kind === 'chatter' }">
          <td>{{ nameOf(r.button) }}</td><td>{{ r.interval === null ? '-' : fmtMs(r.interval) }}</td><td>{{ KIND[r.kind] }}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="row" style="margin-top: 12px; align-items: end">
    <div class="field">
      <label>두 번 눌림으로 볼 간격</label>
      <div class="chips" style="margin-top: 0">
        <button v-for="ms in [50, 80, 120]" :key="ms" type="button" class="chip" :class="{ on: limit === ms }" @click="limit = ms">{{ ms }}ms 미만{{ ms === 80 ? ' (기본)' : '' }}</button>
      </div>
    </div>
    <button type="button" class="btn-sub" @click="reset">처음부터 다시</button>
  </div>
</template>

<style scoped>
.pad { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; height: 200px; border: 2px dashed var(--line); border-radius: 16px; background: #f8f9fa; user-select: none; cursor: pointer; text-align: center; padding: 0 12px; }
.pad:active { background: #fff4e6; border-color: var(--accent); }
.pad.alert { border-color: #ffa8a8; }
.pad small { color: var(--muted); word-break: keep-all; }
.btns { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 12px; }
.btn-cell { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 10px 6px; border: 1px solid var(--line); border-radius: 12px; background: #fff; font-size: .88rem; }
.btn-cell span { color: var(--muted); }
.btn-cell.ok { border-color: #8ce99a; background: #ebfbee; }
.btn-cell.on { background: #2f9e44; border-color: #2f9e44; color: #fff; }
.btn-cell.on span { color: #fff; }
.btn-cell.bad { border-color: #ff8787; background: #fff5f5; }
.btn-cell small { color: #e03131; }
tr.bad td { color: #e03131; font-weight: 700; }
</style>
