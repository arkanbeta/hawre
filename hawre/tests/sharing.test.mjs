import test from 'node:test';
import assert from 'node:assert/strict';
import { appHarness } from './helpers/app-harness.mjs';

async function ready(navigator={}){
  const app=await appHarness({navigator});await app.begin();await app.finishCreator();return app;
}
const invitation=id=>`https://hawre.test/?game=${id}#join`;

test('ready and dashboard share only the selected invitation without additional server requests',async()=>{
  const shared=[],app=await ready({share:async data=>shared.push({...data})});
  const first=app.state.game.id,before=app.requests.length;
  assert.match(app.html,/data-action="share-invite"/);
  await app.action('share-invite');assert.equal(app.requests.length,before);assert.equal(app.copied,undefined);
  assert.deepEqual(Object.keys(shared[0]).sort(),['text','title','url']);
  assert.equal(shared[0].url,invitation(first));assert.match(shared[0].title,/هاوڕێ/);
  assert.ok(!JSON.stringify(shared[0]).includes(app.state.creatorName));
  await app.action('reset');await app.begin();await app.finishCreator();const second=app.state.game.id;
  await app.action('dashboard');assert.match(app.html,/data-game-action="share"/);
  await app.gameAction('share',first);await app.gameAction('share',second);
  assert.deepEqual(shared.map(s=>s.url),[invitation(first),invitation(first),invitation(second)]);
});

test('sharing from a recovered private management link cannot pass management access or answers',async()=>{
  const owner=await ready();await owner.action('copy-management');const privateLink=owner.copied,key=privateLink.split('/').at(-1);
  const shared=[],app=await appHarness({db:owner.db,url:privateLink,navigator:{share:async data=>shared.push({...data})}});
  assert.equal(app.state.screen,'manage');assert.match(app.html,/data-game-action="share"/);
  await app.gameAction('share',app.state.game.id);
  assert.equal(shared[0].url,invitation(app.state.game.id));
  assert.doesNotMatch(JSON.stringify(shared),/manage|answers|score|correctId/);assert.ok(!JSON.stringify(shared).includes(key));
  const friend=await appHarness({db:owner.db,url:shared[0].url});assert.equal(friend.state.screen,'join');
  await friend.action('dashboard');assert.equal(friend.state.games.length,0);
});

test('cancelling native sharing leaves the page unchanged and does not copy or show an error',async()=>{
  let calls=0;const app=await ready({share:async()=>{calls++;throw Object.assign(new Error('dismissed'),{name:'AbortError'});}});
  const html=app.html,url=app.url,before=app.requests.length;
  await app.action('share-invite');await app.action('share-invite');
  assert.equal(calls,2);assert.equal(app.html,html);assert.equal(app.url,url);assert.equal(app.requests.length,before);
  assert.equal(app.copied,undefined);assert.equal(app.querySelector('#info-dialog').open,false);assert.equal(app.querySelector('#toast').textContent,'');
});

test('unsupported or blocked native sharing falls back to the ordinary invitation clipboard',async()=>{
  const cases=[{},
    {canShare:()=>false,share:()=>assert.fail('unsupported data must not open a share sheet')},
    {canShare:()=>{throw new Error('policy');},share:()=>assert.fail('blocked feature must fall back')},
    {share:async()=>{throw Object.assign(new Error('policy'),{name:'NotAllowedError'});}},
  ];
  for(const navigator of cases){
    const app=await ready(navigator);await app.action('share-invite');
    assert.equal(app.copied,invitation(app.state.game.id));assert.equal(app.querySelector('#info-dialog').open,false);
    assert.match(app.querySelector('#toast').textContent,/کۆپی کرا/);
  }
});

test('unavailable clipboard presents a focused selectable invitation and restores focus when closed',async()=>{
  for(const clipboard of [undefined,{writeText:async()=>{throw new Error('blocked');}}]){
    const app=await ready({clipboard}),trigger=app.querySelector('[data-action="share-invite"]');trigger.focus();
    await app.action('share-invite');const field=app.querySelector('#invite-text');
    assert.equal(app.querySelector('#info-dialog').open,true);assert.equal(field.value,invitation(app.state.game.id));
    assert.equal(app.activeElement,field);assert.equal(field.selected,true);assert.equal(app.copied,undefined);
    await app.action('close-dialog');assert.equal(app.activeElement,trigger);assert.equal(app.state.screen,'ready');
  }
});

test('repeated clicks cannot open another share sheet or clipboard fallback while one is pending',async()=>{
  for(const mode of ['share','clipboard']){
    let finish,calls=0;
    const operation=()=>{calls++;return new Promise(resolve=>{finish=resolve;});};
    const app=await ready(mode==='share'?{share:operation}:{clipboard:{writeText:operation}});
    const first=app.action('share-invite');assert.equal(calls,1);
    await app.action('share-invite');assert.equal(calls,1);finish();await first;
    const second=app.action('share-invite');assert.equal(calls,2);finish();await second;
  }
});

test('private management copy remains a separate focused fallback and never opens native sharing',async()=>{
  const app=await ready({share:()=>assert.fail('private access must not use the share sheet'),clipboard:undefined});
  await app.action('copy-management');const field=app.querySelector('#management-link');
  assert.equal(app.querySelector('#info-dialog').open,true);assert.match(field.value,/^https:\/\/hawre\.test\/#manage\/[A-Za-z0-9_-]{32}\/[A-Za-z0-9_-]{32}$/);
  assert.equal(app.activeElement,field);assert.equal(field.selected,true);
  assert.ok(!app.html.includes(field.value));
});
