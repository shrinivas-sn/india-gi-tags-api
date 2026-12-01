import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

async function getJson(server, path) {
  const { port } = server.address();
  const res = await fetch(`http://127.0.0.1:${port}${path}`);
  return { status: res.status, json: await res.json() };
}

describe('known-truths (independent secondary sources)', () => {
  let server;

  before(async () => {
    const { app } = createApp({ rateLimit: false, quiet: true });
    server = app.listen(0, '127.0.0.1');
    await new Promise((r) => server.once('listening', r));
  });

  after(async () => {
    await new Promise((r) => server.close(r));
  });

  // Source: https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India
  // Quote: "1 1 & 2 Darjeeling Tea Agricultural West Bengal 2004–05"
  it('App no 1 is Darjeeling Tea (Agricultural, West Bengal)', async () => {
    const { status, json } = await getJson(server, '/v1/gi/1');
    assert.equal(status, 200);
    assert.match(json.data.name, /darjeeling tea/i);
    assert.equal(json.data.goods, 'Agricultural');
    assert.ok(json.data.states.includes('West Bengal'));
  });

  // Source: https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India
  // Quote: "3 4 Pochampally sari Handicraft Telangana 2004–05"
  it('App no 4 is Pochampally Ikat/sari (Handicraft, Telangana)', async () => {
    const { status, json } = await getJson(server, '/v1/gi/4');
    assert.equal(status, 200);
    assert.match(json.data.name, /pochampally/i);
    assert.equal(json.data.goods, 'Handicraft');
    assert.ok(json.data.states.includes('Telangana'));
  });

  // Source: https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India
  // Quote: "9 11 Mysore silk Handicraft Karnataka 2004–05"
  it('App no 11 is Mysore Silk (Handicraft, Karnataka)', async () => {
    const { status, json } = await getJson(server, '/v1/gi/11');
    assert.equal(status, 200);
    assert.match(json.data.name, /mysore silk/i);
    assert.equal(json.data.goods, 'Handicraft');
    assert.ok(json.data.states.includes('Karnataka'));
  });

  // Source: https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India
  // Quote: "12 15 Kancheepuram Silk Handicraft Tamil Nadu 2004–05"
  it('App no 15 is Kancheepuram Silk (Handicraft, Tamil Nadu)', async () => {
    const { status, json } = await getJson(server, '/v1/gi/15');
    assert.equal(status, 200);
    assert.match(json.data.name, /kancheepuram silk/i);
    assert.equal(json.data.goods, 'Handicraft');
    assert.ok(json.data.states.includes('Tamil Nadu'));
  });

  // Source: https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India
  // Quote: "20 25 Kangra Tea Agricultural Himachal Pradesh 2004–05"
  it('App no 25 is Kangra Tea (Agricultural, Himachal Pradesh)', async () => {
    const { status, json } = await getJson(server, '/v1/gi/25');
    assert.equal(status, 200);
    assert.match(json.data.name, /kangra tea/i);
    assert.equal(json.data.goods, 'Agricultural');
    assert.ok(json.data.states.includes('Himachal Pradesh'));
  });
});
