import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GUIDES, getGuide, guidesForTool, relatedGuides } from '../src/data/guides.js';
import { getTool } from '../src/data/tools.js';

test('가이드 목록이 올바르다', () => {
  const slugs = GUIDES.map((g) => g.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'slug 중복');
  for (const g of GUIDES) {
    assert.match(g.slug, /^[a-z0-9-]+$/, g.slug);
    assert.match(g.date, /^\d{4}-\d{2}-\d{2}$/, g.slug);
    const n = [...g.description].length;
    assert.ok(n >= 70 && n <= 100, `${g.slug} 설명 ${n}자 (70~100자)`);
    assert.ok(g.tools.length >= 1, g.slug);
    for (const t of g.tools) assert.equal(getTool(t)?.status, 'live', `${g.slug}: ${t} 도구가 없거나 live가 아님`);
    assert.ok(fs.existsSync(new URL(`../src/pages/guides/${g.slug}.astro`, import.meta.url)), `${g.slug}.astro 없음`);
  }
});

test('관련 가이드 찾기', () => {
  assert.equal(getGuide('없는글'), undefined);
  assert.ok(guidesForTool('heic-to-jpg').some((g) => g.slug === 'iphone-files-on-windows'));
  const r = relatedGuides('iphone-files-on-windows', 3);
  assert.equal(r.length, 3);
  assert.ok(!r.some((g) => g.slug === 'iphone-files-on-windows'));
  assert.equal(r[0].slug, 'image-size-basics'); // 같은 도구(heic-to-jpg, image-compress)를 가장 많이 다룸
});
