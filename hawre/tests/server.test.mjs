import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS } from '../public/questions.mjs';
import { database, client } from './helpers/database.mjs';

const body=(size=5,extra={})=>({creatorName:'ArkanBeta',questions:QUESTIONS.slice(0,size).map(q=>({id:q.id,optionId:'a'})),requestId:crypto.randomUUID(),...extra});
async function fixture(size=5){
  const db=database(),owner=client(db),friend=client(db),other=client(db);
  await owner.api('session');await friend.api('session');await other.api('session');
  const payload=body(size),{game}=await owner.api('owner/games','POST',payload);
  const {attempt}=await friend.api(`games/${game.id}/attempts`,'POST',{playerName:'ئاڤین'});
  return {db,owner,friend,other,game,attempt,payload};
}
for(const size of [5,10,15])test(`server scores a ${size}-question game and reveals only committed answers`,async()=>{
  const {db,owner,friend,game,attempt,payload}=await fixture(size);
  const invitation=await friend.invoke(`games/${game.id}`);
  assert.equal(invitation.data.questions.length,size);
  assert.deepEqual(invitation.data.attempt.answers,[]);
  assert.doesNotMatch(JSON.stringify(invitation.data),/correct_option|correctId|owner_id|session_hash|payload_hash|create_key/);
  assert.match(invitation.headers.get('cache-control'),/no-store/);
  let latest;
  for(let i=0;i<size;i++){
    latest=(await friend.api(`attempts/${attempt.id}/answers`,'POST',{questionId:payload.questions[i].id,optionId:i===0?'b':'a'})).attempt;
    assert.equal(latest.answers.length,i+1);assert.equal(latest.answers[i].correctId,'a');assert.equal(latest.answers[i].matches,i!==0);
    if(i<size-1)assert.equal(latest.result,null);
  }
  assert.equal(latest.complete,true);assert.equal(latest.result.matches,size-1);assert.equal(latest.result.total,size);
  const results=await owner.api(`owner/games/${game.id}/results`);
  assert.equal(results.results[0].matches,size-1);assert.equal(results.results[0].complete,true);
  const restored=await friend.api(`games/${game.id}`);assert.deepEqual(restored.attempt,latest);
  db.sqlite.close();
});

test('browser ownership and guest session isolation are enforced without accounts',async()=>{
  const {owner,friend,other,game,attempt}=await fixture();
  assert.equal((await friend.invoke('owner/games','POST',body())).status,201);
  assert.equal((await friend.api('owner/games')).games.length,1);
  assert.deepEqual((await other.api('owner/games')).games,[]);
  for(const c of [friend,other])for(const [path,method,payload] of [[`owner/games/${game.id}/results`,'GET'],[`owner/games/${game.id}`,'DELETE'],[`owner/games/${game.id}/close`,'POST',{}]])assert.ok([401,404].includes((await c.invoke(path,method,payload)).status));
  assert.equal((await other.invoke(`attempts/${attempt.id}`)).status,404);
  assert.equal((await other.invoke(`attempts/${attempt.id}/answers`,'POST',{questionId:QUESTIONS[0].id,optionId:'a'})).status,404);
  assert.equal((await owner.api(`owner/games/${game.id}/results`)).results.length,1);
});

test('blank names, malformed requests and forged scores are rejected',async()=>{
  const {owner,friend,game,attempt}=await fixture();
  for(const name of ['', '   ','\u202e\u200b','---']){
    assert.equal((await owner.invoke('owner/games','POST',body(5,{creatorName:name}))).data.error,'NAME_REQUIRED');
    assert.equal((await friend.invoke(`games/${game.id}/attempts`,'POST',{playerName:name})).data.error,'NAME_REQUIRED');
  }
  for(const payload of [body(4),body(5,{questions:Array(5).fill({id:QUESTIONS[0].id,optionId:'a'})}),body(5,{score:5}),body(5,{questions:QUESTIONS.slice(0,5).map(q=>({id:q.id,optionId:'z'}))})])assert.equal((await owner.invoke('owner/games','POST',payload)).status,400);
  assert.equal((await friend.invoke(`attempts/${attempt.id}/answers`,'POST',{questionId:QUESTIONS[0].id,optionId:'b',matches:1})).status,400);
  assert.equal((await friend.invoke(`attempts/${attempt.id}/answers`,'POST',{questionId:QUESTIONS[0].id,optionId:'z'})).data.error,'INVALID_OPTION');
});

test('same-origin mutations and secure session cookies are required',async()=>{
  const db=database(),c=client(db,'creator-1'),response=await c.invoke('session');
  assert.match(response.headers.get('Set-Cookie'),/^__Host-hawre_guest=/);assert.match(response.headers.get('Set-Cookie'),/HttpOnly; Secure; SameSite=Lax/);
  const g=await c.invoke('owner/games','POST',body(),{Origin:'https://evil.test'});assert.equal(g.status,403);
  assert.equal((await c.invoke('owner/games','POST',body(),{'Sec-Fetch-Site':'cross-site'})).status,403);
  assert.equal((await c.invoke('owner/games','POST',body(),{'Content-Type':'text/plain'})).status,415);
  assert.equal((await c.invoke('owner/games','POST',body(5,{creatorName:'x'.repeat(17000)}))).status,413);
});

test('retries and concurrent saves create exactly one complete game',async()=>{
  const db=database(),c=client(db,'creator-1'),payload=body(15);
  await c.api('session');
  const responses=await Promise.all([c.invoke('owner/games','POST',payload),c.invoke('owner/games','POST',payload)]);
  assert.ok(responses.every(r=>r.status<300));assert.equal(responses[0].data.game.id,responses[1].data.game.id);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) n FROM games').get().n,1);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) n FROM game_questions').get().n,15);
  assert.equal((await c.invoke('owner/games','POST',{...payload,creatorName:'different'})).status,409);
});

test('private capabilities grant only one game and never appear in public responses',async()=>{
  const {db,owner,friend,other,game}=await fixture();
  const second=(await owner.api('owner/games','POST',body())).game;
  const {managementKey}=await owner.api(`owner/games/${game.id}/management-link`,'POST',{});
  assert.match(managementKey,/^[A-Za-z0-9_-]{32}$/);
  const stored=db.sqlite.prepare('SELECT key_hash FROM game_access_keys WHERE game_id=?').get(game.id).key_hash;
  assert.notEqual(stored,managementKey);assert.equal(stored.length,64);
  const publicData=JSON.stringify(await friend.api(`games/${game.id}`));assert.ok(!publicData.includes(managementKey));assert.doesNotMatch(publicData,/key_hash|managementKey|session_hash/);
  assert.equal((await friend.invoke(`owner/games/${game.id}/management-link`,'POST',{})).status,404);
  assert.equal((await other.invoke(`owner/games/${second.id}/access`,'POST',{managementKey})).status,404);
  await other.api(`owner/games/${game.id}/access`,'POST',{managementKey});
  assert.equal((await other.api(`owner/games/${game.id}/results`)).game.id,game.id);
  assert.deepEqual((await other.api('owner/games')).games.map(g=>g.id),[game.id]);
  assert.equal((await other.invoke(`owner/games/${second.id}/results`)).status,404);
  assert.equal((await friend.invoke(`owner/games/${game.id}/results`)).status,404);
  await other.api(`owner/games/${game.id}/close`,'POST',{});await other.api(`owner/games/${game.id}`,'DELETE');
  for(const table of ['game_access_keys','game_managers'])assert.equal(db.sqlite.prepare(`SELECT COUNT(*) n FROM ${table}`).get().n,0);
  assert.equal((await friend.invoke(`owner/games/${game.id}/access`,'POST',{managementKey})).status,404);
});

test('cleared cookies do not expose games; a private link restores access without a login',async()=>{
  const {owner,game}=await fixture();
  const {managementKey}=await owner.api(`owner/games/${game.id}/management-link`,'POST',{});
  owner.cookie='';assert.equal((await owner.invoke('owner/games')).data.error,'SESSION_REQUIRED');await owner.api('session');
  assert.deepEqual((await owner.api('owner/games')).games,[]);await owner.api(`owner/games/${game.id}/access`,'POST',{managementKey});
  assert.equal((await owner.api('owner/games')).games[0].id,game.id);
});

test('legacy account-created games stay private and are not silently re-assigned',async()=>{
  const {db,owner,friend,game}=await fixture();
  db.sqlite.prepare('UPDATE games SET owner_id=? WHERE id=?').run('legacy-creator',game.id);
  assert.equal((await owner.invoke(`owner/games/${game.id}/results`)).status,404);
  const legacy=client(db,'legacy-creator');await legacy.api('session');assert.equal((await legacy.api('owner/games')).games[0].id,game.id);
  const {managementKey}=await legacy.api(`owner/games/${game.id}/management-link`,'POST',{});
  await owner.api(`owner/games/${game.id}/access`,'POST',{managementKey});assert.equal((await owner.api('owner/games')).games[0].id,game.id);
  assert.equal((await friend.invoke(`owner/games/${game.id}/results`)).status,404);
});

test('answers cannot be skipped, replaced, replayed for extra points, or raced',async()=>{
  const {db,friend,attempt,payload}=await fixture();
  const answer=(i,optionId)=>friend.invoke(`attempts/${attempt.id}/answers`,'POST',{questionId:payload.questions[i].id,optionId});
  assert.equal((await answer(1,'a')).data.error,'ANSWER_OUT_OF_ORDER');
  const race=await Promise.all([answer(0,'b'),answer(0,'a')]);
  assert.equal(race.filter(r=>r.status===200).length,1);assert.equal(race.filter(r=>r.data.error==='ANSWER_LOCKED').length,1);
  const current=(await friend.api(`attempts/${attempt.id}`)).attempt;
  const selected=current.answers[0].selectedId;
  assert.equal((await answer(0,selected)).status,200);
  assert.equal(db.sqlite.prepare('SELECT COUNT(*) n FROM attempt_answers').get().n,1);
  for(let i=1;i<5;i++)assert.equal((await answer(i,'a')).status,200);
  assert.equal((await answer(0,selected==='a'?'b':'a')).data.error,'ANSWER_LOCKED');
});

test('an attempt survives refresh and another name cannot reset a session score',async()=>{
  const {friend,other,game,attempt}=await fixture();
  await friend.api(`attempts/${attempt.id}/answers`,'POST',{questionId:QUESTIONS[0].id,optionId:'b'});
  const resumed=(await friend.api(`games/${game.id}/attempts`,'POST',{playerName:'Different name'})).attempt;
  assert.equal(resumed.id,attempt.id);assert.equal(resumed.playerName,attempt.playerName);assert.equal(resumed.answers.length,1);
  const independent=(await other.api(`games/${game.id}/attempts`,'POST',{playerName:'Another friend'})).attempt;
  assert.notEqual(independent.id,attempt.id);assert.equal(independent.answers.length,0);
});

test('closing stops new answers, deletion cascades, and expired invitations stop working',async()=>{
  const {db,owner,friend,other,game,attempt}=await fixture();
  await friend.api(`attempts/${attempt.id}/answers`,'POST',{questionId:QUESTIONS[0].id,optionId:'b'});
  await owner.api(`owner/games/${game.id}/close`,'POST',{});
  assert.equal((await other.invoke(`games/${game.id}/attempts`,'POST',{playerName:'Test'})).data.error,'GAME_CLOSED');
  assert.equal((await friend.invoke(`attempts/${attempt.id}/answers`,'POST',{questionId:QUESTIONS[1].id,optionId:'a'})).data.error,'GAME_CLOSED');
  assert.equal((await owner.api(`owner/games/${game.id}/results`)).results[0].answered,1);
  await owner.api(`owner/games/${game.id}`,'DELETE');
  for(const table of ['games','game_questions','attempts','attempt_answers'])assert.equal(db.sqlite.prepare(`SELECT COUNT(*) n FROM ${table}`).get().n,0);
  assert.equal((await friend.invoke(`attempts/${attempt.id}`)).status,404);
  const next=(await owner.api('owner/games','POST',body())).game;friend.now=next.expiresAt;
  assert.equal((await friend.invoke(`games/${next.id}`)).data.error,'GAME_EXPIRED');
  owner.now=next.expiresAt+2*86400000;await owner.api('session');assert.equal((await owner.api('owner/games')).games.length,0);
});

test('creator results paginate without including private answer keys',async()=>{
  const {db,owner,game}=await fixture();
  for(let i=0;i<55;i++)db.sqlite.prepare('INSERT INTO attempts(id,game_id,session_hash,player_name,created_at) VALUES(?,?,?,?,?)').run(`attempt-${i}`,game.id,`session-${i}`,`friend-${i}`,Date.now()+i);
  const first=await owner.api(`owner/games/${game.id}/results`);assert.equal(first.results.length,50);assert.equal(first.next,50);
  const second=await owner.api(`owner/games/${game.id}/results?before=${first.next}`);assert.equal(second.results.length,6);assert.equal(second.next,null);
  assert.doesNotMatch(JSON.stringify(first),/correct_option|correctId|session_hash/);
});
