import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QUESTIONS } from '../public/questions.mjs';
import { QUESTION_ART } from '../public/artwork.mjs';
import { escapeHTML,validName } from '../public/core.mjs';
import { appHarness } from './helpers/app-harness.mjs';

for(const size of [5,10,15])test(`complete ${size}-question game across independent creator and friend sessions`,async()=>{
  const owner=await appHarness();await owner.begin(size);await owner.finishCreator(size);
  assert.equal(owner.state.screen,'ready');assert.equal(Object.keys(owner.state.creatorAnswers).length,0);
  await owner.action('copy-invite');assert.match(owner.copied,/^https:\/\/hawre\.test\/\?game=[A-Za-z0-9_-]{32}#join$/);
  const friend=await owner.friend();assert.equal(friend.state.screen,'join');await friend.join();
  for(let i=0;i<size;i++)await friend.answer(i<2?'b':'a');
  assert.equal(friend.state.screen,'result');assert.equal(friend.state.result.matches,size-2);assert.equal(friend.state.result.total,size);
  await owner.action('owner-results');assert.equal(owner.state.ownerData.results[0].matches,size-2);
  const restored=await friend.reload();assert.equal(restored.state.screen,'result');assert.equal(restored.state.result.matches,size-2);
});

test('creators reach setup and My games with no account or login screen',async()=>{
  const app=await appHarness({userId:null});await app.go('setup');assert.equal(app.state.screen,'setup');
  assert.match(app.html,/id="creator-name"/);assert.doesNotMatch(app.html,/ChatGPT|signin|چوونەژوورەوە/);
  await app.action('dashboard');assert.equal(app.state.screen,'dashboard');assert.equal(app.state.games.length,0);
});

test('private management link opens on a different device and is removed from its address',async()=>{
  const owner=await appHarness();await owner.begin();await owner.finishCreator();const id=owner.state.game.id;
  await owner.action('copy-management');const link=owner.copied;assert.match(link,/^https:\/\/hawre\.test\/#manage\/[A-Za-z0-9_-]{32}\/[A-Za-z0-9_-]{32}$/);
  const managementKey=link.split('/').at(-1);
  const recovered=await appHarness({db:owner.db,userId:null,url:link});assert.equal(recovered.state.screen,'manage');assert.equal(recovered.hash,`#manage/${id}`);assert.ok(!recovered.url.includes(managementKey));
  assert.ok(!recovered.html.includes(managementKey));assert.ok(recovered.requests.every(([path])=>!path.includes(managementKey)));
  await recovered.action('dashboard');assert.equal(recovered.state.games[0].id,id);
  const refreshed=await recovered.reload();assert.equal(refreshed.state.screen,'dashboard');assert.equal(refreshed.state.games[0].id,id);
  await owner.action('copy-invite');const player=await appHarness({db:owner.db,userId:null,url:owner.copied});assert.equal(player.state.screen,'join');await player.action('dashboard');assert.equal(player.state.games.length,0);
});

test('invalid private links cannot reveal scores or authorize a browser',async()=>{
  const owner=await appHarness();await owner.begin();await owner.finishCreator();
  const app=await appHarness({db:owner.db,url:`/#manage/${owner.state.game.id}/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`});assert.equal(app.state.screen,'error');await app.action('dashboard');assert.equal(app.state.games.length,0);
});

test('blank creator and friend names show errors without starting games',async()=>{
  const owner=await appHarness();
  for(const name of ['', '  ','\u202e\u200b','---']){await owner.begin(5,name);assert.equal(owner.state.screen,'setup');assert.equal(owner.querySelector('#creator-name-error').hidden,false);}
  await owner.begin();await owner.finishCreator();const friend=await owner.friend();
  for(const name of ['', '  ','\u2066']){await friend.join(name);assert.equal(friend.state.screen,'join');assert.equal(friend.querySelector('#player-name-error').hidden,false);}
  await friend.join('سارا');assert.equal(friend.state.screen,'play');
});

test('replacements traverse the entire bank before repeating, with creator edits intact',async()=>{
  const app=await appHarness();await app.begin(10);const original=app.state.quiz.map(q=>q.id),seen=new Set(original);
  for(let i=0;i<48;i++){await app.action('replace-question');assert.ok(!seen.has(app.questionId()));seen.add(app.questionId());}
  assert.equal(seen.size,58);const last=app.questionId();await app.action('replace-question');assert.notEqual(app.questionId(),last);
  assert.ok(!original.slice(1).includes(app.questionId()));
  await app.answer('b');await app.action('previous-question');assert.match(app.html,/class="answer-option is-chosen" data-answer="b"/);
});

test('creator answers advance with one redraw and stale or double-clicks cannot skip questions',async()=>{
  const app=await appHarness();await app.begin();const before=app.renderCount,first=app.questionId();
  await app.select();assert.equal(app.renderCount,before+1);assert.equal(app.pending.length,0);const second=app.questionId();
  await app.select('b',first);await app.select('b',second,{detail:2});assert.equal(app.questionId(),second);
  await app.action('previous-question');assert.equal(app.questionId(),first);await app.answer('b');
  for(let i=1;i<5;i++)await app.answer();await app.edit(2);await app.answer('b');assert.equal(app.state.screen,'review');
});

test('friend feedback is in-place, then advances once, and dialogs pause it',async()=>{
  const owner=await appHarness();await owner.begin();await owner.finishCreator();const app=await owner.friend();await app.join();
  const first=app.questionId(),before=app.renderCount,button=app.querySelector('#answer-b');await app.select('b');
  assert.equal(app.renderCount,before);assert.equal(app.querySelector('#answer-b'),button);assert.equal(button.disabled,true);
  assert.equal(button.classList.contains('is-incorrect'),true);assert.equal(app.querySelector('#answer-a').classList.contains('is-correct'),true);
  assert.deepEqual(app.pending.map(t=>t.delay),[2000]);
  await app.action('help');assert.equal(app.pending.length,0);await app.action('close-dialog');app.flush();assert.notEqual(app.questionId(),first);
  await app.select('a');assert.deepEqual(app.pending.map(t=>t.delay),[1200]);app.flush();assert.equal(app.state.index,2);
});

test('refresh resumes the next unanswered question and results review stays read-only',async()=>{
  const owner=await appHarness();await owner.begin();await owner.finishCreator();let app=await owner.friend();await app.join();
  await app.answer('b');app=await app.reload();assert.equal(app.state.index,1);assert.equal(app.state.playerName,'ئاڤین');
  for(let i=1;i<5;i++)await app.answer();await app.action('review-answers');
  const review=app.querySelector('#dialog-content').innerHTML;assert.equal((review.match(/class="attempt-review-row"/g)||[]).length,5);assert.doesNotMatch(review,/data-answer|data-edit|<input|<select/);
  await app.action('close-dialog');for(const screen of ['answer','review','ready','join','play']){await app.go(screen);assert.equal(app.state.screen,'result');}
  assert.equal(app.state.result.matches,4);
});

test('network failure after a committed answer retries safely without changing the score',async()=>{
  const owner=await appHarness();await owner.begin();await owner.finishCreator();let fail=true;
  const app=await appHarness({db:owner.db,userId:null,url:`/?game=${owner.state.game.id}`,api:async(c,...args)=>{const data=await c.api(...args);if(fail&&args[0].endsWith('/answers')){fail=false;throw new Error('NETWORK');}return data;}});
  await app.join();const first=app.questionId();await app.select('b');assert.equal(app.questionId(),first);assert.equal(app.querySelector('#answer-b').disabled,false);
  assert.match(app.querySelector('#answer-feedback').textContent,/پەیوەندییەکە پچڕا/);
  await app.answer('b');assert.equal(app.state.index,1);assert.equal(app.state.attempt.feedbackFor(first).matches,false);
});

test('lost create response retries with the same request ID and one saved game',async()=>{
  let fail=true;const app=await appHarness({api:async(c,...args)=>{const data=await c.api(...args);if(fail&&args[0]==='owner/games'&&args[1]==='POST'){fail=false;throw new Error('NETWORK');}return data;}});
  await app.begin();await app.finishCreator();assert.equal(app.state.screen,'review');await app.action('prepare-game');assert.equal(app.state.screen,'ready');
  assert.equal(app.db.sqlite.prepare('SELECT COUNT(*) n FROM games').get().n,1);
});

test('creator can recover saved games, inspect results, close and explicitly confirm deletion',async()=>{
  const owner=await appHarness();await owner.begin();await owner.finishCreator();const id=owner.state.game.id;
  const restored=await owner.reload();assert.equal(restored.state.screen,'manage');await restored.action('dashboard');assert.equal(restored.state.games.length,1);
  await restored.gameAction('results',id);await restored.gameAction('close',id);assert.equal(restored.querySelector('#info-dialog').open,true);await restored.action('confirm-delete');assert.equal(restored.state.ownerData.game.status,'closed');
  await restored.gameAction('delete',id);await restored.action('close-dialog');assert.equal(restored.db.sqlite.prepare('SELECT COUNT(*) n FROM games').get().n,1);
  await restored.gameAction('delete',id);await restored.action('confirm-delete');assert.equal(restored.state.screen,'dashboard');assert.equal(restored.state.games.length,0);
});

test('expired or missing invitations have recovery guidance and no play controls',async()=>{
  const app=await appHarness({userId:null,url:'/?game=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'});assert.equal(app.state.screen,'error');assert.match(app.html,/نەدۆزرایەوە/);assert.doesNotMatch(app.html,/data-answer|join-form/);await app.go('home');assert.equal(app.state.screen,'home');
});

test('question wording, artwork, RTL and catalog-free setup remain intact',async()=>{
  const app=await appHarness();await app.begin(15,'<img src=x>$&{name}');const quiz=[...app.state.quiz];
  for(const q of quiz){assert.equal((app.html.match(/data-answer=/g)||[]).length,q.options.length);assert.ok(app.html.includes(`src="${QUESTION_ART[q.id]}"`));await app.answer();}
  await app.action('prepare-game');const friend=await app.friend();await friend.join();
  for(const q of quiz){const title=friend.html.match(/<h1 id="question-title"[^>]*>([\s\S]*?)<\/h1>/)?.[1];assert.equal(title,q.friend_prompt.split('{name}').map(escapeHTML).join(`<bdi>${escapeHTML(validName('<img src=x>$&{name}'))}</bdi>`));assert.doesNotMatch(title,/<img/);await friend.answer();}
  const shell=readFileSync(new URL('../web/index.html',import.meta.url),'utf8');assert.match(shell,/<html lang="ckb" dir="rtl">/);assert.doesNotMatch(shell,/#bank|data-nav="bank"/);assert.match(shell,/ArkanBeta/);
});

test('navigation cancels stale feedback and a new creator game clears friend state',async()=>{
  const owner=await appHarness();await owner.begin();await owner.finishCreator();await owner.action('handover');await owner.join();await owner.select('b');const stale=owner.pending[0].fn;
  await owner.go('home');stale();assert.equal(owner.state.screen,'home');await owner.go('play');assert.equal(owner.state.index,1);
  await owner.action('reset');assert.equal(owner.state.screen,'setup');assert.equal(owner.state.attempt,null);await owner.begin();stale();assert.equal(owner.state.index,0);
});

test('creator question changes preserve scrolling and focus without moving back to the header',async()=>{
  const app=await appHarness({resetScrollOnRender:true});await app.begin();app.scrollTo(345);
  await app.answer();assert.equal(app.scrollY,345);
  assert.equal(app.activeElement,app.querySelector('#question-title'));assert.equal(app.activeElement.focusOptions.preventScroll,true);
  app.scrollTo(280);await app.action('previous-question');assert.equal(app.scrollY,280);
  await app.action('replace-question');assert.equal(app.scrollY,280);
  for(let i=0;i<5;i++)await app.answer();assert.equal(app.state.screen,'review');assert.equal(app.scrollY,0);
});

test('friend feedback preserves the current viewport through auto-advance and dialog pauses',async()=>{
  const owner=await appHarness();await owner.begin();await owner.finishCreator();
  const app=await appHarness({db:owner.db,url:`/?game=${owner.state.game.id}`,resetScrollOnRender:true});await app.join();
  app.scrollTo(360);await app.select('b');assert.equal(app.scrollY,360);app.scrollTo(410);app.flush();assert.equal(app.scrollY,410);
  assert.equal(app.state.index,1);assert.equal(app.activeElement.focusOptions.preventScroll,true);
  await app.select('a');await app.action('help');await app.action('close-dialog');app.flush();assert.equal(app.scrollY,410);
  for(let i=2;i<5;i++)await app.answer();assert.equal(app.state.screen,'result');assert.equal(app.scrollY,0);assert.equal(app.state.result.matches,4);
});
