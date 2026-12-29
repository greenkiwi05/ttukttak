import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NEXT_TOOLS, nextFor } from '../src/data/nextTools.js';
import { TOOLS, getTool, liveTools } from '../src/data/tools.js';

test('모든 live 도구에 이어서 쓸 도구가 2개씩 (live, 자기 자신 아님)', () => {
  for (const t of liveTools()) {
    const n = nextFor(t.slug, getTool);
    assert.equal(n.length, 2, `${t.slug}: ${n.length}개`);
    for (const x of n) {
      assert.notEqual(x.tool.slug, t.slug);
      assert.ok(x.why.length >= 6 && x.why.length <= 30, `${t.slug}: 설명 길이 ${x.why}`);
    }
  }
});

test('목록에 있는 slug는 모두 등록된 도구', () => {
  for (const [slug, list] of Object.entries(NEXT_TOOLS)) {
    assert.ok(TOOLS.some((t) => t.slug === slug), `없는 도구: ${slug}`);
    for (const [s] of list) assert.equal(getTool(s)?.status, 'live', `${slug} → ${s}`);
  }
});

test('많이 찾는 도구: 모두 공개된 도구, 카테고리 안에서 앞에 온다', async () => {
  const { POPULAR, popularTools, toolsIn, getTool } = await import('../src/data/tools.js');
  assert.equal(popularTools().length, POPULAR.length);
  assert.equal(new Set(POPULAR).size, POPULAR.length);
  for (const slug of POPULAR) {
    const list = toolsIn(getTool(slug).category).map((t) => t.slug);
    const before = list.slice(0, list.indexOf(slug));
    assert.ok(before.every((s) => POPULAR.includes(s)), `${slug} 앞에 인기 도구가 아닌 도구가 있음`);
  }
});
