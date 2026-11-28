import test from 'node:test';
import assert from 'node:assert/strict';
import { GUIDES } from './guidesData.js';
import { NOT_FOUND_META, PAGE_META } from './pageMeta.js';

test('All page and guide titles stay <= 60 chars and descriptions within 50-160 chars', () => {
  const entries = [
    ...Object.entries(PAGE_META).map(([k, v]) => ({ name: k, title: v.title, desc: v.description })),
    { name: '404', title: NOT_FOUND_META.title, desc: NOT_FOUND_META.description },
    ...GUIDES.map((g) => ({ name: `guide:${g.id}`, title: g.seoTitle || g.title, desc: g.summary })),
  ];
  for (const e of entries) {
    assert.ok(e.title.length > 0 && e.title.length <= 60, `${e.name} title too long (${e.title.length}): ${e.title}`);
    assert.ok(
      e.desc.length >= 50 && e.desc.length <= 160,
      `${e.name} description out of 50-160 range (${e.desc.length}): ${e.desc}`,
    );
  }
});
