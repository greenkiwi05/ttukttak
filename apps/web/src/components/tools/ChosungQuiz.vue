<script setup lang="ts">
// 초성 퀴즈 만들기 UI. 로직은 src/lib/games.js (초성은 src/lib/hanEng.js). 입력한 문제는 저장·전송하지 않는다.
import { ref, computed, onBeforeUnmount } from 'vue';
import { QUIZ_SETS, parseQuiz, isCorrect, shuffle } from '../../lib/games.js';

const TIMES = [0, 10, 20, 30];
const text = ref(QUIZ_SETS['음식'].join('\n'));
const mix = ref(true);
const seconds = ref(20);
const stage = ref<'edit' | 'play' | 'end'>('edit');
const list = ref<ReturnType<typeof parseQuiz>>([]);
const i = ref(0);
const reveal = ref(false);
const showHint = ref(false);
const guess = ref('');
const score = ref(0);
const feedback = ref<'' | 'ok' | 'no'>('');
const left = ref(0);
let timer = 0;

const parsed = computed(() => parseQuiz(text.value));
const cur = computed(() => list.value[i.value]);

function startTimer() {
  clearInterval(timer);
  left.value = seconds.value;
  if (!seconds.value) return;
  timer = window.setInterval(() => { left.value--; if (left.value <= 0) { clearInterval(timer); reveal.value = true; } }, 1000);
}
function begin() {
  if (!parsed.value.length) return;
  list.value = mix.value ? shuffle(parsed.value) : parsed.value;
  i.value = 0; score.value = 0;
  stage.value = 'play';
  resetQ();
}
function resetQ() { reveal.value = false; showHint.value = false; guess.value = ''; feedback.value = ''; startTimer(); }
function check() {
  if (!cur.value || reveal.value) return;
  if (isCorrect(guess.value, cur.value.answer)) { score.value++; feedback.value = 'ok'; reveal.value = true; clearInterval(timer); }
  else feedback.value = 'no';
}
function next() {
  if (i.value >= list.value.length - 1) { stage.value = 'end'; clearInterval(timer); return; }
  i.value++; resetQ();
}
function showAnswer() { reveal.value = true; clearInterval(timer); }
function useSet(name: string) { text.value = QUIZ_SETS[name as keyof typeof QUIZ_SETS].join('\n'); }
onBeforeUnmount(() => clearInterval(timer));
</script>

<template>
  <template v-if="stage === 'edit'">
    <div class="field">
      <label for="cq-in">문제 (한 줄에 하나, 힌트는 <code>정답 / 힌트</code>)</label>
      <textarea id="cq-in" v-model="text" rows="7" class="textarea" placeholder="떡볶이&#10;김치찌개 / 빨간 국물 요리"></textarea>
    </div>
    <div class="chips">
      <small class="muted" style="align-self: center">예시 문제:</small>
      <button v-for="name in Object.keys(QUIZ_SETS)" :key="name" type="button" class="chip" @click="useSet(name)">{{ name }}</button>
      <button type="button" class="chip" @click="text = ''">비우기</button>
    </div>
    <div class="row" style="margin-top: 12px">
      <div class="field">
        <label>제한 시간</label>
        <div class="chips" style="margin-top: 0">
          <button v-for="t in TIMES" :key="t" type="button" class="chip" :class="{ on: seconds === t }" @click="seconds = t">{{ t ? `${t}초` : '없음' }}</button>
        </div>
      </div>
      <label class="check" style="align-self: end"><input v-model="mix" type="checkbox" /> 순서 섞기</label>
    </div>
    <button class="btn" type="button" style="margin-top: 14px" :disabled="!parsed.length" @click="begin">{{ parsed.length ? `${parsed.length}문제로 퀴즈 시작` : '한글 정답을 한 줄에 하나씩 넣어 주세요' }}</button>
  </template>

  <template v-else-if="stage === 'play' && cur">
    <div class="hud"><span>{{ i + 1 }} / {{ list.length }}</span><span>맞힌 문제 {{ score }}</span><span v-if="seconds" :class="{ warn: left <= 5 && !reveal }">⏱ {{ reveal ? '-' : `${left}초` }}</span></div>
    <div class="q" :class="{ ok: feedback === 'ok' }">
      <div class="ch">{{ cur.chosung }}</div>
      <div v-if="reveal" class="ans">{{ cur.answer }}</div>
      <div v-else-if="showHint && cur.hint" class="hint">힌트: {{ cur.hint }}</div>
    </div>
    <form class="row" style="margin-top: 12px" @submit.prevent="check">
      <div class="field"><input v-model="guess" type="text" placeholder="정답 입력 (혼자 풀 때)" :disabled="reveal" autocomplete="off" aria-label="정답 입력" /></div>
      <button class="btn-sub" type="submit" :disabled="reveal || !guess.trim()" style="align-self: end">확인</button>
    </form>
    <p v-if="feedback === 'no'" class="error" style="margin-top: 6px">아니에요. 다시 생각해 보세요!</p>
    <div class="chips" style="margin-top: 12px">
      <button v-if="cur.hint && !reveal && !showHint" type="button" class="btn-sub" @click="showHint = true">힌트 보기</button>
      <button v-if="!reveal" type="button" class="btn-sub" @click="showAnswer">정답 보기</button>
      <button type="button" class="btn" style="width: auto; padding: 10px 22px" @click="next">{{ i >= list.length - 1 ? '끝내기' : '다음 문제 →' }}</button>
    </div>
    <p class="muted" style="margin: 8px 0 0">여럿이 할 때는 화면을 띄워 놓고 사회자가 '정답 보기'와 '다음 문제'만 누르면 돼요.</p>
  </template>

  <div v-else-if="stage === 'end'" class="result" aria-live="polite">
    <div class="sub">퀴즈 끝</div>
    <div class="big">{{ list.length }}문제 중 {{ score }}문제 맞힘</div>
    <div class="chips" style="margin-top: 10px">
      <button type="button" class="btn-sub" @click="begin">같은 문제로 다시</button>
      <button type="button" class="btn-sub" @click="stage = 'edit'">문제 고치기</button>
    </div>
  </div>
</template>

<style scoped>
.hud { display: flex; justify-content: space-between; font-weight: 700; margin-bottom: 10px; }
.hud .warn { color: #e03131; }
.q { padding: 26px 12px; border-radius: 18px; background: #fff4e6; text-align: center; }
.q.ok { background: #ebfbee; }
.ch { font-size: clamp(2.2rem, 9vw, 3.6rem); font-weight: 800; letter-spacing: .12em; word-break: keep-all; }
.ans { margin-top: 8px; font-size: 1.4rem; font-weight: 700; color: var(--accent); }
.hint { margin-top: 8px; color: var(--text-soft); }
code { font-size: .85em; }
</style>
