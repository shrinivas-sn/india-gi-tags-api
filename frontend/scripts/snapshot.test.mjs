import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scriptsDir = fileURLToPath(new URL('.', import.meta.url));
const dataDir = new URL('../../data/gi/', import.meta.url);
const read = (name) => JSON.parse(fs.readFileSync(fileURLToPath(new URL(name, dataDir)), 'utf8'));

test('build-snapshot creates bounded snapshot matching stored IP India metadata', () => {
  execFileSync(process.execPath, ['build-snapshot.mjs'], { cwd: scriptsDir, stdio: 'pipe' });

  const meta = read('meta.json');
  const tags = read('tags.json');
  const snapshot = JSON.parse(
    fs.readFileSync(fileURLToPath(new URL('../src/generated/snapshot.json', import.meta.url)), 'utf8'),
  );

  assert.equal(tags.length, meta.count);
  assert.equal(snapshot.meta.count, meta.count);
  assert.equal(snapshot.meta.source_sha256, meta.source_sha256);
  assert.equal(snapshot.states.length, meta.state_count);
  assert.equal(snapshot.categories.length, 5);
  assert.equal(snapshot.featured_tags.length, 25);

  const darjeeling = snapshot.featured_tags.find((t) => t.name.includes('Darjeeling Tea'));
  assert.ok(darjeeling);
  assert.ok(darjeeling.states.includes('West Bengal'));

  const kolhapuri = snapshot.featured_tags.find((t) => t.name.includes('Kolhapuri Chappal'));
  assert.ok(kolhapuri);
  assert.deepEqual(kolhapuri.states, ['Karnataka', 'Maharashtra']);

  assert.ok(JSON.stringify(snapshot).length < 150_000, 'snapshot.json exceeded 150 KB');
});
