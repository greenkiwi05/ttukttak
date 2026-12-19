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
