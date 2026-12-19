<script setup lang="ts">
// 한영 오타 변환·초성 추출 UI. 로직은 src/lib/hanEng.js. 입력한 글은 저장·전송하지 않는다.
import { ref, computed } from 'vue';
import { convert, choseong } from '../../lib/hanEng.js';

type Tab = 'typo' | 'cho';
const tab = ref<Tab>('typo');
const text = ref('');
const mode = ref<'auto' | 'e2k' | 'k2e'>('auto');
const copied = ref(false);

const MODES = [['auto', '자동'], ['e2k', '영타 → 한글'], ['k2e', '한글 → 영타']] as const;
const EXAMPLES: Record<Tab, string[]> = {
  typo: ['dkssudgktpdy', 'rkatkgkqslek', 'ㅗ디ㅣㅐ ㅈㅐ깅', 'ㅑ ㅣㅐㅍㄷ ㅛㅐㅕ'],
  cho: ['안녕하세요', '뚝딱 생활 도구', '오늘 점심 뭐 먹지'],
};

const result = computed(() => (tab.value === 'cho' ? { mode: null, text: choseong(text.value) } : convert(text.value, mode.value)));
const out = computed(() => (text.value ? result.value.text : ''));
const dirLabel = computed(() => (result.value.mode === 'e2k' ? '영타 → 한글로 바꿨어요' : result.value.mode === 'k2e' ? '한글 → 영타로 바꿨어요' : ''));

async function copy() {
  if (!out.value) return;
  try { await navigator.clipboard.writeText(out.value); copied.value = true; setTimeout(() => (copied.value = false), 1500); } catch { /* 복사 못 하면 직접 선택 */ }
}
function setTab(t: Tab) { tab.value = t; copied.value = false; }
</script>

<template>
  <div class="tabs" role="tablist">
    <button type="button" role="tab" :aria-selected="tab === 'typo'" @click="setTab('typo')">한영 오타 복구</button>
    <button type="button" role="tab" :aria-selected="tab === 'cho'" @click="setTab('cho')">초성 추출</button>
  </div>

  <div class="field">
    <label for="he-in">{{ tab === 'typo' ? '잘못 친 글' : '한글 문장' }}</label>
    <textarea id="he-in" v-model="text" rows="4" class="textarea" :placeholder="tab === 'typo' ? '예: dkssudgktpdy (한/영 키를 안 누르고 친 글)' : '예: 안녕하세요'" autocomplete="off" spellcheck="false"></textarea>
  </div>
  <div class="chips">
    <template v-if="tab === 'typo'">
      <button v-for="[k, l] in MODES" :key="k" type="button" class="chip" :class="{ on: mode === k }" @click="mode = k">{{ l }}</button>
      <span style="width: 8px"></span>
    </template>
    <small class="muted" style="align-self: center">예시:</small>
    <button v-for="ex in EXAMPLES[tab]" :key="ex" type="button" class="chip" @click="text = ex">{{ ex }}</button>
  </div>

  <div v-if="out" class="result" aria-live="polite">
    <div class="sub">{{ tab === 'cho' ? '초성' : dirLabel || '바꾼 글' }}</div>
    <div class="big he-out">{{ out }}</div>
    <div class="chips" style="margin-top: 10px">
      <button type="button" class="btn-sub" @click="copy">{{ copied ? '복사됐어요' : '복사하기' }}</button>
      <button type="button" class="btn-sub" @click="text = ''">지우기</button>
    </div>
  </div>
  <p class="muted" style="margin: 10px 0 0">
    {{ tab === 'typo' ? '두벌식 자판 기준이에요. 영문자 사이의 숫자·기호·띄어쓰기는 그대로 둬요.' : '한글이 아닌 글자와 띄어쓰기는 그대로 둬요.' }}
  </p>
</template>

<style scoped>
.he-out { font-size: 1.35rem; line-height: 1.5; white-space: pre-wrap; word-break: break-all; }
</style>
