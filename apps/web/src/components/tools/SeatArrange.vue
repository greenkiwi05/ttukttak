<script setup lang="ts">
// 교실 자리 배치 UI. 로직은 src/lib/seating.js. 명단은 저장·전송하지 않고, 교실 모양(줄·칸·빈자리)만 이 기기에 기억한다.
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { parseNames, numberNames, parseGroups, seatList, arrange, swap, sid } from '../../lib/seating.js';
import { cryptoRand } from '../../lib/ladder.js';
import { downloadBlob } from '../../lib/download.js';

const KEY = 'ttukttak:seat';
const namesText = ref('');
const count = ref(25);
const rows = ref(5);
const cols = ref(6);
const pair = ref(true); // 두 칸씩 붙은 책상 (짝)
const fillFront = ref(true); // 남는 자리는 뒤쪽으로
const off = ref<string[]>([]); // 쓰지 않는 자리
const frontText = ref('');
const frontRows = ref(1);
const apartText = ref('');
const optOpen = ref(false);
const map = ref<Record<string, string>>({});
const locks = ref<Record<string, string>>({});
const picked = ref<string | null>(null);
const view = ref<'student' | 'teacher'>('student');
const msg = ref('');
const warn = ref('');
const rolling = ref(false);
const loaded = ref(false);
const big = ref(false); // 크게 보기
let rollTimer = 0;

onMounted(() => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s) { rows.value = s.rows ?? 5; cols.value = s.cols ?? 6; pair.value = s.pair ?? true; off.value = Array.isArray(s.off) ? s.off : []; }
  } catch { /* 저장 불가 */ }
  loaded.value = true;
});
watch([rows, cols, pair, off], () => {
  if (loaded.value) try { localStorage.setItem(KEY, JSON.stringify({ rows: rows.value, cols: cols.value, pair: pair.value, off: off.value })); } catch { /* 저장 불가 */ }
}, { deep: true });
// 교실 모양이 바뀌면 배치는 새로
watch([rows, cols], () => { map.value = {}; locks.value = {}; off.value = off.value.filter((s) => { const [r, c] = s.split('-').map(Number); return r < rows.value && c < cols.value; }); });
onBeforeUnmount(() => { clearTimeout(rollTimer); setBig(false); });

// ── 크게 보기 (교실 TV·프로젝터용) ──
const chartEl = ref<HTMLElement | null>(null);
function onKey(e: KeyboardEvent) { if (e.key === 'Escape') setBig(false); }
function onFs() { if (!document.fullscreenElement && big.value) setBig(false); }
async function setBig(on: boolean) {
  if (typeof document === 'undefined') return;
  big.value = on;
  document.documentElement.style.overflow = on ? 'hidden' : '';
  if (on) {
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onFs);
    try { await chartEl.value?.requestFullscreen?.(); } catch { /* 전체 화면을 못 쓰면 화면 안에서 크게 */ }
  } else {
    window.removeEventListener('keydown', onKey);
    document.removeEventListener('fullscreenchange', onFs);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
}

const names = computed(() => parseNames(namesText.value));
const seats = computed(() => seatList(rows.value, cols.value, off.value));
const has = computed(() => Object.keys(map.value).length > 0);
const R = computed(() => Array.from({ length: rows.value }, (_, i) => i));
const C = computed(() => Array.from({ length: cols.value }, (_, i) => i));
// 화면에 그릴 순서: 학생 쪽에서 보면 앞줄이 위(교탁 쪽), 교탁 쪽에서 보면 앞줄이 아래·좌우 반대
const showR = computed(() => (view.value === 'student' ? R.value : [...R.value].reverse()));
const showC = computed(() => (view.value === 'student' ? C.value : [...C.value].reverse()));
const gridCols = computed(() => { const cell = big.value ? 'minmax(0, 1fr)' : 'minmax(54px, 1fr)'; const aisle = big.value ? 'min(18px, 2vw)' : '18px'; return showC.value.map((c, k) => (pair.value && k > 0 && Math.floor(showC.value[k - 1] / 2) !== Math.floor(c / 2) ? `${aisle} ${cell}` : cell)).join(' '); });
const aisleBefore = (c: number, k: number) => pair.value && k > 0 && Math.floor(showC.value[k - 1] / 2) !== Math.floor(c / 2);

function fillNumbers() { namesText.value = numberNames(count.value).join('\n'); }
/** 자리 빼기(✕)·되살리기(+). 앉아 있던 학생은 앞쪽 빈자리로 옮기고, 빈자리가 없으면 알려 준다 */
function toggleOff(s: string) {
  warn.value = ''; picked.value = null;
  if (off.value.includes(s)) {
    off.value = off.value.filter((x) => x !== s);
    // 자리가 모자라 빠졌던 학생이 있으면 되살린 자리에 앉힌다
    const seated = new Set(Object.values(map.value));
    const missing = has.value ? names.value.find((n) => !seated.has(n)) : undefined;
    if (missing) { map.value = { ...map.value, [s]: missing }; warn.value = `${missing} 학생을 되살린 자리에 앉혔어요.`; }
    return;
  }
  off.value = [...off.value, s];
  const m = { ...map.value };
  const who = m[s];
  delete m[s];
  const l = { ...locks.value }; delete l[s]; locks.value = l;
  if (who) {
    const empty = seats.value.find((x) => !m[x]);
    if (empty) { m[empty] = who; warn.value = `${who} 학생은 빈자리로 옮겼어요.`; }
    else warn.value = `자리가 모자라 ${who} 학생이 빠졌어요. 자리를 되살리거나 다시 섞어 주세요.`;
  }
  map.value = m;
}
function opts(rand: () => number, tries: number) {
  const n = names.value;
  return { names: n, seats: seats.value, locks: locks.value, front: parseNames(frontText.value), frontRows: frontRows.value, apart: parseGroups(apartText.value, n), fillFront: fillFront.value, rand, tries };
}
// 섞는 연출: 빠르게 / 두근두근(점점 느려짐) / 한 자리씩 공개
const SPEEDS = [['fast', '빠르게'], ['normal', '두근두근'], ['reveal', '한 자리씩 공개']] as const;
type Speed = (typeof SPEEDS)[number][0];
const speed = ref<Speed>('fast'); // 기본: 빠르게
const hidden = ref<string[]>([]); // 아직 공개 안 한 자리
let finish: (() => void) | null = null;
function stopTimers() { clearTimeout(rollTimer); rollTimer = 0; }
function run() {
  msg.value = ''; warn.value = ''; picked.value = null;
  const n = names.value.length;
  if (!n) { msg.value = '학생 명단을 넣거나 번호로 채워 주세요.'; return; }
  const r = arrange(opts(cryptoRand, 3000));
  if (r.error === 'TOO_MANY') { msg.value = `학생은 ${n}명인데 자리는 ${seats.value.length}개예요. 줄·칸을 늘리거나 빈자리를 줄여 주세요.`; return; }
  if (r.error === 'FRONT_FULL') { msg.value = '앞자리에 앉힐 학생이 앞쪽 자리보다 많아요. 앞쪽 줄 수를 늘려 주세요.'; return; }
  const done = () => {
    stopTimers(); finish = null;
    map.value = r.map; hidden.value = []; rolling.value = false;
    if (r.left) warn.value = `떨어뜨릴 학생 중 ${r.left}쌍은 자리가 모자라 붙어 앉았어요. 자리를 눌러 직접 바꿔 주세요.`;
  };
  finish = done;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return done();
  rolling.value = true; hidden.value = [];
  const total = speed.value === 'fast' ? 1200 : speed.value === 'normal' ? 4000 : 2200;
  const t0 = performance.now();
  stopTimers();
  const frame = () => {
    const t = performance.now() - t0;
    if (t >= total) return speed.value === 'reveal' ? reveal() : done();
    map.value = arrange(opts(Math.random, 1)).map;
    const x = t / total;
    rollTimer = window.setTimeout(frame, 45 + 330 * x * x * x); // 처음엔 빠르게, 끝으로 갈수록 느리게
  };
  // 한 자리씩 공개: 결과를 물음표로 덮고 무작위 순서로 하나씩 연다 (고정한 자리는 처음부터 보임)
  const reveal = () => {
    map.value = r.map;
    const order = Object.keys(r.map).filter((s) => !locks.value[s]);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    hidden.value = [...order];
    const gap = Math.max(120, Math.min(400, 7000 / Math.max(1, order.length)));
    const step = () => {
      hidden.value = hidden.value.slice(1);
      if (!hidden.value.length) return done();
      rollTimer = window.setTimeout(step, hidden.value.length <= 3 ? gap * 2.5 : gap); // 마지막 세 자리는 더 천천히
    };
    rollTimer = window.setTimeout(step, 500);
  };
  frame();
}
function skip() { finish?.(); }
function clickSeat(s: string) {
  if (!has.value || rolling.value || off.value.includes(s)) return;
  if (picked.value === null) { picked.value = s; return; }
  if (picked.value !== s) {
    if (locks.value[picked.value] || locks.value[s]) { warn.value = '고정한 자리는 바꿀 수 없어요. 🔒를 눌러 고정을 풀어 주세요.'; picked.value = null; return; }
    map.value = swap(map.value, picked.value, s);
  }
  picked.value = null;
}
function toggleLock(s: string) {
  const l = { ...locks.value };
  if (l[s]) delete l[s]; else if (map.value[s]) l[s] = map.value[s];
  locks.value = l;
}
function resetAll() { map.value = {}; locks.value = {}; picked.value = null; msg.value = ''; warn.value = ''; }

// ── 이미지로 저장 ──
async function saveImage() {
  const W = 132, H = 62, G = 10, A = pair.value ? 26 : 0, P = 28, TOP = 70;
  const cs = showC.value, rs = showR.value;
  let w = P * 2; cs.forEach((c, k) => (w += W + (k ? G : 0) + (aisleBefore(c, k) ? A : 0)));
  const h = TOP + rs.length * (H + G) + P + (view.value === 'teacher' ? 0 : 0);
  const cv = document.createElement('canvas');
  const sc = 2; cv.width = w * sc; cv.height = h * sc;
  const g = cv.getContext('2d')!; g.scale(sc, sc);
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  const font = '"Pretendard", "Malgun Gothic", sans-serif';
  const desk = view.value === 'student' ? P : h - P - 36;
  const top0 = view.value === 'student' ? TOP : P;
  g.fillStyle = '#495057'; g.beginPath(); g.roundRect(w / 2 - 80, desk, 160, 34, 8); g.fill();
  g.fillStyle = '#fff'; g.font = `700 16px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('교탁', w / 2, desk + 17);
  rs.forEach((r, i) => {
    let x = P;
    cs.forEach((c, k) => {
      if (k) x += G; if (aisleBefore(c, k)) x += A;
      const s = sid(r, c), y = top0 + i * (H + G);
      if (off.value.includes(s)) { x += W; return; }
      g.fillStyle = map.value[s] ? '#fff4e6' : '#f8f9fa'; g.strokeStyle = '#ced4da'; g.lineWidth = 1.5;
      g.beginPath(); g.roundRect(x, y, W, H, 10); g.fill(); g.stroke();
      g.fillStyle = '#212529'; g.font = `700 20px ${font}`;
      g.fillText(map.value[s] ?? '', x + W / 2, y + H / 2, W - 12);
      x += W;
    });
  });
  cv.toBlob((b) => b && downloadBlob(b, '자리배치.png'), 'image/png');
}
function print() { window.print(); }
</script>

<template>
  <div>
    <div class="field">
      <label for="seat-names">학생 명단 <small class="muted">(한 줄에 한 명, 엑셀 열 복사 가능)</small></label>
      <textarea id="seat-names" v-model="namesText" rows="6" class="textarea" placeholder="김하나&#10;이두리&#10;박세나"></textarea>
      <div class="chips">
        <small class="muted" style="align-self: center">이름 대신 번호로:</small>
        <input v-model.number="count" type="number" min="1" max="144" inputmode="numeric" style="width: 80px" aria-label="학생 수" />
        <button type="button" class="chip" @click="fillNumbers">명 번호로 채우기</button>
      </div>
    </div>
  </div>

  <div class="row" style="margin-top: 10px">
    <div class="field"><label for="seat-rows">줄 (앞뒤)</label><input id="seat-rows" v-model.number="rows" type="number" min="1" max="12" inputmode="numeric" /></div>
    <div class="field"><label for="seat-cols">칸 (좌우)</label><input id="seat-cols" v-model.number="cols" type="number" min="1" max="12" inputmode="numeric" /></div>
  </div>
  <label class="check"><input v-model="pair" type="checkbox" /> 두 명씩 짝으로 앉기 (책상 두 개씩 붙이기)</label>
  <label class="check" style="margin-top: 8px"><input v-model="fillFront" type="checkbox" /> 앞줄부터 채우기 (남는 자리는 뒤쪽에)</label>
  <p class="muted" style="margin: 6px 0 0">학생 {{ names.length }}명 · 자리 {{ seats.length }}개<template v-if="off.length"> (빈자리 {{ off.length }}개 뺌)</template></p>

  <button type="button" class="btn-sub" style="margin-top: 10px" @click="optOpen = !optOpen">{{ optOpen ? '조건 닫기' : '⚙ 조건 넣기 (앞자리 학생·떨어뜨릴 학생)' }}</button>
  <div v-if="optOpen" class="opt">
    <div class="field">
      <label for="seat-front">앞자리에 앉힐 학생 <small class="muted">(시력·키 등, 한 줄에 한 명)</small></label>
      <textarea id="seat-front" v-model="frontText" rows="2" class="textarea" placeholder="이두리"></textarea>
      <div class="chips"><small class="muted" style="align-self: center">앞에서</small>
        <button v-for="n in [1, 2, 3]" :key="n" type="button" class="chip" :class="{ on: frontRows === n }" @click="frontRows = n">{{ n }}줄 안</button>
      </div>
    </div>
    <div class="field" style="margin-top: 10px">
      <label for="seat-apart">붙어 앉지 않게 할 학생 <small class="muted">(한 줄에 두 명 이상, 쉼표로)</small></label>
      <textarea id="seat-apart" v-model="apartText" rows="2" class="textarea" placeholder="김하나, 박세나"></textarea>
      <small class="muted">앞뒤·옆·대각선으로 붙지 않게 배치해요. 명단에 있는 이름만 적용돼요.</small>
    </div>
  </div>

  <div class="chips" style="margin-top: 14px">
    <small class="muted" style="align-self: center">섞는 방식:</small>
    <button v-for="[k, t] in SPEEDS" :key="k" type="button" class="chip" :class="{ on: speed === k }" :disabled="rolling" @click="speed = k">{{ t }}</button>
  </div>
  <div class="chips" style="margin-top: 10px">
    <button v-if="rolling" type="button" class="btn" style="width: auto; padding: 12px 26px" @click="skip">⏩ 바로 결과 보기</button>
    <button v-else type="button" class="btn" style="width: auto; padding: 12px 26px" @click="run">{{ has ? '🔀 다시 섞기' : '🔀 자리 배치하기' }}</button>
  </div>
  <p v-if="msg" class="error" role="alert">{{ msg }}</p>

  <div ref="chartEl" class="chart" :class="{ big }">
    <div class="vt chips" style="margin: 0 0 10px">
      <button type="button" class="chip" :class="{ on: view === 'student' }" @click="view = 'student'">학생 쪽에서 보기</button>
      <button type="button" class="chip" :class="{ on: view === 'teacher' }" @click="view = 'teacher'">교탁 쪽에서 보기</button>
      <template v-if="big">
        <button v-if="rolling" type="button" class="chip on" @click="skip">⏩ 바로 결과 보기</button>
        <button v-else type="button" class="chip on" @click="run">🔀 {{ has ? '다시 섞기' : '자리 배치하기' }}</button>
        <button type="button" class="chip close" @click="setBig(false)">✕ 닫기</button>
      </template>
      <button v-else type="button" class="chip" @click="setBig(true)">📺 크게 보기</button>
    </div>
    <div v-if="view === 'student'" class="desk">교탁</div>
    <div class="grid-wrap">
      <div class="grid" :style="{ gridTemplateColumns: gridCols, '--rows': rows, '--cols': cols }">
        <template v-for="r in showR" :key="r">
          <template v-for="(c, k) in showC" :key="`${r}-${c}`">
            <div v-if="aisleBefore(c, k)" class="aisle"></div>
            <button
              type="button" class="seat"
              :class="{ off: off.includes(sid(r, c)), name: !!map[sid(r, c)], roll: rolling && !hidden.length && !locks[sid(r, c)], q: hidden.includes(sid(r, c)), pick: picked === sid(r, c), lock: !!locks[sid(r, c)] }"
              :aria-label="off.includes(sid(r, c)) ? `${r + 1}줄 ${c + 1}칸 빈자리` : `${r + 1}줄 ${c + 1}칸 ${map[sid(r, c)] ?? '비어 있음'}`"
              @click="clickSeat(sid(r, c))"
            >
              <span class="nm">{{ off.includes(sid(r, c)) ? '' : hidden.includes(sid(r, c)) ? '?' : map[sid(r, c)] ?? '' }}</span>
              <template v-if="!rolling">
                <span v-if="off.includes(sid(r, c))" class="add" role="button" :aria-label="`${r + 1}줄 ${c + 1}칸 자리 되살리기`" title="자리 되살리기" @click.stop="toggleOff(sid(r, c))">＋</span>
                <span v-else class="xo" role="button" :aria-label="`${r + 1}줄 ${c + 1}칸 빈자리로 빼기`" title="이 자리 빼기 (빈자리)" @click.stop="toggleOff(sid(r, c))">✕</span>
              </template>
              <span v-if="has && map[sid(r, c)] && !rolling" class="lk" role="button" :aria-label="locks[sid(r, c)] ? '고정 풀기' : '이 자리에 고정'" :title="locks[sid(r, c)] ? '고정 풀기' : '이 자리에 고정'" @click.stop="toggleLock(sid(r, c))">{{ locks[sid(r, c)] ? '🔒' : '🔓' }}</span>
            </button>
          </template>
        </template>
      </div>
    </div>
    <div v-if="view === 'teacher'" class="desk">교탁</div>
  </div>

  <p v-if="warn" class="notice" role="status">{{ warn }}</p>
  <template v-if="has && !rolling">
    <p class="muted" style="margin: 8px 0 0">두 자리를 차례로 누르면 서로 바뀌어요. 🔓를 누르면 그 학생을 그 자리에 고정하고, 다시 섞어도 그대로 있어요.</p>
    <div class="chips" style="margin-top: 10px">
      <button type="button" class="btn-sub" @click="saveImage">🖼 이미지로 저장</button>
      <button type="button" class="btn-sub" @click="print">🖨 인쇄</button>
      <button type="button" class="btn-sub" @click="resetAll">배치 지우기</button>
    </div>
  </template>
</template>

<style scoped>
.opt { margin-top: 10px; padding: 12px; border-radius: 14px; background: #f8f9fa; }
.chart { margin-top: 16px; padding: 14px; border: 1px solid var(--line); border-radius: 16px; background: #fff; }
.desk { width: 140px; margin: 0 auto 12px; padding: 6px 0; border-radius: 8px; background: #495057; color: #fff; text-align: center; font-weight: 700; }
.chart > .desk:last-child { margin: 12px auto 0; }
.grid-wrap { overflow-x: auto; }
.grid { display: grid; gap: 8px; min-width: min-content; }
.aisle { width: 18px; }
.seat { position: relative; min-height: 52px; padding: 6px 4px; border: 1.5px solid #ced4da; border-radius: 10px; background: #f8f9fa; font: inherit; font-weight: 700; color: var(--text); cursor: pointer; word-break: keep-all; line-height: 1.2; }
.seat.name { background: #fff4e6; }
.seat.pick { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(232, 89, 12, .25); }
.seat.lock { border-color: #868e96; }
.seat.off { background: transparent; border-style: dashed; border-color: #dee2e6; cursor: default; }
.xo { position: absolute; top: 0; left: 0; font-size: .8rem; color: #868e96; cursor: pointer; padding: 4px 8px 8px 6px; line-height: 1; } /* 글자는 작게, 누르는 자리는 넓게 */
.xo:hover { color: #c92a2a; }
.add { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #adb5bd; font-size: 1.2rem; cursor: pointer; }
.add:hover { color: var(--accent); }
.nm { display: block; font-size: clamp(.8rem, 2.6vw, 1rem); }
.lk { position: absolute; top: 0; right: 0; font-size: .75rem; opacity: .6; cursor: pointer; padding: 4px 6px 8px 8px; line-height: 1; }
.seat.lock .lk { opacity: 1; }
.seat.roll .nm { filter: blur(.4px); opacity: .75; }
.seat.roll { animation: jig .18s infinite alternate; }
.seat.q { background: #495057; border-color: #495057; color: #fff; }
.seat.q .nm { font-size: 1.3rem; }
.seat.name:not(.q):not(.roll) .nm { animation: pop .35s ease-out; }
@keyframes jig { from { transform: translateY(-1px) rotate(-1deg); } to { transform: translateY(1px) rotate(1deg); } }
@keyframes pop { from { transform: scale(1.35); color: var(--accent); } to { transform: none; } }
@media (prefers-reduced-motion: reduce) { .seat.roll, .seat .nm { animation: none !important; } }
.btn-sub.on { border-color: var(--accent); color: var(--accent); }
/* 크게 보기: 화면 전체를 자리표로, 글자는 화면과 칸 수에 맞춰 키움 */
.chart.big { position: fixed; inset: 0; z-index: 1000; margin: 0; border: 0; border-radius: 0; padding: 2vh 2vw; display: flex; flex-direction: column; background: #fff; }
.chart.big .vt { justify-content: center; }
.chart.big .desk { width: min(30vw, 320px); font-size: clamp(1rem, 2.6vh, 2rem); padding: .6vh 0; margin-bottom: 1.6vh; }
.chart.big > .desk:last-child { margin: 1.6vh auto 0; }
.chart.big .grid-wrap { flex: 1; min-height: 0; overflow: hidden; }
.chart.big .grid { height: 100%; grid-template-rows: repeat(var(--rows), 1fr); gap: 1.2vh 1vw; }
.chart.big .aisle { width: auto; }
.chart.big .seat { min-height: 0; min-width: 0; padding: 2px; overflow: hidden; border-width: 2px; border-radius: 14px; }
.chart.big .nm { font-size: min(calc(88vw / var(--cols) * .2), calc(70vh / var(--rows) * .34)); }
.chart.big .xo, .chart.big .lk, .chart.big .add { display: none; }
.chart.big .seat.q .nm { font-size: min(calc(88vw / var(--cols) * .26), calc(70vh / var(--rows) * .45)); }
.chip.close { margin-left: auto; }
.chart:fullscreen { background: #fff; }
@media print {
  :global(body *) { visibility: hidden; }
  .chart, .chart * { visibility: visible; }
  .chart { position: absolute; left: 0; top: 0; width: 100%; border: 0; }
  .vt, .lk { display: none !important; }
}
</style>
