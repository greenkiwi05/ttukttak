import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { colName, colIndex, readXlsx, writeXlsx, parseCsv, decodeText, readTable } from '../src/lib/xlsx.js';

test('열 이름 ↔ 번호', () => {
  assert.deepEqual([0, 25, 26, 27, 701, 702].map(colName), ['A', 'Z', 'AA', 'AB', 'ZZ', 'AAA']);
  for (const i of [0, 3, 25, 26, 100, 702]) assert.equal(colIndex(colName(i)), i);
});

test('쓴 엑셀을 다시 읽으면 값이 같다 (줄바꿈·특수문자·빈 칸·숫자)', () => {
  const rows = [
    [{ v: '이름', s: 2 }, { v: '글', s: 2 }, { v: '바이트', s: 2 }],
    ['김<하나>', { v: '첫 줄\n둘째 줄 & "인용"', s: 1 }, 12],
    ['', '', { v: 30, s: 3 }],
    ['이\u0001상한 글자', 'ok'],
  ];
  const back = readXlsx(writeXlsx({ sheetName: '결과/시트', rows, widths: [10, 60, 10] }));
  assert.equal(back.length, 1);
  assert.equal(back[0].name, '결과 시트');
  assert.deepEqual(back[0].rows, [['이름', '글', '바이트'], ['김<하나>', '첫 줄\n둘째 줄 & "인용"', '12'], ['', '', '30'], ['이상한 글자', 'ok']]);
});

test('엑셀이 저장한 형식: 공유 문자열·서식 섞인 글·_x000D_·건너뛴 칸·여러 시트', () => {
  const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const files = {
    'xl/workbook.xml': `<workbook ${NS} xmlns:r="r"><sheets><sheet name="1반" sheetId="1" r:id="rId1"/><sheet name="2반 &amp; 3반" sheetId="2" r:id="rId2"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml"/></Relationships>',
    'xl/sharedStrings.xml': `<sst ${NS}><si><t>이름</t></si><si><r><rPr><b/></rPr><t>굵은 </t></r><r><t xml:space="preserve">글_x000D_
다음 줄</t></r></si><si><t/></si></sst>`,
    'xl/worksheets/sheet1.xml': `<worksheet ${NS}><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="3"><c r="B3"><v>3.5</v></c><c r="C3" t="inlineStr"><is><t>인라인</t></is></c><c r="D3" t="b"><v>1</v></c></row></sheetData></worksheet>`,
    'xl/worksheets/sheet2.xml': `<worksheet ${NS}><sheetData><row r="1"><c r="A1" t="s"><v>2</v></c><c r="B1" t="str"><v>수식 결과</v></c></row></sheetData></worksheet>`,
  };
  const s = readXlsx(zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)]))));
  assert.deepEqual(s.map((x) => x.name), ['1반', '2반 & 3반']);
  assert.deepEqual(s[0].rows, [['이름', '', '굵은 글\n다음 줄'], [], ['', '3.5', '인라인', 'TRUE']]);
  assert.deepEqual(s[1].rows, [['', '수식 결과']]);
});

test('엑셀이 아닌 파일·옛 xls', () => {
  assert.throws(() => readXlsx(new Uint8Array([1, 2, 3])), /NOT_XLSX/);
  assert.throws(() => readTable('성적.xls', new Uint8Array([0xd0, 0xcf])), /OLD_XLS/);
});

test('CSV: 따옴표·줄바꿈·탭, UTF-8과 EUC-KR', () => {
  assert.deepEqual(parseCsv('번호,글\r\n1,"쉼표, 있는 글"\n2,"줄\n바꿈 ""인용"""\n'), [['번호', '글'], ['1', '쉼표, 있는 글'], ['2', '줄\n바꿈 "인용"']]);
  assert.deepEqual(parseCsv('a\tb\nc\td'), [['a', 'b'], ['c', 'd']]);
  assert.equal(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0xed, 0x95, 0x9c])), '한');
  assert.equal(decodeText(new Uint8Array([0xc7, 0xd1, 0xb1, 0xdb])), '한글'); // EUC-KR
  assert.deepEqual(readTable('명단.csv', strToU8('이름,글\n가,나'))[0].rows, [['이름', '글'], ['가', '나']]);
});
