<script setup lang="ts">
// 텍스트 정리기 UI. 로직은 src/lib/textClean.js. 입력한 글은 저장·전송하지 않는다.
import { ref, computed } from 'vue';
import { clean, stats } from '../../lib/textClean.js';

const text = ref('');
const join = ref<'' | 'para' | 'all'>('para');
const spaces = ref(true);
const blank = ref<'' | 'one' | 'all'>('one');
const dedupe = ref(false);
const sort = ref<'' | 'asc' | 'desc'>('');
const copied = ref(false);

const result = computed(() => clean(text.value, { join: join.value, spaces: spaces.value, blank: blank.value, dedupe: dedupe.value, sort: sort.value }));
const before = computed(() => stats(text.value));
const after = computed(() => stats(result.value.text));
const fmt = (n: number) => n.toLocaleString('ko-KR');

/** 자주 쓰는 조합 */
const PRESETS = [
  { label: 'PDF 복사한 글', set: () => { join.value = 'para'; spaces.value = true; blank.value = 'one'; dedupe.value = false; sort.value = ''; } },
  { label: '한 줄로 합치기', set: () => { join.value = 'all'; spaces.value = true; blank.value = ''; dedupe.value = false; sort.value = ''; } },
  { label: '목록 정리 (중복 지우고 정렬)', set: () => { join.value = ''; spaces.value = true; blank.value = 'all'; dedupe.value = true; sort.value = 'asc'; } },
];

async function copy() {
  try { await navigator.clipboard.writeText(result.value.text); copied.value = true; setTimeout(() => (copied.value = false), 1500); } catch { /* 직접 선택해서 복사 */ }
}
const SAMPLE = '이 도구는 PDF나 웹페이지에서 복사한\n글처럼 줄이 중간에 끊긴 문장을\n자연스럽게    이어 줘요.\n\n\n\n문단 사이의 빈 줄은   그대로\n남겨 둬요.';
</script>

<template>
  <div class="field">
    <label for="tc-in">정리할 글 <small class="muted">({{ fmt(before.lines) }}줄 · {{ fmt(before.chars) }}자)</small></label>
    <textarea id="tc-in" v-model="text" rows="8" class="textarea" placeholder="PDF·웹페이지에서 복사한 글이나 목록을 붙여 넣으세요." spellcheck="false"></textarea>
  </div>
  <div class="chips">
    <small class="muted" style="align-self: center">빠른 설정:</small>
    <button v-for="p in PRESETS" :key="p.label" type="button" class="chip" @click="p.set()">{{ p.label }}</button>
    <button v-if="!text" type="button" class="chip" @click="text = SAMPLE">예시 글 넣기</button>
  </div>

  <div class="opts">
    <div class="field">
      <label>줄바꿈</label>
      <div class="chips" style="margin-top: 0">
        <button v-for="[k, l] in [['', '그대로'], ['para', '문단 안만 합치기'], ['all', '모두 합치기']]" :key="k" type="button" class="chip" :class="{ on: join === k }" @click="join = k as any">{{ l }}</button>
      </div>
    </div>
    <div class="field">
      <label>빈 줄</label>
      <div class="chips" style="margin-top: 0">
        <button v-for="[k, l] in [['', '그대로'], ['one', '한 줄만 남기기'], ['all', '모두 지우기']]" :key="k" type="button" class="chip" :class="{ on: blank === k }" @click="blank = k as any">{{ l }}</button>
      </div>
    </div>
    <div class="field">
      <label>정렬</label>
      <div class="chips" style="margin-top: 0">
        <button v-for="[k, l] in [['', '안 함'], ['asc', '가나다순'], ['desc', '역순']]" :key="k" type="button" class="chip" :class="{ on: sort === k }" @click="sort = k as any">{{ l }}</button>
      </div>
    </div>
    <div class="field">
      <label>그 밖에</label>
      <label class="check" style="margin: 0"><input v-model="spaces" type="checkbox" /> 여러 칸 띄어쓰기·줄 앞뒤 공백 정리</label>
      <label class="check" style="margin: 4px 0 0"><input v-model="dedupe" type="checkbox" /> 똑같은 줄 지우기</label>
    </div>
  </div>

  <div v-if="text" class="result" aria-live="polite">
    <div class="sub">
      정리한 글 · {{ fmt(after.lines) }}줄 · {{ fmt(after.chars) }}자
      <template v-if="dedupe && result.removed"> · 똑같은 줄 {{ fmt(result.removed) }}개 지움</template>
    </div>
    <textarea class="textarea tc-out" :value="result.text" rows="8" readonly aria-label="정리한 글"></textarea>
    <div class="chips" style="margin-top: 10px">
      <button type="button" class="btn" style="width: auto; padding-left: 22px; padding-right: 22px" @click="copy">{{ copied ? '복사됐어요' : '정리한 글 복사' }}</button>
      <button type="button" class="btn-sub" @click="text = result.text">이 결과를 다시 정리하기</button>
      <button type="button" class="btn-sub" @click="text = ''">지우기</button>
    </div>
  </div>
</template>

<style scoped>
.opts { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 16px; margin-top: 14px; }
@media (max-width: 560px) { .opts { grid-template-columns: 1fr; } }
.tc-out { margin-top: 8px; background: #fff; }
</style>
