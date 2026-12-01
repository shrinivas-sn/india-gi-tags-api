import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/app.js';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

async function withServer(options = {}, fn) {
  const { app } = createApp({ rateLimit: false, quiet: true, ...options });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('GET / and GET /health return 200 with CORS, API metadata, and real count', async () => {
  await withServer({}, async (baseUrl) => {
    for (const route of ['/', '/health']) {
      const res = await fetch(`${baseUrl}${route}`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('access-control-allow-origin'), '*');
      const body = await res.json();
      assert.equal(body.success, true);
      assert.equal(body.data.status, 'operational');
      assert.equal(body.data.coverage.total_tags, 684);
      assert.match(body.meta.attribution, /ipindia\.gov\.in/i);
    }
  });
});

test('GET /v1/gi filters by state (including multi-state), goods, search query q, and pagination', async () => {
  await withServer({}, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/v1/gi?state=Maharashtra&goods=Handicraft`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), '*');
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.data.length > 0);
    assert.ok(body.data.every((item) => item.states.includes('Maharashtra') && item.goods === 'Handicraft'));
    assert.ok(body.data.some((item) => item.name === 'Kolhapuri Chappal'));
    assert.equal(body.meta.count, body.data.length);
    assert.ok(body.meta.total_matched >= body.data.length);

    const searchRes = await fetch(`${baseUrl}/v1/gi?q=Darjeeling`);
    assert.equal(searchRes.status, 200);
    const searchBody = await searchRes.json();
    assert.ok(searchBody.data.some((item) => /Darjeeling Tea/i.test(item.name)));
  });
});

test('GET /v1/gi validates bad params (400) and unknown enum values (404 with valid options)', async () => {
  await withServer({}, async (baseUrl) => {
    const badLimit = await fetch(`${baseUrl}/v1/gi?limit=500`);
    assert.equal(badLimit.status, 400);
    const badLimitBody = await badLimit.json();
    assert.equal(badLimitBody.success, false);
    assert.equal(badLimitBody.error.code, 'INVALID_PARAM');

    const badArray = await fetch(`${baseUrl}/v1/gi?state=Kerala&state=Goa`);
    assert.equal(badArray.status, 400);
    assert.equal((await badArray.json()).error.code, 'INVALID_PARAM');

    const badCalendarDate = await fetch(`${baseUrl}/v1/gi?filed_after=2024-02-30`);
    assert.equal(badCalendarDate.status, 400);
    assert.equal((await badCalendarDate.json()).error.code, 'INVALID_PARAM');

    const badState = await fetch(`${baseUrl}/v1/gi?state=Atlantis`);
    assert.equal(badState.status, 404);
    const badStateBody = await badState.json();
    assert.equal(badStateBody.success, false);
    assert.equal(badStateBody.error.code, 'UNKNOWN_STATE');
    assert.match(badStateBody.error.message, /Kerala/);

    const badGoods = await fetch(`${baseUrl}/v1/gi?goods=Software`);
    assert.equal(badGoods.status, 404);
    const badGoodsBody = await badGoods.json();
    assert.equal(badGoodsBody.error.code, 'UNKNOWN_GOODS_CATEGORY');
    assert.match(badGoodsBody.error.message, /Handicraft/);
  });
});

test('GET /v1/gi/:appNo looks up exact and compound application numbers and returns 404 on miss', async () => {
  await withServer({}, async (baseUrl) => {
    const res1 = await fetch(`${baseUrl}/v1/gi/1055`);
    assert.equal(res1.status, 200);
    const body1 = await res1.json();
    assert.equal(body1.data.name, 'Andaman Karen Musley Rice');

    const resCompound = await fetch(`${baseUrl}/v1/gi/115`);
    assert.equal(resCompound.status, 200);
    assert.equal((await resCompound.json()).data.name, 'Assam (Orthodox)');

    const miss = await fetch(`${baseUrl}/v1/gi/999999`);
    assert.equal(miss.status, 404);
    assert.equal((await miss.json()).error.code, 'NOT_FOUND');
  });
});

test('GET /v1/gi/abc returns 400 INVALID_PARAM', async () => {
  await withServer({}, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/v1/gi/abc`);
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'INVALID_PARAM');
  });
});

test('GET /v1/states, /v1/categories, and /v1/meta return aggregated registry views', async () => {
  await withServer({}, async (baseUrl) => {
    const statesRes = await fetch(`${baseUrl}/v1/states`);
    assert.equal(statesRes.status, 200);
    const statesBody = await statesRes.json();
    assert.equal(statesBody.data.length, 34);
    assert.ok(statesBody.data.every((s) => typeof s.total_count === 'number' && s.total_count > 0));

    const catRes = await fetch(`${baseUrl}/v1/categories`);
    assert.equal(catRes.status, 200);
    const catBody = await catRes.json();
    assert.equal(catBody.data.length, 5);
    const totalFromCats = catBody.data.reduce((sum, c) => sum + c.count, 0);
    assert.equal(totalFromCats, 684);

    const metaRes = await fetch(`${baseUrl}/v1/meta`);
    assert.equal(metaRes.status, 200);
    const metaBody = await metaRes.json();
    assert.equal(metaBody.data.count, 684);
    assert.match(metaBody.data.source_sha256, /^[a-f0-9]{64}$/);
  });
});

test('Unknown /v1 routes return JSON 404 and rate limiter returns 429 envelope', async () => {
  await withServer({ rateLimit: true, rateLimitMax: 2 }, async (baseUrl) => {
    const nf = await fetch(`${baseUrl}/v1/does-not-exist`);
    assert.equal(nf.status, 404);
    assert.match(nf.headers.get('content-type') || '', /application\/json/i);
    assert.equal((await nf.json()).error.code, 'NOT_FOUND');

    await fetch(`${baseUrl}/v1/categories`);
    const limited = await fetch(`${baseUrl}/v1/categories`);
    assert.equal(limited.status, 429);
    const limitedBody = await limited.json();
    assert.equal(limitedBody.success, false);
    assert.equal(limitedBody.error.code, 'RATE_LIMITED');
  });
});

test('api.json declares valid schema and pre-deploy defaults', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'api.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 1);
  assert.equal(manifest.slug, 'india-gi-tags');
  assert.ok(manifest.source.name && manifest.source.url && manifest.source.license);
  assert.ok(Array.isArray(manifest.not_provided) && manifest.not_provided.length >= 1);
  assert.equal(manifest.deploy.health_path, '/health');
  assert.ok(Array.isArray(manifest.routes));
});
