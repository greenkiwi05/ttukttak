// 사진 모자이크·흐리게·검은 칸 (순수 로직). RGBA 픽셀 배열(ImageData.data)을 직접 고친다.
// 영역(rect)은 원본 사진 좌표 { x, y, w, h } (정수). 사진은 서버로 보내지 않는다.

export const MODES = [
  ['mosaic', '모자이크'],
  ['blur', '흐리게'],
  ['box', '검은 칸'],
];
export const LEVELS = [
  ['1', '약하게'],
  ['2', '보통'],
  ['3', '강하게'],
];
const LEVEL_RATIO = { 1: 0.012, 2: 0.022, 3: 0.04 };

/** 두 점(드래그 시작·끝) → 사진 안으로 자른 사각형. 너무 작으면 null */
export function normRect(x0, y0, x1, y1, W, H, min = 4) {
  const x = Math.max(0, Math.round(Math.min(x0, x1)));
  const y = Math.max(0, Math.round(Math.min(y0, y1)));
  const r = Math.min(W, Math.round(Math.max(x0, x1)));
  const b = Math.min(H, Math.round(Math.max(y0, y1)));
  if (r - x < min || b - y < min) return null;
  return { x, y, w: r - x, h: b - y };
}

/** 사각형 좌표를 s배 (원본 ↔ 미리보기) */
export function scaleRect(rect, s) {
  const x = Math.round(rect.x * s), y = Math.round(rect.y * s);
  return { x, y, w: Math.max(1, Math.round((rect.x + rect.w) * s) - x), h: Math.max(1, Math.round((rect.y + rect.h) * s) - y) };
}

/** 세기 → 모자이크 칸 크기·흐림 반지름(px). 사진 긴 변에 비례해서 큰 사진도 똑같이 가려진다 */
export function strength(W, H, level = 2) {
  return Math.max(4, Math.round(Math.max(W, H) * (LEVEL_RATIO[level] ?? LEVEL_RATIO[2])));
}

/** 모자이크: 칸마다 평균 색으로 칠한다 */
export function pixelate(data, W, rect, block) {
  const b = Math.max(1, Math.round(block));
  const x1 = rect.x + rect.w, y1 = rect.y + rect.h;
  for (let by = rect.y; by < y1; by += b) {
    for (let bx = rect.x; bx < x1; bx += b) {
      const ex = Math.min(bx + b, x1), ey = Math.min(by + b, y1);
      let r = 0, g = 0, bl = 0, a = 0, n = 0;
      for (let y = by; y < ey; y++) for (let x = bx; x < ex; x++) {
        const i = (y * W + x) * 4;
        r += data[i]; g += data[i + 1]; bl += data[i + 2]; a += data[i + 3]; n++;
      }
      r = Math.round(r / n); g = Math.round(g / n); bl = Math.round(bl / n); a = Math.round(a / n);
      for (let y = by; y < ey; y++) for (let x = bx; x < ex; x++) {
        const i = (y * W + x) * 4;
        data[i] = r; data[i + 1] = g; data[i + 2] = bl; data[i + 3] = a;
      }
    }
  }
}

/** 흐리게: 영역 안에서만 가로·세로 상자 흐림을 3번 (가우시안에 가깝게). 영역 밖 픽셀은 쓰지 않는다 */
export function blurRect(data, W, rect, radius, passes = 3) {
  const { x: rx, y: ry, w, h } = rect;
  const rad = Math.max(1, Math.round(radius));
  const buf = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = ((ry + y) * W + rx + x) * 4, d = (y * w + x) * 4;
    for (let c = 0; c < 4; c++) buf[d + c] = data[s + c];
  }
  const tmp = new Float32Array(buf.length);
  const pass = (src, dst, horiz) => {
    const len = horiz ? w : h, lines = horiz ? h : w;
    for (let l = 0; l < lines; l++) {
      const idx = (k) => (horiz ? l * w + k : k * w + l) * 4;
      for (let c = 0; c < 4; c++) {
        let sum = 0;
        for (let k = -rad; k <= rad; k++) sum += src[idx(Math.min(len - 1, Math.max(0, k))) + c];
        for (let k = 0; k < len; k++) {
          dst[idx(k) + c] = sum / (2 * rad + 1);
          sum += src[idx(Math.min(len - 1, k + rad + 1)) + c] - src[idx(Math.max(0, k - rad)) + c];
        }
      }
    }
  };
  for (let p = 0; p < passes; p++) { pass(buf, tmp, true); pass(tmp, buf, false); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = (y * w + x) * 4, d = ((ry + y) * W + rx + x) * 4;
    for (let c = 0; c < 4; c++) data[d + c] = Math.round(buf[s + c]);
  }
}

/** 검은 칸: 완전히 덮는다 (복원 불가) */
export function fillRect(data, W, rect, rgb = [0, 0, 0]) {
  for (let y = rect.y; y < rect.y + rect.h; y++) for (let x = rect.x; x < rect.x + rect.w; x++) {
    const i = (y * W + x) * 4;
    data[i] = rgb[0]; data[i + 1] = rgb[1]; data[i + 2] = rgb[2]; data[i + 3] = 255;
  }
}

/** 모든 영역에 효과 적용. rects는 data와 같은 좌표계 */
export function applyAll(data, W, H, rects, mode = 'mosaic', level = 2) {
  const k = strength(W, H, level);
  for (const r of rects) {
    if (mode === 'box') fillRect(data, W, r);
    else if (mode === 'blur') blurRect(data, W, r, Math.max(2, Math.round(k / 2)));
    else pixelate(data, W, r, k);
  }
}

/** 'IMG_1234.PNG' → 'IMG_1234_가림.png' (PNG는 PNG로, 나머지는 JPG로) */
export function maskedName(name) {
  const base = String(name ?? 'photo').replace(/\.[^.]+$/, '') || 'photo';
  return `${base}_가림.${/\.png$/i.test(String(name)) ? 'png' : 'jpg'}`;
}
