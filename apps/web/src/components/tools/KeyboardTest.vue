<script setup lang="ts">
// 키보드 입력 테스트 UI. 누른 키는 화면에 표시만 하고 저장·전송하지 않는다. 배열·판정은 src/lib/inputTest.js
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { KEY_ROWS, NAV_ROWS, NUMPAD_ROWS, ALL_KEYS, keyId, isChatter, CHATTER_MS } from '../../lib/inputTest.js';

const tested = ref(new Set<string>());
const down = ref(new Set<string>());
const last = ref<{ key: string; code: string } | null>(null);
const chatter = ref<{ id: string; gap: number }[]>([]);
const showPad = ref(true);
const lastUp = new Map<string, number>();

const total = computed(() => (showPad.value ? ALL_KEYS.length : ALL_KEYS.length - NUMPAD_ROWS.flat().filter((k) => k[0]).length));
const doneCount = computed(() => [...tested.value].filter((c) => ALL_KEYS.includes(c) && (showPad.value || !c.startsWith('Numpad') && c !== 'NumLock')).length);
const labelOf = (id: string) => [...KEY_ROWS, ...NAV_ROWS, ...NUMPAD_ROWS].flat().find((k) => k[0] === id)?.[1] ?? id;

const editable = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

function onDown(e: KeyboardEvent) {
  if (editable(e.target)) return;
  e.preventDefault(); // 스페이스 스크롤·Tab 이동·F5 새로 고침 등을 막고 테스트에만 쓴다
  const id = keyId(e);
  if (!id) return;
  last.value = { key: e.key === ' ' ? 'Space' : e.key, code: e.code || '(없음)' };
  if (!e.repeat) {
    const up = lastUp.get(id);
    const gap = up === undefined ? -1 : performance.now() - up;
    if (isChatter(gap, CHATTER_MS.key)) chatter.value = [{ id, gap }, ...chatter.value].slice(0, 20);
  }
  tested.value = new Set(tested.value).add(id);
  down.value = new Set(down.value).add(id);
}
function onUp(e: KeyboardEvent) {
  if (editable(e.target)) return;
  const id = keyId(e);
  if (!id) return;
  e.preventDefault();
  lastUp.set(id, performance.now());
  tested.value = new Set(tested.value).add(id); // PrintScreen처럼 뗄 때만 신호가 오는 키
  const d = new Set(down.value); d.delete(id); down.value = d;
}
// 창을 벗어나면 눌린 상태가 남지 않게
const onBlur = () => (down.value = new Set());

function reset() {
  tested.value = new Set(); down.value = new Set(); chatter.value = []; last.value = null; lastUp.clear();
}

onMounted(() => { window.addEventListener('keydown', onDown); window.addEventListener('keyup', onUp); window.addEventListener('blur', onBlur); });
onBeforeUnmount(() => { window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); window.removeEventListener('blur', onBlur); });
</script>

<template>
  <div class="result" aria-live="polite" style="margin-top: 0">
    <div class="sub">누른 키 {{ doneCount }} / {{ total }}개</div>
    <div class="big" style="font-size: 1.4rem">{{ last ? `${last.key}` : '아무 키나 눌러 보세요' }}</div>
    <p class="muted" style="margin: 4px 0 0">{{ last ? `키 위치: ${last.code}` : '누른 키는 초록색으로 바뀌어요. 지금 누르고 있는 키는 진하게 보여요.' }}</p>
  </div>
  <p v-if="chatter.length" class="error" role="alert" style="margin-top: 10px">
    한 번 눌렀는데 두 번 입력된 것 같은 키가 있어요: <b>{{ [...new Set(chatter.map((c) => labelOf(c.id)))].join(', ') }}</b>
    (떼고 {{ Math.round(chatter[0].gap) }}ms 만에 다시 눌림)
  </p>

  <div class="kb-wrap">
    <div class="kb">
      <div class="kb-main">
        <div v-for="(row, ri) in KEY_ROWS" :key="'m' + ri" class="kb-row" :class="{ fn: ri === 0 }">
          <span v-for="([c, l, w], i) in row" :key="i" class="k" :class="{ gap: !c, ok: tested.has(c), down: down.has(c) }" :style="{ flexGrow: w, flexBasis: 0 }">{{ l }}</span>
        </div>
      </div>
      <div class="kb-nav">
        <div v-for="(row, ri) in NAV_ROWS" :key="'n' + ri" class="kb-row" :class="{ fn: ri === 0, sp: ri === 3 }">
          <span v-for="([c, l], i) in row" :key="i" class="k" :class="{ gap: !c, ok: tested.has(c), down: down.has(c) }">{{ l }}</span>
        </div>
      </div>
      <div v-if="showPad" class="kb-pad">
        <div class="kb-row fn"><span class="k gap"></span></div>
        <div v-for="(row, ri) in NUMPAD_ROWS" :key="'p' + ri" class="kb-row">
          <span v-for="([c, l, w], i) in row" :key="i" class="k" :class="{ gap: !c, ok: tested.has(c), down: down.has(c) }" :style="{ flexGrow: w, flexBasis: 0 }">{{ l }}</span>
        </div>
      </div>
    </div>
  </div>

  <div class="chips" style="margin-top: 12px">
    <label class="check" style="margin: 0"><input v-model="showPad" type="checkbox" /> 숫자 키패드 보기</label>
    <button type="button" class="btn-sub" style="margin-left: auto" @click="reset">처음부터 다시</button>
  </div>
  <p class="muted" style="margin: 8px 0 0">Fn 키, 밝기·음량 같은 특수 키는 키보드 안에서 처리돼서 브라우저에 신호가 오지 않을 수 있어요.</p>
</template>

<style scoped>
/* 키보드 그림은 본문 폭보다 넓게 (화면이 넓으면 최대 1060px, 좁으면 안에서 가로 스크롤) */
.kb-wrap { overflow-x: auto; margin-top: 14px; padding-bottom: 4px; width: min(1060px, calc(100vw - 48px)); position: relative; left: 50%; transform: translateX(-50%); }
.kb { display: flex; gap: 14px; min-width: 860px; font-size: .74rem; }
.kb-main { flex: 15; }
.kb-nav { flex: 3; }
.kb-pad { flex: 4; }
.kb-row { display: flex; gap: 4px; margin-bottom: 4px; }
.kb-row.fn { margin-bottom: 12px; }
.kb-nav .kb-row.sp { margin-top: 32px; }
.k { flex: 1 1 0; height: 38px; display: flex; align-items: center; justify-content: center; border: 1px solid var(--line); border-radius: 7px; background: #fff; color: var(--text-soft); white-space: nowrap; overflow: hidden; user-select: none; }
.k.gap { visibility: hidden; }
.k.ok { background: #d3f9d8; border-color: #8ce99a; color: #2b8a3e; font-weight: 700; }
.k.down { background: #2f9e44; border-color: #2f9e44; color: #fff; }
</style>
