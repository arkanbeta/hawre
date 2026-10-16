import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from './worker.mjs';
import { staticHeaders } from './headers.mjs';
import { database, client } from '../tests/helpers/database.mjs';
import { QUESTIONS } from '../public/questions.mjs';

const origin = 'https://hawre.test';
function visitor(db, extraHeaders = {}) {
  let cookie = '';
  return async (path, method = 'GET', body) => {
    const response = await worker.fetch(new Request(`${origin}/api/${path}`, {
      method,
      headers: { Origin: origin, Cookie: cookie, ...extraHeaders, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    }), { DB: db, ASSETS: { fetch() { throw new Error('API reached assets'); } } });
    if (response.headers.has('Set-Cookie')) cookie = response.headers.get('Set-Cookie').split(';')[0];
    return { response, data: await response.json() };
  };
}

test('independent Worker ignores forged platform identity while preserving guest ownership', async () => {
  const db = database();
  try {
    const legacy = client(db, 'legacy-user');
    await legacy.api('session');
    const payload = { creatorName: 'ArkanBeta', questions: QUESTIONS.slice(0, 5).map(q => ({ id: q.id, optionId: 'a' })), requestId: crypto.randomUUID() };
    const { game } = await legacy.api('owner/games', 'POST', payload);
    db.sqlite.prepare('UPDATE games SET owner_id=? WHERE id=?').run('legacy-user', game.id);
    const forged = visitor(db, { 'oai-authenticated-user-id': 'legacy-user', 'oai-authenticated-user-email': 'owner@example.test' });
    const session = await forged('session');
    assert.match(session.response.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/);
    assert.equal(session.response.headers.get('vary'), 'Cookie');
    assert.doesNotMatch(session.response.headers.get('content-security-policy'), /chatgpt/);
    assert.deepEqual((await forged('owner/games')).data.games, []);
    assert.equal((await forged(`owner/games/${game.id}/results`)).response.status, 404);
    assert.equal((await forged(`owner/games/${game.id}`, 'DELETE')).response.status, 404);
    const own = await forged('owner/games', 'POST', { ...payload, requestId: crypto.randomUUID() });
    assert.equal(own.response.status, 201);
    assert.equal((await forged('owner/games')).data.games[0].id, own.data.game.id);
  } finally { db.sqlite.close(); }
});

test('independent Worker serves an anonymous invitation and locks/scores friend answers on server', async () => {
  const db = database();
  try {
    const owner = visitor(db), friend = visitor(db), manager = visitor(db);
    await owner('session'); await friend('session'); await manager('session');
    const payload = { creatorName: 'ArkanBeta', questions: QUESTIONS.slice(0, 5).map(q => ({ id: q.id, optionId: 'a' })), requestId: crypto.randomUUID() };
    const { data: { game } } = await owner('owner/games', 'POST', payload);
    const publicView = await visitor(db)(`games/${game.id}`);
    assert.equal(publicView.response.status, 200);
    assert.doesNotMatch(JSON.stringify(publicView.data), /correctId|correct_option|session_hash/);
    const { data: { attempt } } = await friend(`games/${game.id}/attempts`, 'POST', { playerName: 'ئاڤین' });
    let result;
    for (const [i, q] of payload.questions.entries()) result = await friend(`attempts/${attempt.id}/answers`, 'POST', { questionId: q.id, optionId: i === 0 ? 'b' : 'a' });
    assert.equal(result.data.attempt.result.matches, 4);
    assert.equal((await friend(`attempts/${attempt.id}/answers`, 'POST', { questionId: payload.questions[0].id, optionId: 'a' })).response.status, 409);
    const { data: { managementKey } } = await owner(`owner/games/${game.id}/management-link`, 'POST', {});
    assert.equal((await manager(`owner/games/${game.id}/access`, 'POST', { managementKey })).response.status, 200);
    assert.equal((await manager(`owner/games/${game.id}/results`)).data.results[0].matches, 4);
  } finally { db.sqlite.close(); }
});

test('static paths stay separate from API and receive independent static headers', async () => {
  const config = JSON.parse(readFileSync(new URL('./wrangler.jsonc', import.meta.url), 'utf8'));
  assert.deepEqual(config.assets.run_worker_first, ['/api', '/api/*']);
  assert.equal(config.assets.not_found_handling, 'none');
  const request = new Request(`${origin}/?game=example`);
  let seen;
  const response = await worker.fetch(request, { ASSETS: { async fetch(req) { seen = req; return new Response('shell'); } } });
  assert.equal(seen, request);
  assert.equal(await response.text(), 'shell');
  assert.match(staticHeaders(), /X-Content-Type-Options: nosniff/);
  assert.doesNotMatch(staticHeaders(), /chatgpt|oai-authenticated|Vary:/);
  const missingDB = await visitor(undefined)('session');
  assert.equal(missingDB.response.status, 503);
  assert.deepEqual(missingDB.data, { error: 'UNAVAILABLE' });
});
