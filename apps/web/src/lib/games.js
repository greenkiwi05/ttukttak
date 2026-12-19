// 가벼운 게임·테스트 순수 로직: 10초 맞추기, 다른 색 찾기, 모기 소리(고주파), 초성 퀴즈.
// 모두 브라우저 안에서만 돌아가고, 기록은 이용자 기기(localStorage)에만 둔다.
import { choseong } from './hanEng.js';

// ── 10초 맞추기 ──
export const TIME_TARGETS = [5, 10, 30];

/** 멈춘 시간(ms) → 결과 */
export function timeScore(elapsedMs, targetSec = 10) {
  const elapsed = Math.max(0, elapsedMs) / 1000;
  const diff = elapsed - targetSec;
  const abs = Math.abs(diff);
  let grade;
  if (abs <= 0.05) grade = '시계보다 정확해요!';
  else if (abs <= 0.2) grade = '아주 정확해요';
  else if (abs <= 0.5) grade = '꽤 정확해요';
  else if (abs <= 1) grade = '조금 아쉬워요';
  else grade = diff > 0 ? '너무 늦었어요' : '너무 빨랐어요';
  return { elapsed, diff, abs, grade };
}
/** 1.234 → '1.23' (소수 둘째 자리, 내림 없이 반올림) */
export const sec2 = (s) => (Math.round(Math.round(s * 1000) / 10) / 100).toFixed(2); // ms 단위로 먼저 맞춘 뒤 반올림 (9.995 → 10.00)

// ── 다른 색 찾기 ──
/** 단계 → 한 줄 칸 수 (2×2부터 8×8까지) */
export const gridSize = (level) => Math.min(8, 2 + Math.floor((Math.max(1, level) - 1) / 3));
/** 단계 → 밝기 차이(%p). 단계가 오를수록 작아진다 (최소 2) */
export const colorDelta = (level) => Math.max(2, Math.round(22 * Math.pow(0.88, Math.max(1, level) - 1)));

/**
 * 한 판 만들기. rand: 0~1 난수 함수
 * @returns {{ n: number, odd: number, base: string, oddColor: string }}
 */
export function colorRound(level, rand = Math.random) {
  const n = gridSize(level);
  const d = colorDelta(level);
  const h = Math.floor(rand() * 360);
  const s = 45 + Math.floor(rand() * 35);
  const l = 40 + Math.floor(rand() * 25);
  const up = rand() < 0.5 && l + d <= 90;
  return { n, odd: Math.floor(rand() * n * n), base: `hsl(${h} ${s}% ${l}%)`, oddColor: `hsl(${h} ${s}% ${up ? l + d : l - d}%)` };
}

// ── 모기 소리 (고주파) ──
/** 확인할 주파수(Hz): 8kHz부터, 높은 쪽은 더 촘촘하게 */
export const FREQ_STEPS = [8000, 10000, 12000, 13000, 14000, 15000, 15500, 16000, 16500, 17000, 17500, 18000, 18500, 19000, 19500, 20000];
export const fmtHz = (hz) => (hz >= 1000 ? `${(hz / 1000).toLocaleString('ko-KR', { maximumFractionDigits: 1 })}kHz` : `${hz}Hz`);

// ── 초성 퀴즈 ──
/** 예시 문제 (일반 낱말만) */
export const QUIZ_SETS = {
  음식: ['김치찌개', '떡볶이', '비빔밥', '삼겹살', '불고기', '잡채', '김밥', '라면', '냉면', '순대', '된장찌개', '갈비탕'],
  동물: ['호랑이', '코끼리', '고양이', '강아지', '다람쥐', '거북이', '기린', '하마', '펭귄', '독수리', '고슴도치', '캥거루'],
  과일: ['사과', '바나나', '딸기', '포도', '수박', '복숭아', '귤', '참외', '키위', '파인애플', '블루베리', '망고'],
  나라: ['대한민국', '일본', '중국', '미국', '프랑스', '독일', '브라질', '호주', '캐나다', '이탈리아', '스페인', '베트남'],
};

/** 줄마다 '정답' 또는 '정답 / 힌트' → 문제 목록 (빈 줄·한글 없는 줄 빼고, 같은 정답은 한 번만) */
export function parseQuiz(text) {
  const seen = new Set();
  const out = [];
  for (const line of String(text ?? '').split(/\r?\n/)) {
    const [a, ...rest] = line.split('/');
    const answer = a.trim();
    if (!answer || !/[가-힣]/.test(answer) || seen.has(answer)) continue;
    seen.add(answer);
    out.push({ answer, hint: rest.join('/').trim(), chosung: choseong(answer) });
  }
  return out;
}

/** 정답 비교: 띄어쓰기는 무시 */
export const isCorrect = (guess, answer) => {
  const n = (s) => String(s ?? '').replace(/\s+/g, '');
  return !!n(guess) && n(guess) === n(answer);
};

/** 섞기 (Fisher–Yates) */
export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ── 기록 (이 기기에만) ──
/** 더 좋은 기록이면 true. lowerBetter: 오차처럼 작을수록 좋은 값 */
export const isBetter = (value, best, lowerBetter = false) => best === null || best === undefined || (lowerBetter ? value < best : value > best);
