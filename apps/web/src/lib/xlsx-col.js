// 엑셀 열 이름 ↔ 번호 (fflate 없이 쓰는 가벼운 부분)
/** 0 → 'A', 25 → 'Z', 26 → 'AA' */
export function colName(i) {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}
/** 'A' → 0, 'AA' → 26 */
export function colIndex(name) {
  let n = 0;
  for (const ch of String(name).toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

