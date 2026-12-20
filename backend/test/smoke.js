// End-to-end API smoke test. Start the server first, then run:  node test/smoke.js [baseUrl]
const assert = require('node:assert/strict');
const BASE = process.argv[2] || 'http://localhost:5000';
const tag = Date.now().toString(36);
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function call(method, path, body, token) {
  const r = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, data: await r.json().catch(() => ({})) };
}

(async () => {
  const a = await call('POST', '/api/auth/signup', { username: `alice_${tag}`, email: `a${tag}@t.com`, password: 'secret1' });
  assert.equal(a.status, 201); assert.ok(a.data.token);
  const b = await call('POST', '/api/auth/signup', { username: `bob_${tag}`, email: `b${tag}@t.com`, password: 'secret1' });
  assert.equal(b.status, 201);
  console.log('ok signup');

  assert.equal((await call('POST', '/api/auth/signup', { username: `ALICE_${tag}`, email: `x${tag}@t.com`, password: 'secret1' })).status, 409);
  assert.equal((await call('POST', '/api/auth/signup', { username: `c_${tag}`, email: `a${tag}@t.com`, password: 'secret1' })).status, 409);
  assert.equal((await call('POST', '/api/auth/signup', { username: 'x', email: 'bad', password: '1' })).status, 400);
  assert.equal((await call('POST', '/api/auth/login', { email: `a${tag}@t.com`, password: 'wrong' })).status, 401);
  const login = await call('POST', '/api/auth/login', { email: `A${tag}@T.com`, password: 'secret1' });
  assert.equal(login.status, 200);
  assert.equal((await call('GET', '/api/auth/me', null, login.data.token)).data.user.username, `alice_${tag}`);
  assert.equal((await call('GET', '/api/posts')).status, 401);
  console.log('ok auth rules');

  const A = a.data.token, B = b.data.token;
  assert.equal((await call('POST', '/api/posts', { text: '  ' }, A)).status, 400);
  assert.equal((await call('POST', '/api/posts', { image: 'data:text/html;base64,AAAA' }, A)).status, 400);
  const p1 = await call('POST', '/api/posts', { text: 'hello world' }, A);
  const p2 = await call('POST', '/api/posts', { image: png }, A);
  const p3 = await call('POST', '/api/posts', { text: 'both', image: png }, B);
  assert.equal(p1.status, 201); assert.equal(p2.status, 201); assert.equal(p3.status, 201);
  console.log('ok create text / image / both');

  const id = p3.data.post.id;
  let r = await call('POST', `/api/posts/${id}/like`, null, A);
  assert.equal(r.data.post.likesCount, 1); assert.equal(r.data.post.likedByMe, true); assert.deepEqual(r.data.post.likedBy, [`alice_${tag}`]);
  r = await call('POST', `/api/posts/${id}/like`, null, B);
  assert.equal(r.data.post.likesCount, 2);
  r = await call('POST', `/api/posts/${id}/like`, null, A); // unlike
  assert.equal(r.data.post.likesCount, 1); assert.equal(r.data.post.likedByMe, false);
  await Promise.all([1, 2, 3, 4, 5].map(() => call('POST', `/api/posts/${p1.data.post.id}/like`, null, A))); // race: odd count -> liked
  console.log('ok like / unlike / concurrency');

  r = await call('POST', `/api/posts/${id}/comments`, { text: 'nice one' }, A);
  assert.equal(r.status, 201); assert.equal(r.data.post.commentsCount, 1); assert.equal(r.data.post.comments[0].username, `alice_${tag}`);
  assert.equal((await call('POST', `/api/posts/${id}/comments`, { text: ' ' }, A)).status, 400);
  assert.equal((await call('POST', `/api/posts/nope/like`, null, A)).status, 404);
  console.log('ok comments');

  // pagination: create 25 more, walk the feed
  for (let i = 0; i < 25; i++) await call('POST', '/api/posts', { text: `bulk ${i}` }, A);
  let cursor = null, seen = new Set(), pages = 0;
  do {
    const f = await call('GET', `/api/posts?limit=10${cursor ? `&cursor=${cursor}` : ''}`, null, B);
    assert.equal(f.status, 200);
    f.data.posts.forEach((p) => { assert.ok(!seen.has(p.id)); seen.add(p.id); });
    cursor = f.data.nextCursor; pages++;
  } while (cursor);
  assert.ok(seen.size >= 28 && pages >= 3);
  console.log(`ok pagination (${seen.size} posts in ${pages} pages, no duplicates)`);

  // ---- v2 features: save, tabs, tags, search, popular, profile, notifications, stats, trending
  const tagged = await call('POST', '/api/posts', { text: `Hello #tagtest${tag} world` }, B);
  const tid = tagged.data.post.id;
  r = await call('POST', `/api/posts/${tid}/save`, null, A); assert.equal(r.data.saved, true);
  r = await call('GET', '/api/posts?tab=saved', null, A); assert.deepEqual(r.data.posts.map((p) => p.id), [tid]); assert.equal(r.data.posts[0].savedByMe, true);
  r = await call('POST', `/api/posts/${tid}/save`, null, A); assert.equal(r.data.saved, false);
  r = await call('GET', '/api/posts?tab=saved', null, A); assert.equal(r.data.posts.length, 0);
  r = await call('GET', `/api/posts?tag=tagtest${tag}`, null, A); assert.equal(r.data.posts.length, 1);
  r = await call('GET', `/api/posts?q=HELLO%20%23tagtest${tag}`, null, A); assert.equal(r.data.posts.length, 1);
  r = await call('GET', `/api/posts?tab=mine`, null, B); assert.ok(r.data.posts.every((p) => p.username === `bob_${tag}`));
  r = await call('GET', `/api/posts?author=alice_${tag}`, null, B); assert.ok(r.data.posts.length > 0 && r.data.posts.every((p) => p.username === `alice_${tag}`));
  await call('POST', `/api/posts/${tid}/like`, null, A); await call('POST', `/api/posts/${tid}/comments`, { text: 'a' }, A);
  r = await call('GET', '/api/posts?tab=popular&limit=3', null, A); const sc = r.data.posts.map((p) => p.likesCount + 2 * p.commentsCount); assert.deepEqual(sc, [...sc].sort((a, b) => b - a)); assert.equal(r.data.nextCursor, '1');
  r = await call('GET', '/api/posts?tab=popular&limit=3&cursor=1', null, A); assert.equal(r.data.posts.length, 3);
  console.log('ok save / tabs / tag / search / popular');

  r = await call('GET', `/api/users/bob_${tag}`, null, A); assert.ok(r.data.profile.posts >= 1 && r.data.profile.likesReceived >= 1);
  assert.equal((await call('PATCH', '/api/users/me', { bio: 'hi there' }, B)).data.bio, 'hi there');
  assert.equal((await call('GET', '/api/users/me', null, B)).data.profile.bio, 'hi there');
  assert.equal((await call('GET', '/api/users/ghost_user_x', null, B)).status, 404);
  r = await call('GET', '/api/insights/notifications', null, B); assert.ok(r.data.events.some((e) => e.type === 'like' && e.username === `alice_${tag}`));
  assert.ok(r.data.events.some((e) => e.type === 'comment'));
  r = await call('GET', '/api/insights/trending', null, B); assert.ok(r.data.hashtags.length > 0 && r.data.hashtags.length <= 8 && r.data.hashtags[0].score >= r.data.hashtags.at(-1).score); assert.ok(r.data.creators.length > 0);
  r = await call('GET', '/api/insights/stats'); assert.ok(r.data.members >= 2 && r.data.posts >= 28);
  console.log('ok profile / notifications / trending / stats');

  assert.equal((await call('DELETE', `/api/posts/${id}`, null, A)).status, 403);
  assert.equal((await call('DELETE', `/api/posts/${id}`, null, B)).status, 200);
  console.log('ok delete permissions\nALL API TESTS PASSED');
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
