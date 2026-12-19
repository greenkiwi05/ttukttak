// 한영 오타 변환 (순수 로직): 한/영 키를 안 누르고 친 글을 두벌식 자판 기준으로 되돌린다.
//  - 영→한: 'dkssudgktpdy' → '안녕하세요' (한글 입력기처럼 받침 옮기기·겹받침·겹모음 조합)
//  - 한→영: 'ㅗ디ㅣㅐ' → 'hello'
//  - 초성 추출: '안녕하세요' → 'ㅇㄴㅎㅅㅇ'
// 입력한 글은 브라우저 안에서만 바꾸고 저장·전송하지 않는다.

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const BASE = 0xac00;

/** 두벌식 자판: 영문 키 → 자모 (Shift는 쌍자음·ㅒ·ㅖ만 다르고 나머지는 소문자와 같다) */
const KEY = {
  q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ',
  a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ',
  z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ',
  Q: 'ㅃ', W: 'ㅉ', E: 'ㄸ', R: 'ㄲ', T: 'ㅆ', O: 'ㅒ', P: 'ㅖ',
};
/** 자모 → 영문 키 (겹모음·겹받침은 두 키) */
const REV = {};
for (const [k, j] of Object.entries(KEY)) REV[j] ??= k; // 소문자가 먼저라 ㅂ→q, ㅃ→Q
const PAIR_V = { 'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ' };
const PAIR_C = { 'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ', 'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ' };
const SPLIT = {}; // 겹모음·겹받침 → 두 자모
for (const [ab, c] of Object.entries({ ...PAIR_V, ...PAIR_C })) SPLIT[c] = [ab[0], ab[1]];

const isVowel = (j) => JUNG.includes(j);
const compose = (c, v, t = '') => String.fromCharCode(BASE + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(t));

/** 자모 나열 → 한글 (한글 입력기와 같은 규칙으로 조합) */
export function joinJamo(list) {
  let out = '';
  let cho = '', jung = '', jong = '';
  const flush = () => {
    if (cho && jung) out += compose(cho, jung, jong);
    else out += cho + jung + jong;
    cho = jung = jong = '';
  };
  for (const ch of list) {
    if (isVowel(ch)) {
      if (jong) {
        // 받침이 다음 글자 첫소리로 넘어간다 (겹받침이면 뒤쪽만)
        const [keep, move] = SPLIT[jong] && !isVowel(jong) ? SPLIT[jong] : ['', jong];
        jong = keep;
        flush();
        cho = move; jung = ch;
      } else if (jung) {
        const pair = PAIR_V[jung + ch];
        if (pair) jung = pair;
        else { flush(); jung = ch; }
      } else jung = ch;
    } else if (CHO.includes(ch)) {
      if (cho && jung && !jong) {
        if (JONG.includes(ch)) jong = ch; else { flush(); cho = ch; }
      } else if (jong) {
        const pair = PAIR_C[jong + ch];
        if (pair) jong = pair; else { flush(); cho = ch; }
      } else { flush(); cho = ch; }
    } else { flush(); out += ch; }
  }
  flush();
  return out;
}

/** 영문 자판으로 친 글 → 한글. 영문자가 아닌 글자(숫자·기호·한글)는 그대로 둔다 */
export function engToKor(text) {
  const s = String(text ?? '');
  let out = '';
  let run = [];
  const end = () => { if (run.length) out += joinJamo(run); run = []; };
  for (const ch of s) {
    const j = KEY[ch] ?? KEY[ch.toLowerCase()];
    if (j && /[a-zA-Z]/.test(ch)) run.push(j);
    else { end(); out += ch; }
  }
  end();
  return out;
}

/** 한글 → 영문 자판 키. 한글이 아닌 글자는 그대로 */
export function korToEng(text) {
  let out = '';
  for (const ch of String(text ?? '')) {
    const code = ch.charCodeAt(0) - BASE;
    if (code >= 0 && code < 11172) {
      const c = CHO[Math.floor(code / 588)], v = JUNG[Math.floor((code % 588) / 28)], t = JONG[code % 28];
      out += keysOf(c) + keysOf(v) + keysOf(t);
    } else if (REV[ch] || SPLIT[ch]) out += keysOf(ch);
    else out += ch;
  }
  return out;
}
function keysOf(j) {
  if (!j) return '';
  if (REV[j]) return REV[j];
  if (SPLIT[j]) return SPLIT[j].map(keysOf).join('');
  return j;
}

/** 어느 쪽으로 바꿀지: 영문자가 더 많으면 영→한, 한글이 더 많으면 한→영 */
export function detect(text) {
  const s = String(text ?? '');
  const en = (s.match(/[a-zA-Z]/g) || []).length;
  const ko = (s.match(/[ㄱ-ㆎ가-힣]/g) || []).length;
  if (!en && !ko) return null;
  return en >= ko ? 'e2k' : 'k2e';
}

/** 자동·영→한·한→영 변환 */
export function convert(text, mode = 'auto') {
  const m = mode === 'auto' ? detect(text) : mode;
  if (!m) return { mode: null, text: String(text ?? '') };
  return { mode: m, text: m === 'e2k' ? engToKor(text) : korToEng(text) };
}

/** 초성만 뽑기. 한글 음절이 아닌 글자는 그대로 (띄어쓰기 유지) */
export function choseong(text) {
  let out = '';
  for (const ch of String(text ?? '')) {
    const code = ch.charCodeAt(0) - BASE;
    out += code >= 0 && code < 11172 ? CHO[Math.floor(code / 588)] : ch;
  }
  return out;
}

