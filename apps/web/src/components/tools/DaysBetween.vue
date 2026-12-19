<script setup lang="ts">
// 일수 계산기 UI: 두 날짜 사이 / 날짜 더하기·빼기. 로직은 src/lib/daysBetween.js
import { ref, computed } from 'vue';
import DateInput from '../DateInput.vue';
import { daysBetween, shiftDate, nightsDays, SHIFT_UNITS, SHIFT_PRESETS } from '../../lib/daysBetween.js';
import { todayKST, formatKo } from '../../lib/date.js';

type Mode = 'between' | 'shift';
const mode = ref<Mode>('between');
const fmt = (n: number) => n.toLocaleString('ko-KR');

// 두 날짜 사이
const start = ref(todayKST());
const end = ref('');
const includeStart = ref(false);
const result = computed(() => (start.value && end.value ? daysBetween(start.value, end.value, includeStart.value) : null));
const error = computed(() => (result.value && 'error' in result.value ? result.value.error : ''));
const ok = computed(() => (result.value && !('error' in result.value) ? result.value : null));
// 몇 박 며칠은 시작일 포함과 상관없이 날짜 차이(박)로 센다
const nights = computed(() => (ok.value ? ok.value.days - (includeStart.value ? 1 : 0) : 0));

// 날짜 더하기·빼기
const base = ref(todayKST());
const amount = ref<number | ''>(30);
const unit = ref('day');
const sign = ref<1 | -1>(1);
const countBase = ref(false);
const shift = computed(() => (base.value && amount.value !== '' ? shiftDate(base.value, amount.value, unit.value, sign.value, byDay.value) : null));
const shiftErr = computed(() => (shift.value && 'error' in shift.value ? shift.value.error : ''));
const shiftOk = computed(() => (shift.value && 'date' in shift.value ? shift.value : null));
// 기념일 방식(기준일 = 1일째)은 '일' 단위로 '후'를 셀 때만
const byDay = computed(() => countBase.value && unit.value === 'day' && sign.value === 1);
const unitLabel = computed(() => SHIFT_UNITS.find(([k]) => k === unit.value)?.[1] ?? '');
const preset = (n: number, u: string) => { amount.value = n; unit.value = u; sign.value = 1; };
</script>

<template>
  <div class="tabs" role="tablist">
    <button type="button" role="tab" :aria-selected="mode === 'between'" @click="mode = 'between'">두 날짜 사이</button>
    <button type="button" role="tab" :aria-selected="mode === 'shift'" @click="mode = 'shift'">날짜 더하기·빼기</button>
  </div>

  <template v-if="mode === 'between'">
    <div class="row">
      <div class="field">
        <label for="start">시작일</label>
        <DateInput id="start" v-model="start" />
      </div>
      <div class="field">
        <label for="end">종료일</label>
        <DateInput id="end" v-model="end" placeholder="예: 2026.12.31" />
      </div>
    </div>
    <label class="check"><input v-model="includeStart" type="checkbox" /> 시작일도 1일로 포함 (예: 근무일·여행 일수)</label>
    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <div v-if="ok" class="result" aria-live="polite">
      <div class="sub">총 기간</div>
      <div class="big">{{ fmt(ok.days) }}일</div>
      <p class="sub" style="margin: 8px 0 0">
        <b>{{ fmt(ok.weeks) }}</b>주 <b>{{ ok.restDays }}</b>일 · <b>{{ fmt(ok.months) }}</b>개월 <b>{{ ok.monthRestDays }}</b>일
        · 평일(월~금) <b>{{ fmt(ok.weekdays) }}</b>일
      </p>
      <p class="sub" style="margin: 4px 0 0">여행 일정이라면 <b>{{ nightsDays(nights) }}</b></p>
      <p v-if="ok.swapped" class="muted" style="margin: 6px 0 0">시작일이 종료일보다 늦어서 순서를 바꿔 계산했어요.</p>
      <p class="muted" style="margin: 6px 0 0">평일 수에서 공휴일은 빼지 않았어요.</p>
    </div>
  </template>

  <template v-else>
    <div class="row">
      <div class="field">
        <label for="base">기준일 <small class="muted">(기본: 오늘)</small></label>
        <DateInput id="base" v-model="base" />
      </div>
      <div class="field">
        <label for="amt">얼마나</label>
        <input id="amt" v-model.number="amount" type="number" min="0" inputmode="numeric" placeholder="예: 30" />
      </div>
    </div>
    <div class="chips">
      <button v-for="[k, l] in SHIFT_UNITS" :key="k" type="button" class="chip" :class="{ on: unit === k }" @click="unit = k">{{ l }}</button>
      <span style="width: 10px"></span>
      <button type="button" class="chip" :class="{ on: sign === 1 }" @click="sign = 1">후 (뒤)</button>
      <button type="button" class="chip" :class="{ on: sign === -1 }" @click="sign = -1">전 (앞)</button>
    </div>
    <div class="chips" style="margin-top: 8px">
      <small class="muted" style="align-self: center">자주 찾는:</small>
      <button v-for="[n, u, l] in SHIFT_PRESETS" :key="l" type="button" class="chip" :class="{ on: amount === n && unit === u && sign === 1 }" @click="preset(n as number, u as string)">{{ l }} 후</button>
    </div>
    <label v-if="unit === 'day' && sign === 1" class="check"><input v-model="countBase" type="checkbox" /> 기준일을 1일째로 세기 (100일 기념일처럼)</label>
    <p v-if="shiftErr" class="error" role="alert">{{ shiftErr }}</p>

    <div v-if="shiftOk" class="result" aria-live="polite">
      <div class="sub">{{ formatKo(base) }}부터 {{ fmt(Number(amount)) }}{{ unitLabel }}{{ byDay ? '째 (기준일 = 1일째)' : sign === 1 ? ' 후' : ' 전' }}</div>
      <div class="big">{{ shiftOk.label }}</div>
      <p class="sub" style="margin: 8px 0 0">
        실제로 <b>{{ fmt(Math.abs(shiftOk.diff)) }}</b>일 {{ shiftOk.diff >= 0 ? '뒤' : '앞' }}
        <template v-if="unit === 'month' || unit === 'year'"> · 말일을 넘으면 그 달 말일로 맞춰요</template>
      </p>
    </div>
  </template>
</template>
