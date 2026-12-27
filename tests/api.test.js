import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../src/index.js';

// Small in-memory stand-in for the D1 binding.
function d1() {
  const sql = new DatabaseSync(':memory:');
  for (const f of fs.readdirSync('migrations').sort()) sql.exec(fs.readFileSync('migrations/' + f, 'utf8'));
  sql.exec("INSERT INTO members (token_hash, code, created_at) VALUES ('root','ROOTCODE',0)");
  const prepare = (q) => {
    let args = [];
    const st = {
      bind: (...a) => { args = a; return st; },
      first: async () => sql.prepare(q).get(...args) ?? null,
      all: async () => ({ results: sql.prepare(q).all(...args) }),
      run: async () => { const r = sql.prepare(q).run(...args); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; }
    };
    return st;
  };
  return { sql, prepare, batch: async (list) => Promise.all(list.map((s) => s.all())) };
}

function setup() {
  const env = { DB: d1(), SECRET: 'test-secret', ADMIN_PASSWORD: 'test-pass' };
  const call = async (method, path, { body, jar, ip = '1.1.1.1', origin, e = env } = {}) => {
    const headers = { 'cf-connecting-ip': ip };
    if (method !== 'GET') headers['content-type'] = 'application/json';
    if (jar) headers.cookie = jar;
    if (origin) headers.origin = origin;
    const r = await worker.fetch(new Request('https://x.test' + path, { method, headers, body: body && JSON.stringify(body) }), e);
    const text = await r.text();
    let data; try { data = JSON.parse(text); } catch { data = text; }
    return { status: r.status, data, cookie: (r.headers.get('set-cookie') || '').split(';')[0] };
  };
  const join = async (code, ip) => (await call('POST', '/api/join', { body: { code }, ip })).cookie;
  const inviterWithFive = async (ip) => {
    const jar = await join('ROOTCODE', ip);
    await call('POST', '/api/code', { jar, body: {} });
    const { code } = (await call('GET', '/api/me', { jar })).data;
    for (let i = 0; i < 5; i++) await join(code, ip);
    return jar;
  };
  return { env, call, join, inviterWithFive };
}

test('public pages are open and member data is protected', async () => {
  const { call } = setup();
  for (const p of ['/', '/how', '/rules', '/faq', '/privacy', '/about', '/contact', '/admin']) assert.equal((await call('GET', p)).status, 200);
  assert.equal((await call('GET', '/api/posts')).status, 401);
  assert.equal((await call('GET', '/api/admin/data')).status, 401);
  assert.equal((await call('POST', '/api/join', { body: { code: 'NOPE' } })).status, 404);
});

test('phone opens after five referrals and stays unique across formats', async () => {
  const { call, join, inviterWithFive } = setup();
  const early = await join('ROOTCODE', '9.9.9.9');
  assert.equal((await call('POST', '/api/phone', { jar: early, body: { phone: '0612345678' } })).status, 403);
  const a = await inviterWithFive('1.1.1.1');
  const b = await inviterWithFive('2.2.2.2');
  assert.equal((await call('POST', '/api/phone', { jar: a, body: { phone: '0612345678' } })).status, 200);
  for (const phone of ['+212612345678', '+212 0612345678', '00212 (0) 612345678']) {
    assert.equal((await call('POST', '/api/phone', { jar: b, body: { phone } })).status, 409, phone);
  }
  assert.equal((await call('POST', '/api/phone', { jar: b, body: { phone: '+21261234567' } })).status, 400);
});

test('parallel admin guesses cannot exceed the limit', async () => {
  const { call } = setup();
  const all = await Promise.all(Array.from({ length: 40 }, () => call('POST', '/api/admin/login', { body: { password: 'x' } })));
  assert.equal(all.filter((r) => r.status === 401).length, 8);
  assert.equal(all.filter((r) => r.status === 429).length, 32);
});

test('missing secrets fail closed', async () => {
  const { env, call } = setup();
  const noPass = { DB: env.DB, SECRET: 's' };
  const noSecret = { DB: env.DB, ADMIN_PASSWORD: 'p' };
  assert.equal((await call('POST', '/api/admin/login', { body: { password: '' }, e: noPass })).status, 503);
  assert.equal((await call('POST', '/api/join', { body: { code: 'ROOTCODE' }, e: noSecret })).status, 503);
});

test('admin posts, finance, origin check and session expiry', async () => {
  const { env, call } = setup();
  const jar = (await call('POST', '/api/admin/login', { body: { password: 'test-pass' } })).cookie;
  assert.equal((await call('POST', '/api/admin/post', { jar, origin: 'https://evil.test', body: { body: 'x' } })).status, 403);
  await call('POST', '/api/admin/post', { jar, body: { body: 'hello' } });
  for (const amount of [0.1, 0.2]) await call('POST', '/api/admin/finance', { jar, body: { kind: 'income', amount, note: 'n' } });
  assert.equal((await call('POST', '/api/admin/finance', { jar, body: { kind: 'income', amount: 0.001, note: 'n' } })).status, 400);
  let data = (await call('GET', '/api/admin/data', { jar })).data;
  assert.equal(data.finance.income, 0.3);
  assert.equal(data.posts.length, 1);
  await call('DELETE', '/api/admin/post', { jar, body: { id: data.posts[0].id } });
  await call('DELETE', '/api/admin/finance', { jar, body: { id: data.financeEntries[0].id } });
  data = (await call('GET', '/api/admin/data', { jar })).data;
  assert.equal(data.posts.length, 0);
  assert.equal(data.financeEntries.length, 1);
  env.DB.sql.exec('UPDATE admin_sessions SET expires = 0');
  assert.equal((await call('GET', '/api/admin/data', { jar })).status, 401);
});

test('ads are served from a separate origin only', async () => {
  const { env, call } = setup();
  const get = (url) => worker.fetch(new Request(url), env);
  const home = (await call('GET', '/')).data;
  assert.match(home, /src="https:\/\/golden-number\.pages\.dev\/ad\/banner"/);
  assert.doesNotMatch(home, /bauval/);
  assert.doesNotMatch((await call('GET', '/admin')).data, /\/ad\//);
  assert.equal((await call('GET', '/ad/banner')).status, 404);
  assert.match(await (await get('https://golden-number.pages.dev/ad/banner')).text(), /bauval/);
  for (const path of ['/', '/admin', '/api/me']) assert.equal((await get('https://golden-number.pages.dev' + path)).status, 302);
});
