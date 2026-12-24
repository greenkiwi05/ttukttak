// 엑셀(.xlsx)·CSV 읽기와 간단한 .xlsx 쓰기 (순수 함수, 브라우저 안에서만).
// xlsx는 XML 파일 묶음(zip)이라 fflate로 풀고 필요한 부분만 읽는다. 서식·수식은 다루지 않고 셀에 보이는 값만 쓴다.
import { unzipSync, zipSync, strToU8, strFromU8 } from 'fflate';

// 열 이름 계산은 가벼운 화면 코드에서도 쓰도록 따로 둔다
import { colName, colIndex } from './xlsx-col.js';
export { colName, colIndex };

const unescapeXml = (s) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/_x([0-9a-f]{4})_/gi, (_, h) => String.fromCharCode(parseInt(h, 16))) // 엑셀이 줄바꿈(CR) 등을 _x000D_로 적는다
    .replace(/\r\n?/g, '\n');
const escapeXml = (s) =>
  String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); // XML에 넣을 수 없는 제어 문자

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`));
  return m ? unescapeXml(m[1]) : null;
};
/** <si>·<is> 안의 글자 (서식이 섞인 글은 조각을 이어 붙이고, 일본어 읽기(rPh)는 뺀다) */
const textOf = (xml) => [...xml.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t(?:\s[^>]*)?\/>/g)].map((m) => unescapeXml(m[1] ?? '')).join('');

// ── .xlsx 읽기 ──
/**
 * @param {Uint8Array} bytes
 * @returns {{ name: string, rows: string[][] }[]} 시트별 셀 값 (빈 셀은 '')
 */
export function readXlsx(bytes) {
  let files;
  try { files = unzipSync(bytes); } catch { throw new Error('NOT_XLSX'); }
  const get = (p) => (files[p] ? strFromU8(files[p]) : null);
  const wb = get('xl/workbook.xml');
  if (!wb) throw new Error('NOT_XLSX');

  const shared = [];
  const ss = get('xl/sharedStrings.xml');
  if (ss) for (const m of ss.matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)) shared.push(textOf(m[1] ?? ''));

  const rels = {};
  for (const m of (get('xl/_rels/workbook.xml.rels') ?? '').matchAll(/<Relationship\b[^>]*>/g)) {
    const id = attr(m[0], 'Id'), target = attr(m[0], 'Target');
    if (id && target) rels[id] = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`;
  }

  const sheets = [];
  for (const m of wb.matchAll(/<sheet\b[^>]*>/g)) {
    const name = attr(m[0], 'name') ?? `Sheet${sheets.length + 1}`;
    const xml = get(rels[attr(m[0], 'r:id')] ?? '');
    if (xml === null) continue;
    sheets.push({ name, rows: readSheet(xml, shared) });
  }
  return sheets;
}

function readSheet(xml, shared) {
  const rows = [];
  let rIdx = -1;
  for (const rm of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const rAttr = attr(rm[0].slice(0, rm[0].indexOf('>') + 1), 'r');
    rIdx = rAttr ? Number(rAttr) - 1 : rIdx + 1;
    const row = [];
    let cIdx = -1;
    for (const cm of (rm[2] ?? '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const open = cm[0].slice(0, cm[0].indexOf('>') + 1);
      const ref = attr(open, 'r');
      cIdx = ref ? colIndex(ref.replace(/\d+/g, '')) : cIdx + 1;
      const t = attr(open, 't');
      const body = cm[2] ?? '';
      const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
      let val = '';
      if (t === 's') val = shared[Number(v)] ?? '';
      else if (t === 'inlineStr') val = textOf(body.match(/<is>([\s\S]*?)<\/is>/)?.[1] ?? '');
      else if (t === 'b') val = v === '1' ? 'TRUE' : v === '0' ? 'FALSE' : '';
      else if (v !== undefined) val = unescapeXml(v);
      row[cIdx] = val;
    }
    rows[rIdx] = Array.from(row, (x) => x ?? '');
  }
  return Array.from(rows, (r) => r ?? []);
}

// ── CSV 읽기 ──
/** UTF-8이 아니면 한국어 윈도우 엑셀이 저장하는 EUC-KR(CP949)로 읽는다 */
export function decodeText(bytes) {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^﻿/, ''); }
  catch { return new TextDecoder('euc-kr').decode(bytes); }
}

/** CSV → 행 목록 (따옴표 안의 쉼표·줄바꿈, "" 이스케이프 처리. 탭으로 나뉜 글이면 탭 기준) */
export function parseCsv(text) {
  const t = String(text ?? '').replace(/\r\n?/g, '\n');
  const first = t.slice(0, t.indexOf('\n') < 0 ? t.length : t.indexOf('\n'));
  const sep = first.includes('\t') && !first.includes(',') ? '\t' : ',';
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"' && cell === '') q = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** 파일 이름으로 형식을 골라 읽기 */
export function readTable(fileName, bytes) {
  const ext = String(fileName).toLowerCase().split('.').pop();
  if (ext === 'csv' || ext === 'tsv' || ext === 'txt') return [{ name: fileName.replace(/\.[^.]+$/, ''), rows: parseCsv(decodeText(bytes)) }];
  if (ext === 'xls') throw new Error('OLD_XLS');
  return readXlsx(bytes);
}

// ── .xlsx 쓰기 ──
/** 셀 서식 번호: 0 기본, 1 줄바꿈·위 정렬, 2 굵게(제목), 3 빨간 굵게 */
export const STYLE = { plain: 0, wrap: 1, bold: 2, red: 3 };
const STYLES_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<fonts count="3"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><name val="맑은 고딕"/></font><font><b/><sz val="11"/><color rgb="FFC92A2A"/><name val="맑은 고딕"/></font></fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  '</styleSheet>';

/**
 * @param {{ sheetName?: string, rows: (string|number|{v:string|number,s?:number}|null)[][], widths?: number[] }} opt
 * @returns {Uint8Array}
 */
export function writeXlsx({ sheetName = 'Sheet1', rows, widths = [] }) {
  const name = escapeXml(String(sheetName).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Sheet1');
  const cols = widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : '';
  const data = rows
    .map((row, r) => {
      const cells = row
        .map((c, ci) => {
          if (c === null || c === undefined || c === '') return '';
          const { v, s = 0 } = typeof c === 'object' ? c : { v: c };
          const ref = `${colName(ci)}${r + 1}`;
          const st = s ? ` s="${s}"` : '';
          return typeof v === 'number' && Number.isFinite(v)
            ? `<c r="${ref}"${st}><v>${v}</v></c>`
            : `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${escapeXml(v)}</t></is></c>`;
        })
        .join('');
      return `<row r="${r + 1}">${cells}</row>`;
    })
    .join('');
  const NS = 'http://schemas.openxmlformats.org';
  const files = {
    '[Content_Types].xml':
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="${NS}/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>` +
      `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
      `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
      `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets><sheet name="${name}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${NS}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${NS}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': STYLES_XML,
    'xl/worksheets/sheet1.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${NS}/spreadsheetml/2006/main">${cols}<sheetData>${data}</sheetData></worksheet>`,
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])));
}
