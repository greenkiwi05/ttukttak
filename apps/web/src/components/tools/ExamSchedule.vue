<script setup lang="ts">
// 자격증 시험일정 UI. 로직은 src/lib/exams.js, 데이터는 /api/exams · /api/exams/jm (한국산업인력공단 큐넷 공개 API)
// 정기 회차는 등급별로, 종목을 검색하면 그 종목의 정기·상시 회차를 보여 준다. 응시 자격은 큐넷 안내로만 연결한다.
import { ref, computed, onMounted } from 'vue';
import { GRADE_TABS, events, regStatus, roundState, defaultYear, searchJm, fields, fieldJms, jmGrade, jmRounds, roundName, range, md, loadExams, loadJm } from '../../lib/exams.js';

type Part = { reg: [string, string][]; exam: [string, string] | null; pass: string | null };
type Round = { year: number; seq: number; qual: string; grade: string; kind: string; title: string; doc: Part | null; prac: Part | null };
type Jm = { cd: string; name: string; grade: string; qual: string; field: string; sub: string };

const QNET = 'https://www.q-net.or.kr/';
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const thisYear = Number(today.slice(0, 4));
const data = ref<{ years: Record<string, Round[]>; jm: Jm[]; fetchedAt: string } | null>(null);
const state = ref<'loading' | 'ok' | 'fail'>('loading');
const year = ref(thisYear);
const grade = ref('기사');

// 종목 검색
const q = ref('');
const focus = ref(false);
const picked = ref<Jm | null>(null);
const jmData = ref<{ years: Record<string, Round[]> } | null>(null);
const jmState = ref<'idle' | 'loading' | 'fail'>('idle');
const field = ref('');

onMounted(async () => {
  const d = await loadExams();
  if (!d?.years) { state.value = 'fail'; return; }
  data.value = d;
  year.value = defaultYear(d.years, today);
  state.value = 'ok';
  const cd = new URLSearchParams(location.search).get('jm');
  const j = cd && d.jm.find((x: Jm) => x.cd === cd);
  if (j) pick(j, false);
});

const yearsWithData = computed(() => Object.entries(data.value?.years ?? {}).filter(([, v]) => v.length).map(([y]) => Number(y)).sort());
const nextMissing = computed(() => !!data.value && !(data.value.years[thisYear + 1]?.length) && Number(today.slice(5, 7)) >= 10);
const allRegular = computed(() => Object.values(data.value?.years ?? {}).flat());
const status = computed(() => regStatus(allRegular.value, today));
const rounds = computed(() => (data.value?.years[year.value] ?? []).filter((r) => r.grade === grade.value));
const gradeLabel = (g: string) => GRADE_TABS.find((t) => t[0] === g)?.[1] ?? g;

const hits = computed(() => (data.value ? searchJm(data.value.jm, q.value, 8) : []));
const fieldList = computed(() => fields(data.value?.jm ?? []));
const fieldGroups = computed(() => (field.value ? fieldJms(data.value?.jm ?? [], field.value) : []));
const jmView = computed(() => (jmData.value ? jmRounds(jmData.value.years, today, 6) : null));

async function pick(j: Jm, scroll = true) {
  picked.value = j;
  q.value = j.name;
  focus.value = false;
  jmData.value = null;
  jmState.value = 'loading';
  try { history.replaceState(null, '', `?jm=${j.cd}`); } catch { /* 괜찮음 */ }
  if (scroll) document.getElementById('jm-box')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const d = await loadJm(j.cd);
  if (picked.value?.cd !== j.cd) return;
  if (!d?.years) { jmState.value = 'fail'; return; }
  jmData.value = d;
  jmState.value = 'idle';
}
function clearPick() {
  picked.value = null; jmData.value = null; q.value = '';
  try { history.replaceState(null, '', location.pathname); } catch { /* 괜찮음 */ }
}
function onBlur() { setTimeout(() => (focus.value = false), 150); }
function onEnter() { if (hits.value[0]) pick(hits.value[0]); }
const past = (e: { range: [string, string] }) => e.range[1] < today;
const now = (e: { range: [string, string] }) => e.range[0] <= today && today <= e.range[1];
/** 받침이 있으면 '을', 없으면 '를' */
const eulReul = (w: string) => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? '을' : '를'; };
const fieldName = (f: string) => f.replaceAll('.', '·');
const updated = computed(() => (data.value?.fetchedAt ? new Date(Date.parse(data.value.fetchedAt) + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ') : ''));
</script>

<template>
  <p v-if="state === 'loading'" class="muted">시험일정을 불러오는 중이에요…</p>
  <p v-else-if="state === 'fail'" class="notice">지금은 시험일정을 불러오지 못했어요. 잠시 후 다시 시도하거나 <a :href="QNET" target="_blank" rel="noopener">큐넷</a>에서 확인해 주세요.</p>
  <template v-else-if="data">
    <!-- 종목 검색 -->
    <div class="field search">
      <label for="jm-q">종목 이름으로 찾기</label>
      <input id="jm-q" v-model="q" type="text" enterkeyhint="search" autocomplete="off" placeholder="예: 정보처리기사, 지게차, 한식조리, ㅈㄱㄱㄴㅅ"
        @focus="focus = true" @blur="onBlur" @keydown.enter.prevent="onEnter" />
      <ul v-if="focus && q && hits.length && q !== picked?.name" class="hits" role="listbox">
        <li v-for="j in hits" :key="j.cd"><button type="button" @mousedown.prevent="pick(j)">
          <b>{{ j.name }}</b> <small>{{ jmGrade(j) }}{{ j.field ? ` · ${fieldName(j.field)}` : '' }}</small>
        </button></li>
      </ul>
      <p v-else-if="focus && q.length > 1 && !hits.length" class="muted small">'{{ q }}'에 맞는 종목이 없어요. 여기에는 한국산업인력공단(큐넷)이 시행하는 국가자격만 있어요. 컴퓨터활용능력처럼 대한상공회의소가 시행하는 시험이나 토익 같은 민간 시험은 없어요.</p>
    </div>

    <section v-if="picked" id="jm-box" class="jm" aria-live="polite">
      <div class="jm-head">
        <div>
          <h3>{{ picked.name }}</h3>
          <p class="muted small">{{ jmGrade(picked) }}{{ picked.field ? ` · ${fieldName(picked.field)} > ${fieldName(picked.sub)}` : '' }}</p>
        </div>
        <button type="button" class="chip" @click="clearPick">✕ 닫기</button>
      </div>
      <p v-if="jmState === 'loading'" class="muted">{{ picked.name }} 일정을 불러오는 중이에요…</p>
      <p v-else-if="jmState === 'fail'" class="notice">큐넷에서 이 종목 일정을 받지 못했어요. 잠시 후 다시 시도해 주세요.</p>
      <template v-else-if="jmView">
        <p v-if="!jmView.regular.length && !jmView.always.length" class="notice">{{ jmView.hasAlways ? `${thisYear}년 상시 시험은 모두 끝났어요. ${thisYear + 1}년 일정이 큐넷에 올라오면 여기에 나와요.` : '올해·내년 일정이 아직 없어요. 큐넷에 일정이 올라오면 여기에도 나와요.' }}</p>
        <div v-for="r in jmView.regular" :key="r.year + r.title" class="round" :class="roundState(r, today).key">
          <div class="r-head"><b>{{ r.year }}년 {{ roundName(r) }}</b><span class="badge" :class="roundState(r, today).key">{{ roundState(r, today).text }}</span></div>
          <table class="ev"><tbody>
            <tr v-for="(e, i) in events(r)" :key="i" :class="{ past: past(e), now: now(e) }"><th>{{ e.part }} {{ e.what }}</th><td>{{ range(e.range) }}</td></tr>
          </tbody></table>
        </div>
        <template v-if="jmView.always.length">
          <h4 class="h4">상시 시험 (다가오는 회차)</h4>
          <p class="muted small">정기 회차 말고도 자주 시험을 보는 종목이에요. 상시 시험은 회차마다 접수 기간이 짧으니 큐넷에서 자리를 확인하세요.</p>
          <div class="table-wrap"><table class="table small-t">
            <thead><tr><th>회차</th><th>접수</th><th>시험</th></tr></thead>
            <tbody><tr v-for="r in jmView.always" :key="r.title + (r.doc?.exam?.[0] ?? r.prac?.exam?.[0])">
              <td>{{ roundName(r) }} {{ r.doc ? '필기' : '실기' }}</td>
              <td>{{ range((r.doc ?? r.prac)!.reg[0] ?? null) }}</td>
              <td>{{ range((r.doc ?? r.prac)!.exam) }}</td>
            </tr></tbody>
          </table></div>
          <p v-if="jmView.alwaysMore" class="muted small">그 뒤로도 상시 회차가 {{ jmView.alwaysMore }}개 더 있어요.</p>
        </template>
        <p class="muted small">응시 자격과 시험 과목, 정확한 접수 시간은 <a :href="QNET" target="_blank" rel="noopener">큐넷</a>에서 '{{ picked.name }}'{{ eulReul(picked.name) }} 검색해 확인하세요.</p>
      </template>
    </section>

    <!-- 접수 현황 -->
    <div class="result" aria-live="polite">
      <div class="sub">국가기술자격 정기 시험 접수</div>
      <template v-if="status.open.length">
        <div v-for="o in status.open" :key="o.round.title + o.ev.part + o.ev.what" class="big-line">
          🟢 <b>{{ o.round.grade === '기사' ? '기사·산업기사' : o.round.grade }} {{ roundName(o.round) }} {{ o.ev.part }} {{ o.ev.what }} 중</b>
          <span class="muted">~{{ md(o.ev.range[1]) }} {{ o.left === 0 ? '오늘 마감' : `마감 D-${o.left}` }}</span>
        </div>
      </template>
      <div v-else class="big-line">지금 접수 중인 정기 시험은 없어요.</div>
      <p v-if="status.next" class="sub" style="margin: 6px 0 0">
        다음 접수: <b>{{ status.next.round.year }}년 {{ status.next.round.grade === '기사' ? '기사·산업기사' : status.next.round.grade }} {{ roundName(status.next.round) }} {{ status.next.ev.part }} {{ status.next.ev.what }}</b>
        · {{ range(status.next.ev.range) }} · D-{{ status.next.days }}
      </p>
    </div>
    <p v-if="nextMissing" class="notice" style="margin-top: 10px">{{ thisYear + 1 }}년 시험일정은 큐넷 공개 데이터에 아직 올라오지 않았어요. 올라오면 자동으로 여기에 나와요.</p>

    <!-- 등급별 정기 회차 -->
    <div class="chips tabs" role="tablist" aria-label="연도">
      <button v-for="y in yearsWithData" :key="y" type="button" class="chip" :class="{ on: year === y }" role="tab" :aria-selected="year === y" @click="year = y">{{ y }}년</button>
    </div>
    <div class="chips tabs" role="tablist" aria-label="등급">
      <button v-for="[g, label] in GRADE_TABS" :key="g" type="button" class="chip" :class="{ on: grade === g }" role="tab" :aria-selected="grade === g" @click="grade = g">{{ label }}</button>
    </div>
    <p v-if="!rounds.length" class="muted">{{ year }}년 {{ gradeLabel(grade) }} 정기 시험일정이 아직 없어요.</p>
    <div v-for="r in rounds" :key="r.title" class="round" :class="roundState(r, today).key">
      <div class="r-head"><b>{{ gradeLabel(r.grade) }} {{ roundName(r) }}</b><span class="badge" :class="roundState(r, today).key">{{ roundState(r, today).text }}</span></div>
      <table class="ev"><tbody>
        <tr v-for="(e, i) in events(r)" :key="i" :class="{ past: past(e), now: now(e) }"><th>{{ e.part }} {{ e.what }}</th><td>{{ range(e.range) }}</td></tr>
      </tbody></table>
    </div>
    <p v-if="grade === '기능사'" class="muted small">한식조리·지게차운전처럼 상시 시험이 있는 종목은 위에서 종목을 검색하면 상시 회차도 볼 수 있어요.</p>

    <!-- 분야로 찾기 -->
    <h3 class="h3">분야로 자격증 찾기</h3>
    <p class="muted small" style="margin-top: 0">직무분야를 고르면 그 분야의 국가기술자격 종목이 등급 순으로 나와요. 종목을 누르면 시험일정을 보여 드려요.</p>
    <div class="chips">
      <button v-for="f in fieldList" :key="f.name" type="button" class="chip" :class="{ on: field === f.name }" @click="field = field === f.name ? '' : f.name">{{ fieldName(f.name) }} <small>{{ f.n }}</small></button>
    </div>
    <div v-for="g in fieldGroups" :key="g.sub" class="fg">
      <div class="fg-h">{{ fieldName(g.sub) }}</div>
      <div class="chips">
        <button v-for="j in g.jms" :key="j.cd" type="button" class="chip jm-chip" @click="pick(j)">{{ j.name }}</button>
      </div>
    </div>

    <p class="muted small src">출처: 한국산업인력공단 큐넷 공개 데이터 ({{ updated }} 받음). 일정은 바뀔 수 있으니 접수 전에 큐넷 공고를 꼭 확인하세요.</p>
  </template>
</template>

<style scoped>
.small { font-size: .875rem; }
.search { position: relative; }
.hits { position: absolute; left: 0; right: 0; z-index: 5; list-style: none; margin: 4px 0 0; padding: 4px; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; box-shadow: 0 8px 24px rgba(0, 0, 0, .08); }
.hits button { display: block; width: 100%; text-align: left; border: 0; background: none; font: inherit; padding: 10px 10px; border-radius: 8px; cursor: pointer; color: var(--text); }
.hits button:hover { background: var(--accent-soft); }
.hits small { color: var(--muted); }
.jm { border: 2px solid var(--accent); border-radius: 14px; padding: 14px; margin: 12px 0 16px; scroll-margin-top: 80px; }
.jm-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
.jm-head h3 { margin: 0; font-size: 1.15rem; }
.jm-head p { margin: 2px 0 8px; }
.h4 { margin: 16px 0 4px; font-size: 1rem; }
.big-line { font-size: 1.05rem; margin: 4px 0; line-height: 1.5; }
.tabs { margin-top: 14px; }
.round { border: 1px solid var(--line); border-radius: 12px; padding: 10px 12px; margin-top: 10px; background: var(--surface); }
.round.done { opacity: .6; }
.round.open { border-color: #2f9e44; box-shadow: 0 0 0 1px #2f9e44; }
.r-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 4px; }
.badge { font-size: .8rem; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: #f1f3f5; color: var(--muted); white-space: nowrap; }
.badge.open { background: #d3f9d8; color: #2b8a3e; }
.badge.soon { background: var(--accent-soft); color: var(--accent); }
.badge.ing { background: #e7f5ff; color: #1971c2; }
.ev { width: 100%; border-collapse: collapse; font-size: .92rem; }
.ev th { text-align: left; font-weight: 600; color: var(--muted); padding: 4px 8px 4px 0; white-space: nowrap; width: 7.5em; }
.ev td { padding: 4px 0; font-variant-numeric: tabular-nums; }
.ev tr.past th, .ev tr.past td { color: #8a887f; }
.ev tr.now th, .ev tr.now td { color: #2b8a3e; font-weight: 700; }
.small-t { font-size: .9rem; }
.small-t td, .small-t th { white-space: nowrap; }
.h3 { margin: 26px 0 6px; font-size: 1.05rem; }
.fg { margin-top: 12px; }
.fg-h { font-weight: 700; font-size: .92rem; margin-bottom: 6px; }
.chips small { color: var(--muted); font-weight: 400; }
.jm-chip { font-size: .9rem; }
.src { margin-top: 18px; }
</style>
