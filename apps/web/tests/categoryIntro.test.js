import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORY_INTRO } from '../src/data/categoryIntro.js';
import { CATEGORIES, toolsIn } from '../src/data/tools.js';

test('카테고리마다 소개글이 있고, 그 카테고리의 도구를 빠짐없이 한 번씩 소개', () => {
  for (const key of Object.keys(CATEGORIES)) {
    const intro = CATEGORY_INTRO[key];
    assert.ok(intro, `${key} 소개글 없음`);
    assert.ok(intro.intro.length > 40, `${key} intro가 짧음`);
    assert.ok(intro.tips.length >= 2, `${key} tips 부족`);
    const listed = intro.groups.flatMap((g) => g.items.map(([slug]) => slug));
    const live = toolsIn(key).map((t) => t.slug);
    assert.deepEqual([...listed].sort(), [...live].sort(), `${key}: 소개글 도구 목록이 카테고리와 다름`);
    for (const [, text] of intro.groups.flatMap((g) => g.items)) assert.ok(text.length > 10);
  }
  assert.deepEqual(Object.keys(CATEGORY_INTRO).sort(), Object.keys(CATEGORIES).sort());
});
