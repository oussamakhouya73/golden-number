// Applies the migrations to a fresh database and exercises the rules as a visitor and as the admin.
// Needs a PostgreSQL superuser connection in DATABASE_URL.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import pg from 'pg';

const base = new URL(process.env.DATABASE_URL || 'postgres://postgres:postgres@127.0.0.1:5433/postgres');
const dbName = 'gn_test_' + process.pid;
let server, pool;

before(async () => {
  server = new pg.Client({ connectionString: base.href });
  await server.connect();
  await server.query(`create database ${dbName}`);
  const url = new URL(base);
  url.pathname = '/' + dbName;
  pool = new pg.Pool({ connectionString: url.href, max: 12 });
  await pool.query(await readFile(new URL('shim.sql', import.meta.url), 'utf8'));
  const dir = new URL('../migrations/', import.meta.url);
  for (const file of (await readdir(dir)).sort()) await pool.query(await readFile(new URL(file, dir), 'utf8'));
});

after(async () => {
  await pool?.end();
  await server.query(`drop database ${dbName}`);
  await server.end();
});

let ips = 10;
const newIp = () => `10.0.${Math.floor(ips / 250)}.${ips++ % 250}`;

// A browser: its own auth user and address. Every call runs like a request through Supabase.
async function visitor({ name, ip = newIp(), anonymous = true } = {}) {
  const uid = crypto.randomUUID();
  await pool.query('insert into auth.users values ($1)', [uid]);
  async function sql(text, params = [], role = 'authenticated') {
    const client = await pool.connect();
    try {
      await client.query('begin');
      await client.query(`set local role ${role}`);
      await client.query(`select set_config('request.jwt.claims', $1, true), set_config('request.headers', $2, true)`, [
        JSON.stringify({ sub: uid, is_anonymous: anonymous }), JSON.stringify({ 'cf-connecting-ip': ip })
      ]);
      const res = await client.query(text, params);
      await client.query('commit');
      return res.rows;
    } catch (e) {
      await client.query('rollback');
      throw e;
    } finally {
      client.release();
    }
  }
  const rpc = async (fn, ...args) =>
    (await sql(`select public.${fn}(${args.map((_, i) => '$' + (i + 1)).join(',')}) as r`, args))[0].r;
  if (name) assert.equal((await rpc('set_name', name)).ok, true);
  return { uid, ip, sql, rpc };
}

async function makeAdmin() {
  const admin = await visitor({ anonymous: false });
  await pool.query('insert into public.admins values ($1)', [admin.uid]);
  return admin;
}

// Opens the big contest and returns the administrator with a root invite code.
let shared;
async function world() {
  if (shared) return shared;
  const admin = await makeAdmin();
  await admin.rpc('admin_set_contest_status', 'free', 'open');
  await admin.rpc('admin_set_contest_status', 'grand', 'open');
  const root = (await admin.rpc('admin_create_root_code', 'الإدارة')).code;
  return (shared = { admin, root });
}

async function member(code, options = {}) {
  const v = await visitor({ name: 'عضو', ...options });
  const joined = await v.rpc('join_grand', code);
  assert.equal(joined.ok, true, JSON.stringify(joined));
  v.code = joined.code;
  return v;
}

const phone = (n) => '06' + String(n).padStart(8, '0');

test('names: required, limited, and the admin name is reserved', async () => {
  const v = await visitor();
  assert.equal((await v.rpc('join_grand', 'AAAAAAAA')).error, 'no_name');
  assert.equal((await v.rpc('set_name', 'ا')).error, 'bad_name');
  assert.equal((await v.rpc('set_name', '<b>x</b>')).error, 'bad_name');
  assert.equal((await v.rpc('set_name', 'الإدارة')).error, 'name_reserved');
  assert.equal((await v.rpc('set_name', '  سعيد   العلوي ')).name, 'سعيد العلوي');
});

test('a wrong code is refused and a right one counts at once, without a phone number', async () => {
  const { root } = await world();
  const v = await visitor({ name: 'ليلى' });
  assert.equal((await v.rpc('join_grand', 'ZZZZZZZZ')).error, 'no_such_code');
  const a = await member(root);
  const b = await member(a.code);
  assert.equal((await a.rpc('my_dashboard')).referrals, 1);
  // Joining again keeps the first inviter and the same code.
  assert.equal((await b.rpc('join_grand', root)).code, b.code);
  assert.equal((await a.rpc('my_dashboard')).referrals, 1);
});

test('one chance per five referrals, each usable once, with the same number', async () => {
  const { root } = await world();
  const a = await member(root);
  for (let i = 0; i < 4; i++) await member(a.code);
  let d = await a.rpc('my_dashboard');
  assert.deepEqual([d.referrals, d.chances.length, d.until_next], [4, 0, 1]);
  assert.equal((await a.rpc('submit_entry', 'grand', phone(1))).error, 'no_chance');
  for (let i = 0; i < 8; i++) await member(a.code);
  d = await a.rpc('my_dashboard');
  assert.deepEqual([d.referrals, d.chances.length, d.until_next], [12, 2, 3]);

  assert.equal((await a.rpc('submit_entry', 'grand', 'abc')).error, 'bad_phone');
  assert.equal((await a.rpc('submit_entry', 'grand', phone(1), d.chances[0].id)).ok, true);
  assert.equal((await a.rpc('submit_entry', 'grand', phone(1), d.chances[0].id)).error, 'no_chance');
  assert.equal((await a.rpc('submit_entry', 'grand', phone(2))).error, 'phone_mismatch');
  assert.equal((await a.rpc('submit_entry', 'grand', '+212 6 00 00 00 01')).ok, true);
  assert.equal((await a.rpc('submit_entry', 'grand', phone(1))).error, 'no_chance');
});

test('parallel requests cannot use one chance twice', async () => {
  const { root } = await world();
  const a = await member(root);
  for (let i = 0; i < 5; i++) await member(a.code);
  const results = await Promise.all(Array.from({ length: 6 }, () => a.rpc('submit_entry', 'grand', phone(50))));
  assert.equal(results.filter((r) => r.ok).length, 1);
});

test('a phone number belongs to one person in each contest, and the contests are separate', async () => {
  await world();
  const a = await visitor({ name: 'أمين' });
  const b = await visitor({ name: 'هدى' });
  assert.equal((await a.rpc('submit_entry', 'free', '0611111111')).ok, true);
  assert.equal((await a.rpc('submit_entry', 'free', '0611111111')).error, 'already_entered');
  for (const same of ['0611111111', '+212611111111', '00212 611-111-111', '٠٦١١١١١١١١']) {
    assert.equal((await b.rpc('submit_entry', 'free', same)).error, 'phone_used', same);
  }
  assert.equal((await b.rpc('submit_entry', 'free', '0622222222')).ok, true);
});

test('invites from the inviter own address wait for review and give no chance', async () => {
  const { admin, root } = await world();
  const a = await member(root);
  const fakes = [];
  for (let i = 0; i < 5; i++) fakes.push(await member(a.code, { ip: a.ip }));
  let d = await a.rpc('my_dashboard');
  assert.deepEqual([d.referrals, d.under_review, d.chances.length], [0, 5, 0]);

  const flagged = await admin.sql(`select referred_id from public.referrals where status = 'flagged' and referrer_id =
    (select id from public.participants where referral_code = $1)`, [a.code]);
  for (const row of flagged) await admin.rpc('admin_review_referral', row.referred_id, 'counted');
  d = await a.rpc('my_dashboard');
  assert.deepEqual([d.referrals, d.chances.length], [5, 1]);
  // Rejecting afterwards takes the chance back.
  await admin.rpc('admin_review_referral', flagged[0].referred_id, 'rejected');
  assert.equal((await a.rpc('my_dashboard')).chances.length, 0);
  assert.equal((await a.rpc('submit_entry', 'grand', phone(60))).error, 'no_chance');
});

test('the recovery code brings the account back on another device', async () => {
  const { root } = await world();
  const a = await member(root);
  await member(a.code);
  const { code } = await a.rpc('new_recovery_code');
  const phone2 = await visitor();
  assert.equal((await phone2.rpc('recover_account', 'WRONGWRONGWRONG1')).error, 'no_such_code');
  assert.equal((await phone2.rpc('recover_account', code.toLowerCase())).ok, true);
  const d = await phone2.rpc('my_dashboard');
  assert.deepEqual([d.code, d.referrals], [a.code, 1]);
});

test('guessing is limited', async () => {
  const v = await visitor();
  for (let i = 0; i < 5; i++) await v.rpc('recover_account', 'AAAAAAAAAAAAAAAA');
  assert.equal((await v.rpc('recover_account', 'AAAAAAAAAAAAAAAA')).error, 'too_many');
});

test('posts, comments, replies and likes', async () => {
  const { admin } = await world();
  const [{ id: post }] = await admin.sql(`insert into public.posts (body) values ('أول منشور') returning id`);
  const a = await visitor({ name: 'ياسين' });
  const b = await visitor({ name: 'مريم' });
  await assert.rejects(a.sql(`insert into public.posts (body) values ('x')`), /row-level security/);
  const c = await a.rpc('add_comment', post, 'تعليق');
  const reply = await b.rpc('add_comment', post, 'رد', c.id);
  await a.rpc('add_comment', post, 'رد على الرد', reply.id);
  await a.rpc('react', post, 1);
  await b.rpc('react', post, 1);
  await b.rpc('react', post, -1);
  let [row] = await a.sql('select likes_count, dislikes_count, comments_count from public.posts where id = $1', [post]);
  assert.deepEqual(Object.values(row), [1, 1, 3]);
  const parents = await a.sql('select distinct parent_id from public.comments where parent_id is not null');
  assert.deepEqual(parents.map((p) => p.parent_id), [c.id]);
  await a.rpc('set_name', 'ياسين الجديد');
  assert.equal((await b.sql('select author_name from public.comments where id = $1', [c.id]))[0].author_name, 'ياسين الجديد');
  await admin.sql('update public.comments set hidden = true where id = $1', [reply.id]);
  assert.equal((await a.sql('select * from (select id from public.comments where id = $1) q', [reply.id])).length, 0);
  await admin.sql('delete from public.posts where id = $1', [post]);
});

test('visitors cannot reach phone numbers, results or admin actions', async () => {
  await world();
  const v = await visitor({ name: 'زائر' });
  for (const table of ['entries', 'contest_phones', 'winners', 'referrals', 'admin_log']) {
    assert.equal((await v.sql(`select * from public.${table}`)).length, 0, table);
    await assert.rejects(v.sql(`select * from public.${table}`, [], 'anon'), /permission denied/, table);
    await assert.rejects(v.sql(`delete from public.${table}`), /permission denied/, table);
  }
  await assert.rejects(v.sql('select * from private.settings'), /permission denied/);
  await assert.rejects(v.sql('select recovery_hash from public.participants'), /permission denied/);
  await assert.rejects(v.sql(`update public.participants set banned = false`), /permission denied/);
  await assert.rejects(v.sql(`update public.chances set used_at = null`), /permission denied/);
  await assert.rejects(v.sql(`insert into public.admins values ($1)`, [v.uid]), /permission denied/);
  await assert.rejects(v.sql(`select public.set_name('x')`, [], 'anon'), /permission denied/);
  await assert.rejects(v.sql(`select private.sync_chances(gen_random_uuid())`), /permission denied/);
  for (const [fn, ...args] of [['admin_draw_winner', 'free'], ['admin_create_root_code', 'x'],
    ['admin_set_contest_status', 'free', 'closed']]) {
    await assert.rejects(v.rpc(fn, ...args), /not_admin/, fn);
  }
  // Being listed as admin is not enough for an anonymous session.
  const fake = await visitor({ name: 'دخيل' });
  await pool.query('insert into public.admins values ($1)', [fake.uid]);
  await assert.rejects(fake.rpc('admin_draw_winner', 'free'), /not_admin/);
});

test('draw: any time, past winners excluded, cancel with a reason, results stay', async () => {
  const { admin } = await world();
  const a = await visitor({ name: 'أول' });
  await a.rpc('submit_entry', 'free', '0633333333');
  // While the contest is open.
  const first = await admin.rpc('admin_draw_winner', 'free');
  assert.equal(first.ok, true);
  const b = await visitor({ name: 'ثاني' });
  assert.equal((await b.rpc('submit_entry', 'free', '0644444444')).ok, true);
  const second = await admin.rpc('admin_draw_winner', 'free');
  assert.equal(second.ok, true);
  assert.notEqual(second.phone, first.phone);
  // Earlier tests left entries too: draw until the pool is empty, never the same number twice.
  const seen = new Set([first.phone, second.phone]);
  for (let next = await admin.rpc('admin_draw_winner', 'free'); ; next = await admin.rpc('admin_draw_winner', 'free')) {
    if (!next.ok) { assert.equal(next.error, 'no_entries'); break; }
    assert.ok(!seen.has(next.phone));
    seen.add(next.phone);
  }
  // Closing and reopening still work after a draw.
  assert.equal((await admin.rpc('admin_set_contest_status', 'free', 'closed')).ok, true);
  const c = await visitor({ name: 'ثالث' });
  assert.equal((await c.rpc('submit_entry', 'free', '0655555555')).error, 'contest_closed');
  assert.equal((await admin.rpc('admin_set_contest_status', 'free', 'open')).ok, true);
  assert.equal((await c.rpc('submit_entry', 'free', '0655555555')).ok, true);

  const [winner] = await admin.sql('select * from public.winners order by drawn_at limit 1');
  await assert.rejects(pool.query('delete from public.winners'), /immutable_record/);
  await assert.rejects(pool.query(`update public.winners set phone = '+212600000000'`), /immutable_record/);
  await assert.rejects(pool.query('delete from public.admin_log'), /immutable_record/);
  assert.equal((await admin.rpc('admin_void_winner', winner.id, '')).error, 'reason_required');
  assert.equal((await admin.rpc('admin_void_winner', winner.id, 'لم يرد على الهاتف')).ok, true);
  // A cancelled winner stays out, so only a new participant can be picked.
  const d = await visitor({ name: 'رابع' });
  await d.rpc('submit_entry', 'free', '0666666666');
  const again = await admin.rpc('admin_draw_winner', 'free');
  assert.equal(again.ok, true);
  assert.notEqual(again.phone, winner.phone);
});

test('the draw reaches every ticket', async () => {
  const { admin } = await world();
  await pool.query(`update public.contests set winners_count = 1000 where slug = 'grand'`);
  for (const n of [70, 71, 72]) {
    const m = await member(shared.root);
    for (let i = 0; i < 5; i++) await member(m.code);
    await m.rpc('submit_entry', 'grand', phone(n));
  }
  await admin.rpc('admin_set_contest_status', 'grand', 'closed');
  const [{ count }] = await admin.sql(`select count(distinct phone)::int as count from public.entries e
    join public.contests c on c.id = e.contest_id where c.slug = 'grand'`);
  const seen = new Set();
  for (let i = 0; i < count; i++) seen.add((await admin.rpc('admin_draw_winner', 'grand')).phone);
  assert.equal(seen.size, count);
  assert.equal((await admin.rpc('admin_draw_winner', 'grand')).error, 'no_entries');
});

test('live draw: a public post with masked numbers, written only by the database', async () => {
  const { admin } = await world();
  const numbers = ['0677000001', '0677000002', '0677000003'];
  for (const n of numbers) {
    const v = await visitor({ name: 'مباشر' });
    assert.equal((await v.rpc('submit_entry', 'free', n)).ok, true);
  }
  const outsider = await visitor({ name: 'فضولي' });
  await assert.rejects(outsider.rpc('admin_live_draw', 'free'), /not_admin/);
  const r = await admin.rpc('admin_live_draw', 'free');
  assert.equal(r.ok, true);
  assert.equal((await admin.rpc('admin_live_draw', 'free')).error, 'draw_running');

  const [post] = await outsider.sql('select body, draw from public.posts where draw is not null');
  assert.ok(post.draw.labels.every((l) => /^0\d{7}\*\*$/.test(l)), post.draw.labels.join());
  assert.equal(post.draw.labels[post.draw.index], r.phone.replace('+212', '0').slice(0, -2) + '**');
  assert.ok(!JSON.stringify(post).includes(r.phone.slice(-9)));
  await assert.rejects(admin.sql(`update public.posts set draw = '{}' where draw is not null`), /permission denied/);

  assert.equal((await admin.rpc('admin_void_winner', post.draw.winner_id, 'تجربة الإلغاء')).ok, true);
  const [after] = await outsider.sql('select draw from public.posts where draw is not null');
  assert.equal(after.draw.voided, true);
});
