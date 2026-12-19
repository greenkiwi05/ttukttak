// 키보드·마우스 입력 테스트 (순수 로직). 입력한 키·클릭은 화면에 표시만 하고 저장·전송하지 않는다.

// ── 키보드 ──
// [code, 표시 이름, 너비(1 = 보통 키)]. code는 KeyboardEvent.code (배열과 상관없이 키의 물리적 위치)
const K = (code, label, w = 1) => [code, label, w];
export const KEY_ROWS = [
  [K('Escape', 'Esc'), K('', '', 1), K('F1', 'F1'), K('F2', 'F2'), K('F3', 'F3'), K('F4', 'F4'), K('', '', 0.5), K('F5', 'F5'), K('F6', 'F6'), K('F7', 'F7'), K('F8', 'F8'), K('', '', 0.5), K('F9', 'F9'), K('F10', 'F10'), K('F11', 'F11'), K('F12', 'F12')],
  [K('Backquote', '`'), K('Digit1', '1'), K('Digit2', '2'), K('Digit3', '3'), K('Digit4', '4'), K('Digit5', '5'), K('Digit6', '6'), K('Digit7', '7'), K('Digit8', '8'), K('Digit9', '9'), K('Digit0', '0'), K('Minus', '-'), K('Equal', '='), K('Backspace', '⌫ Back', 2)],
  [K('Tab', 'Tab', 1.5), K('KeyQ', 'Q ㅂ'), K('KeyW', 'W ㅈ'), K('KeyE', 'E ㄷ'), K('KeyR', 'R ㄱ'), K('KeyT', 'T ㅅ'), K('KeyY', 'Y ㅛ'), K('KeyU', 'U ㅕ'), K('KeyI', 'I ㅑ'), K('KeyO', 'O ㅐ'), K('KeyP', 'P ㅔ'), K('BracketLeft', '['), K('BracketRight', ']'), K('Backslash', '\\', 1.5)],
  [K('CapsLock', 'Caps', 1.75), K('KeyA', 'A ㅁ'), K('KeyS', 'S ㄴ'), K('KeyD', 'D ㅇ'), K('KeyF', 'F ㄹ'), K('KeyG', 'G ㅎ'), K('KeyH', 'H ㅗ'), K('KeyJ', 'J ㅓ'), K('KeyK', 'K ㅏ'), K('KeyL', 'L ㅣ'), K('Semicolon', ';'), K('Quote', "'"), K('Enter', 'Enter', 2.25)],
  [K('ShiftLeft', 'Shift', 2.25), K('KeyZ', 'Z ㅋ'), K('KeyX', 'X ㅌ'), K('KeyC', 'C ㅊ'), K('KeyV', 'V ㅍ'), K('KeyB', 'B ㅠ'), K('KeyN', 'N ㅜ'), K('KeyM', 'M ㅡ'), K('Comma', ','), K('Period', '.'), K('Slash', '/'), K('ShiftRight', 'Shift', 2.75)],
  [K('ControlLeft', 'Ctrl', 1.25), K('MetaLeft', 'Win', 1.25), K('AltLeft', 'Alt', 1.25), K('Space', 'Space', 6.25), K('AltRight', '한/영', 1.25), K('MetaRight', 'Win', 1.25), K('ContextMenu', 'Menu', 1.25), K('ControlRight', '한자', 1.25)],
];
/** 방향키·편집키 묶음 */
export const NAV_ROWS = [
  [K('PrintScreen', 'PrtSc'), K('ScrollLock', 'ScrLk'), K('Pause', 'Pause')],
  [K('Insert', 'Ins'), K('Home', 'Home'), K('PageUp', 'PgUp')],
  [K('Delete', 'Del'), K('End', 'End'), K('PageDown', 'PgDn')],
  [K('', ''), K('ArrowUp', '↑'), K('', '')],
  [K('ArrowLeft', '←'), K('ArrowDown', '↓'), K('ArrowRight', '→')],
];
/** 숫자 키패드 */
export const NUMPAD_ROWS = [
  [K('NumLock', 'Num'), K('NumpadDivide', '/'), K('NumpadMultiply', '*'), K('NumpadSubtract', '-')],
  [K('Numpad7', '7'), K('Numpad8', '8'), K('Numpad9', '9'), K('NumpadAdd', '+')],
  [K('Numpad4', '4'), K('Numpad5', '5'), K('Numpad6', '6'), K('', '')],
  [K('Numpad1', '1'), K('Numpad2', '2'), K('Numpad3', '3'), K('NumpadEnter', 'Ent')],
  [K('Numpad0', '0', 2), K('NumpadDecimal', '.'), K('', '')],
];

/** 한국어 키보드에서 같은 키가 브라우저·운영체제에 따라 다른 code로 오는 경우 → 화면의 키 하나로 */
const ALIAS = { Lang1: 'AltRight', HangulMode: 'AltRight', Lang2: 'ControlRight', HanjaMode: 'ControlRight', OSLeft: 'MetaLeft', OSRight: 'MetaRight' };
/** KeyboardEvent → 화면 키 code */
export function keyId(e) {
  return ALIAS[e.code] ?? ALIAS[e.key] ?? e.code ?? '';
}

/** 화면에 있는 모든 키 code */
export const ALL_KEYS = [...KEY_ROWS, ...NAV_ROWS, ...NUMPAD_ROWS].flat().map((k) => k[0]).filter(Boolean);

// ── 두 번 눌림(채터링) 판정 ──
// 손가락으로 일부러 빠르게 눌러도 떼었다 다시 누르는 데 보통 60ms 넘게 걸린다.
// 떼고 나서 아주 짧은 시간 안에 다시 눌리면 스위치가 튀는 고장(채터링)일 가능성이 크다.
export const CHATTER_MS = { key: 40, mouse: 80 };

/** 떼고(up) 다시 누르기(down)까지 간격 → 의심 여부 */
export const isChatter = (gapMs, limit) => gapMs >= 0 && gapMs < limit;

// ── 마우스 ──
export const MOUSE_BUTTONS = [
  [0, '왼쪽'],
  [1, '가운데(휠)'],
  [2, '오른쪽'],
  [3, '뒤로'],
  [4, '앞으로'],
];

/**
 * 같은 버튼을 연달아 누른 간격(이전 누름 → 이번 누름) → 'chatter'(고장 의심) | 'double'(더블클릭) | 'single'
 * 더블클릭으로 보는 최대 간격은 운영체제 기본값(약 500ms)에 맞춘다.
 */
export function clickKind(intervalMs, limit = CHATTER_MS.mouse) {
  if (!(intervalMs >= 0)) return 'single';
  if (intervalMs < limit) return 'chatter';
  if (intervalMs <= 500) return 'double';
  return 'single';
}

/** 'ms' 표시 (1초 넘으면 초) */
export const fmtMs = (ms) => (ms >= 1000 ? `${(ms / 1000).toFixed(1)}초` : `${Math.round(ms)}ms`);
