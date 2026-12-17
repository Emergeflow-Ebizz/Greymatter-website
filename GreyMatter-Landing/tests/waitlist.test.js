import assert from 'node:assert/strict';
import test from 'node:test';
import { createHandler } from '../api/waitlist.js';

let ip = 0;
async function call(body, { save = async () => {}, method = 'POST', type = 'application/json', from = `10.0.0.${ip += 1}` } = {}) {
  const saved = [];
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(text) { this.body = JSON.parse(text); } };
  await createHandler(async (e) => { await save(e); saved.push(e); })({ method, headers: { 'content-type': type, 'x-forwarded-for': from }, body }, res);
  return { status: res.statusCode, body: res.body, saved };
}

test('saves a valid address, trimmed and in lower case', async () => {
  const r = await call({ email: '  Ananya@Clinic.IN ' });
  assert.equal(r.status, 200);
  assert.deepEqual(r.saved, ['ananya@clinic.in']);
});

test('refuses anything that is not an email address', async () => {
  for (const email of ['', 'nope', 'a@b', 'a b@c.in', `${'x'.repeat(250)}@c.in`, 5, null, { a: 1 }]) {
    const r = await call({ email });
    assert.equal(r.status, 400, String(email));
    assert.deepEqual(r.saved, []);
  }
  assert.equal((await call('{broken')).status, 400);
  assert.equal((await call(null)).status, 400);
});

test('a filled hidden field looks accepted but saves nothing', async () => {
  const r = await call({ email: 'bot@spam.com', website: 'x' });
  assert.equal(r.status, 200);
  assert.deepEqual(r.saved, []);
});

test('only takes JSON posts', async () => {
  assert.equal((await call({}, { method: 'GET' })).status, 405);
  assert.equal((await call({ email: 'a@b.in' }, { type: 'text/plain' })).status, 415);
});

test('says so, without details, when saving fails', async () => {
  const r = await call({ email: 'a@b.in' }, { save: async () => { throw new Error('password=secret'); } });
  assert.equal(r.status, 503);
  assert.doesNotMatch(r.body.error, /secret/);
});

test('slows down one sender', async () => {
  let last;
  for (let i = 0; i < 11; i += 1) last = await call({ email: `a${i}@b.in` }, { from: '9.9.9.9' });
  assert.equal(last.status, 429);
});
