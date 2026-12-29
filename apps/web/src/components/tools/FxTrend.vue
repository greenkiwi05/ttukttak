<script setup lang="ts">
// 통화별 환율 페이지의 '최근 1년 흐름' 상자. 로직은 src/lib/fxHistory.js (trendSummary), 데이터는 /api/rates/history
// 지금 환율이 최근 1년 범위에서 어디쯤인지, 기간별 최고·최저·평균, 작은 그래프를 보여 준다. 앞으로의 방향은 말하지 않는다.
import { ref, computed, onMounted } from 'vue';
import { trendSummary, fromDate, loadHistory } from '../../lib/fxHistory.js';

const props = defineProps<{ code: string; name: string }>();
const data = ref<{ points: [string, number][]; unit: number | null } | null>(null);
const state = ref<'loading' | 'ok' | 'fail'>('loading');

onMounted(async () => {
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const d = await loadHistory(props.code, fromDate(today, 366));
  if (d?.points?.length > 1) { data.value = d; state.value = 'ok'; } else state.value = 'fail';
});

const t = computed(() => (data.value ? trendSummary(data.value.points) : null));
const unit = computed(() => `${data.value?.unit === 100 ? '100' : '1'} ${props.code}`);
const won = (n: number) => `${n.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}원`;
const md = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일`;
const ymd = (d: string) => `${d.slice(0, 4)}년 ${md(d)}`;
const levelText = computed(() => ({ low: '낮은 편', mid: '중간쯤', high: '높은 편' })[t.value?.level ?? 'mid']);

// 작은 그래프 (1년)
const W = 600, H = 120, P = 6;
const spark = computed(() => {
  const p = data.value?.points ?? [];
  if (p.length < 2) return null;
  const ts = p.map((x) => Date.parse(x[0])), vs = p.map((x) => x[1]);
  const t0 = ts[0], t1 = ts[ts.length - 1], lo = Math.min(...vs), hi = Math.max(...vs);
  const sx = (v: number) => P + ((v - t0) / (t1 - t0 || 1)) * (W - 2 * P);
  const sy = (v: number) => P + (1 - (v - lo) / (hi - lo || 1)) * (H - 2 * P);
  const path = p.map((x, i) => `${i ? 'L' : 'M'}${sx(ts[i]).toFixed(1)},${sy(x[1]).toFixed(1)}`).join('');
  return { path, area: `${path}L${sx(t1).toFixed(1)},${H}L${sx(t0).toFixed(1)},${H}Z`, lx: sx(t1), ly: sy(vs[vs.length - 1]) };
});
</script>

<template>
  <section class="fx-trend" aria-live="polite">
    <h2>최근 1년 {{ name }} 환율 흐름</h2>
    <p v-if="state === 'loading'" class="muted">최근 환율 기록을 불러오는 중이에요…</p>
    <p v-else-if="state === 'fail' || !t" class="muted">지금은 환율 기록을 불러오지 못했어요. <a href="/tools/exchange-rate-history/">과거 환율 조회</a>에서 다시 확인해 보세요.</p>
    <template v-else>
      <p class="now">
        {{ md(t.last.date) }} 매매기준율 <b>{{ unit }} = {{ won(t.last.v) }}</b>은
        최근 1년 범위에서 <b :class="t.level">{{ levelText }}</b>이에요.
      </p>
      <div class="gauge" role="img" :aria-label="`최근 1년 최저 ${won(t.windows[2].min.v)}, 최고 ${won(t.windows[2].max.v)} 사이에서 아래부터 ${t.pos}% 위치`">
        <div class="bar"><span class="dot" :style="{ left: Math.min(97, Math.max(3, t.pos)) + '%' }"></span></div>
        <div class="ends"><span>최저 {{ won(t.windows[2].min.v) }}</span><span>최고 {{ won(t.windows[2].max.v) }}</span></div>
      </div>
      <svg v-if="spark" class="spark" :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none" aria-hidden="true">
        <path :d="spark.area" class="area" />
        <path :d="spark.path" class="line" vector-effect="non-scaling-stroke" />
      </svg>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>기간</th><th>최저</th><th>최고</th><th>평균</th></tr></thead>
          <tbody>
            <tr v-for="w in t.windows" :key="w.key">
              <td>{{ w.label }}</td>
              <td>{{ won(w.min.v) }}<small>{{ md(w.min.date) }}</small></td>
              <td>{{ won(w.max.v) }}<small>{{ md(w.max.date) }}</small></td>
              <td>{{ won(w.avg) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="muted note">
        한국수출입은행 고시 매매기준율({{ unit }} 기준, 영업일)이에요. {{ ymd(data!.points[0][0]) }}부터 {{ data!.points.length }}일치 기록으로 계산했어요.
        지난 흐름일 뿐 앞으로 오르거나 내릴지는 알 수 없어요. 날짜별 환율과 더 긴 기간은 <a href="/tools/exchange-rate-history/">과거 환율 조회</a>에서 볼 수 있어요.
      </p>
    </template>
  </section>
</template>

<style scoped>
.fx-trend { margin-top: 20px; }
.fx-trend h2 { font-size: 1.1rem; margin: 0 0 8px; }
.now { margin: 0 0 10px; line-height: 1.6; }
.now .low { color: #1971c2; }
.now .mid { color: var(--text); }
.now .high { color: #e03131; }
.gauge { margin-bottom: 10px; }
.bar { position: relative; height: 10px; border-radius: 5px; background: linear-gradient(90deg, #d0ebff, #f1f3f5 50%, #ffe3e3); }
.dot { position: absolute; top: 50%; width: 16px; height: 16px; border-radius: 50%; background: var(--accent); border: 3px solid #fff; box-shadow: 0 0 0 1px rgba(0, 0, 0, .25); transform: translate(-50%, -50%); }
.ends { display: flex; justify-content: space-between; font-size: .85rem; color: var(--muted); margin-top: 6px; }
.spark { display: block; width: 100%; height: 90px; margin: 4px 0 10px; }
.spark .line { fill: none; stroke: var(--accent); stroke-width: 2; }
.spark .area { fill: var(--accent); opacity: .08; }
.table-wrap { overflow-x: auto; }
.table { width: 100%; font-size: .92rem; }
.table th, .table td { padding: 8px 6px; white-space: nowrap; }
.table td small { display: block; color: var(--muted); font-size: .8rem; }
.note { font-size: .875rem; margin: 8px 0 0; }
</style>
