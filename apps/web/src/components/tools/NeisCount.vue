<script setup lang="ts">
// 나이스(생활기록부) 바이트 계산 UI. 로직은 src/lib/neis.js. 항목별 제한은 해마다 바뀌어서 선생님이 직접 넣는다.
// 입력한 글은 저장하지도, 보내지도 않는다 (제한값만 이 기기에 기억).
import { ref, computed, watch, onMounted } from 'vue';
import { neisBytes, cutToBytes, bytesForHangul, hangulForBytes, unusualChars, tidy, enterCount, splitEntries, checkEntries } from '../../lib/neis.js';
import { countText } from '../../lib/charCount.js';

const KEY = 'ttukttak:neis';
const text = ref('');
const limitIn = ref<number | ''>('');
const unit = ref<'char' | 'byte'>('char'); // 제한을 한글 글자 수로 넣을지, 바이트로 넣을지
const loaded = ref(false);
const mode = ref<'one' | 'many'>('one'); // 한 명씩 / 여러 명 한꺼번에
const boxes = ref<string[]>(['', '', '']); // 학생마다 입력 칸 하나
const bulk = ref(''); // 한꺼번에 붙여 넣기 (칸으로 나눠 넣음)
const bulkOpen = ref(false);
const split = ref<'blank' | 'line'>('line');
const onlyOver = ref(false);
const PH_BLANK = ['첫째 학생 글', '', '둘째 학생 글', '', '셋째 학생 글'].join('\n');
const PH_LINE = ['엑셀에서 세특 열을 복사해 붙여 넣으세요.', '한 칸이 한 명이에요.'].join('\n');
const PRESETS = [300, 500, 700, 1000]; // 숫자만 (항목 이름과 짝짓지 않음)

onMounted(() => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s?.limit) limitIn.value = s.limit;
    if (s?.unit === 'byte' || s?.unit === 'char') unit.value = s.unit;
  } catch { /* 저장 불가 */ }
  loaded.value = true;
});
watch([limitIn, unit], () => { if (loaded.value) try { localStorage.setItem(KEY, JSON.stringify({ limit: limitIn.value, unit: unit.value })); } catch { /* 저장 불가 */ } });

const bytes = computed(() => neisBytes(text.value));
const c = computed(() => countText(text.value));
const enters = computed(() => enterCount(text.value));
const limit = computed(() => { const n = Number(limitIn.value); return n > 0 ? (unit.value === 'char' ? bytesForHangul(n) : Math.floor(n)) : 0; });
const over = computed(() => (limit.value ? bytes.value - limit.value : 0));
const pct = computed(() => (limit.value ? Math.min(100, (bytes.value / limit.value) * 100) : 0));
const odd = computed(() => unusualChars(text.value).slice(0, 8));
const fmt = (n: number) => n.toLocaleString('ko-KR');
const rows = computed(() => checkEntries(boxes.value, limit.value));
const filled = computed(() => rows.value.filter((r) => r.text.trim()).length);
const overRows = computed(() => rows.value.filter((r) => r.over > 0));
const shownRows = computed(() => (onlyOver.value ? overRows.value : rows.value));
const bulkCount = computed(() => splitEntries(bulk.value, split.value).length);
function addBox() { boxes.value.push(''); }
function removeBox(i: number) { boxes.value.splice(i, 1); if (!boxes.value.length) boxes.value.push(''); }
function cutBox(i: number) { boxes.value[i] = cutToBytes(boxes.value[i], limit.value); }
function tidyBox(i: number) { boxes.value[i] = tidy(boxes.value[i]); }
function clearAll() { boxes.value = ['', '', '']; onlyOver.value = false; }
/** 붙여 넣은 글을 나눠서 빈 칸부터 채우고, 모자라면 칸을 늘린다 */
function distribute() {
  const parts = splitEntries(bulk.value, split.value);
  if (!parts.length) return;
  boxes.value = [...boxes.value.filter((b) => b.trim()), ...parts];
  bulk.value = ''; bulkOpen.value = false;
}
function cut() { text.value = cutToBytes(text.value, limit.value); }
function clean() { text.value = tidy(text.value); }
</script>

<template>
  <div class="chips" role="tablist" style="margin: 0 0 12px">
    <button type="button" class="chip" role="tab" :aria-selected="mode === 'one'" :class="{ on: mode === 'one' }" @click="mode = 'one'">한 명씩</button>
    <button type="button" class="chip" role="tab" :aria-selected="mode === 'many'" :class="{ on: mode === 'many' }" @click="mode = 'many'">여러 명 한꺼번에</button>
  </div>

  <template v-if="mode === 'one'">
  <div class="field">
    <label for="neis-txt">생활기록부에 넣을 글</label>
    <textarea id="neis-txt" v-model="text" rows="9" class="textarea" placeholder="한글 문서 등에서 쓴 글을 붙여 넣으세요."></textarea>
  </div>

  <div class="result" aria-live="polite">
    <div class="sub">나이스 기준 바이트</div>
    <div class="big" :class="{ bad: over > 0 }">{{ fmt(bytes) }}<small v-if="limit" class="of"> / {{ fmt(limit) }} 바이트</small><small v-else class="of"> 바이트</small></div>
    <template v-if="limit">
      <div class="progress" style="height: 8px; margin-top: 8px"><div :style="{ width: pct + '%', background: over > 0 ? '#c92a2a' : undefined }"></div></div>
      <p class="sub" style="margin: 6px 0 0">
        <b v-if="over > 0" class="bad">{{ fmt(over) }}바이트 초과</b>
        <template v-else>{{ fmt(-over) }}바이트 남음 (한글 약 {{ fmt(hangulForBytes(-over)) }}자)</template>
      </p>
      <button v-if="over > 0" type="button" class="btn-sub" style="margin-top: 10px" @click="cut">제한에 맞게 끝부분 자르기</button>
    </template>
  </div>

  <div class="stat-grid">
    <div class="stat"><small>글자 (공백 포함)</small><b>{{ fmt(c.chars) }}</b></div>
    <div class="stat"><small>글자 (공백 제외)</small><b>{{ fmt(c.charsNoSpace) }}</b></div>
    <div class="stat"><small>줄바꿈(엔터)</small><b>{{ fmt(enters) }}</b></div>
    <div class="stat"><small>한글로 치면</small><b>{{ fmt(hangulForBytes(bytes)) }}자</b></div>
  </div>

  </template>

  <template v-else>
    <div class="result" aria-live="polite" style="margin-top: 0">
      <div class="sub">학생별 확인<template v-if="limit"> · 제한 {{ fmt(limit) }}바이트</template></div>
      <div class="big">{{ filled }}명<small v-if="limit && filled" class="of"> 중 </small><small v-if="limit && filled" :class="overRows.length ? 'bad' : 'okc'" style="font-size: 1.1rem; font-weight: 700">{{ overRows.length ? `${overRows.length}명 초과` : '모두 제한 안' }}</small></div>
      <p v-if="!limit" class="sub" style="margin: 6px 0 0">아래 '입력 제한'에 값을 넣으면 칸마다 남은 바이트와 초과분을 보여 줘요.</p>
    </div>

    <div class="chips" style="margin-top: 10px">
      <button type="button" class="btn-sub" @click="bulkOpen = !bulkOpen">{{ bulkOpen ? '붙여 넣기 닫기' : '📋 엑셀·한글 문서에서 한꺼번에 붙여 넣기' }}</button>
      <label v-if="limit && overRows.length" class="check" style="margin: 0 0 0 4px"><input v-model="onlyOver" type="checkbox" /> 초과한 칸만 보기</label>
    </div>
    <div v-if="bulkOpen" class="bulk">
      <div class="chips" style="margin-top: 0">
        <small class="muted" style="align-self: center">나누는 기준:</small>
        <button type="button" class="chip" :class="{ on: split === 'line' }" @click="split = 'line'">엑셀 열 (한 칸에 한 명)</button>
        <button type="button" class="chip" :class="{ on: split === 'blank' }" @click="split = 'blank'">빈 줄로 구분</button>
      </div>
      <textarea v-model="bulk" rows="6" class="textarea" style="margin-top: 8px" :placeholder="split === 'blank' ? PH_BLANK : PH_LINE" aria-label="한꺼번에 붙여 넣기"></textarea>
      <button type="button" class="btn" style="margin-top: 8px" :disabled="!bulkCount" @click="distribute">{{ bulkCount ? `${bulkCount}명으로 나눠서 칸에 넣기` : '글을 붙여 넣어 주세요' }}</button>
    </div>

    <div class="boxes">
      <div v-for="r in shownRows" :key="r.no" class="box" :class="{ bad: r.over > 0 }">
        <div class="box-h">
          <label :for="`neis-b${r.no}`"><b>{{ r.no }}번</b></label>
          <span class="num">{{ fmt(r.bytes) }}<template v-if="limit"> / {{ fmt(limit) }}</template> 바이트</span>
          <span v-if="limit && r.text.trim()" class="st">{{ r.over > 0 ? `${fmt(r.over)} 초과` : `${fmt(-r.over)} 남음` }}</span>
          <button type="button" class="x" :aria-label="`${r.no}번 칸 삭제`" @click="removeBox(r.no - 1)">✕</button>
        </div>
        <textarea :id="`neis-b${r.no}`" v-model="boxes[r.no - 1]" rows="4" class="textarea" :placeholder="`${r.no}번 학생 글`"></textarea>
        <div v-if="r.text.trim()" class="box-a">
          <button v-if="r.over > 0" type="button" class="btn-sub sm" @click="cutBox(r.no - 1)">제한에 맞게 끝부분 자르기</button>
          <button type="button" class="btn-sub sm" @click="tidyBox(r.no - 1)">띄어쓰기 정리</button>
        </div>
      </div>
    </div>
    <div class="chips" style="margin-top: 10px">
      <button type="button" class="btn-sub" @click="addBox">+ 칸 추가</button>
      <button type="button" class="btn-sub" @click="clearAll">모두 지우기</button>
    </div>
  </template>

  <div class="field" style="margin-top: 16px">
    <label for="neis-limit">입력 제한 <small class="muted">(기재요령에서 확인한 값)</small></label>
    <div class="lim">
      <input id="neis-limit" v-model.number="limitIn" type="number" min="1" inputmode="numeric" :placeholder="unit === 'char' ? '예: 500' : '예: 1500'" />
      <div class="chips" style="margin-top: 0">
        <button type="button" class="chip" :class="{ on: unit === 'char' }" @click="unit = 'char'">한글 글자 수</button>
        <button type="button" class="chip" :class="{ on: unit === 'byte' }" @click="unit = 'byte'">바이트</button>
      </div>
    </div>
    <div class="chips">
      <button v-for="n in PRESETS" :key="n" type="button" class="chip" :class="{ on: unit === 'char' && limitIn === n }" @click="unit = 'char'; limitIn = n">{{ fmt(n) }}자 ({{ fmt(n * 3) }}B)</button>
    </div>
    <small class="muted">'500자'처럼 글자 수로 정해진 항목은 한글 기준이라 바이트로는 3배예요.</small>
  </div>

  <div v-if="mode === 'one' && odd.length" class="notice">
    한글·영문과 바이트 수가 다른 글자가 있어요:
    <span v-for="o in odd" :key="o.ch" class="odd">{{ o.ch }} <small>{{ o.bytes }}B×{{ o.count }}</small></span>
    <br /><small>가운뎃점(·)은 2바이트, 이모지는 4바이트로 세요. 나이스에서 입력되지 않는 글자가 있을 수 있으니 입력 화면에서 확인하세요.</small>
  </div>

  <div v-if="mode === 'one'" style="display: flex; gap: 8px; margin-top: 14px; flex-wrap: wrap">
    <button type="button" class="btn-sub" @click="clean">띄어쓰기·줄바꿈 정리</button>
    <button type="button" class="btn-sub" @click="text = ''">지우기</button>
  </div>
</template>

<style scoped>
.of { font-size: 1rem; font-weight: 600; color: var(--muted); }
.bad { color: #c92a2a; }
.lim { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.lim input { flex: 1 1 140px; min-width: 0; }
.okc { color: #2b8a3e; }
.bulk { margin-top: 10px; padding: 12px; border-radius: 14px; background: #f8f9fa; }
.boxes { display: grid; gap: 10px; margin-top: 12px; }
.box { padding: 10px 12px 12px; border: 1px solid var(--line); border-radius: 14px; }
.box.bad { border-color: #ffa8a8; background: #fff5f5; }
.box-h { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; font-size: .95rem; }
.box-h .num { color: var(--text-soft); font-variant-numeric: tabular-nums; }
.box-h .st { font-weight: 700; color: #2b8a3e; }
.box.bad .st, .box.bad .num { color: #c92a2a; }
.box-h .x { margin-left: auto; border: 0; background: none; color: var(--muted); cursor: pointer; font-size: 1rem; padding: 2px 6px; }
.box .textarea { min-height: 0; }
.box-a { display: flex; gap: 6px; margin-top: 6px; flex-wrap: wrap; }
.btn-sub.sm { padding: 4px 10px; font-size: .85rem; }
.odd { display: inline-block; margin: 2px 6px 2px 0; padding: 1px 8px; border-radius: 8px; background: #fff; border: 1px solid var(--line); }
</style>
