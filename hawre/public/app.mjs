import { QUESTIONS } from './questions.mjs';
import { QUESTION_ART } from './artwork.mjs';
import { chooseQuestions, replacementQuestion, answersComplete, validName, escapeHTML } from './core.mjs';

import { api, hydrateAttempt, errorText } from './remote.mjs';

const app = document.querySelector('#app');
const dialog = document.querySelector('#info-dialog');
const dialogContent = document.querySelector('#dialog-content');
const n = value => new Intl.NumberFormat('ckb', { useGrouping: false }).format(value);
const e = escapeHTML;
const letters = ['ا', 'ب', 'ج', 'د'];
const paths = {
  arrow: '<path d="m14 6-6 6 6 6M8 12h13"/>',
  back: '<path d="m10 6 6 6-6 6M16 12H3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  cup: '<path d="M4 7h12v9a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V7ZM16 8h2a3 3 0 0 1 0 6h-2M7 3v1M12 2v2M2 22h18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
  mountain: '<path d="m2 20 7-13 5 8 3-5 5 10H2ZM6 12l3 1 2-2"/>',
  music: '<path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/>',
  leaf: '<path d="M20 3C7 1 2 9 6 16s16 2 14-13ZM4 21 16 8M8 17l-1-6M12 13h5"/>',
  people: '<circle cx="9" cy="7" r="3"/><path d="M3 20v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M18 13a5 5 0 0 1 3 5v2"/>',
  book: '<path d="M12 5c-3-2-7-2-10-1v15c3-1 7-1 10 1 3-2 7-2 10-1V4c-3-1-7-1-10 1ZM12 5v15"/>',
  chat: '<path d="M20 15a8 8 0 1 0-14 3l-3 4 6-2a8 8 0 0 0 11-5Z"/><path d="M7 10h8M7 14h5"/>',
  shield: '<path d="m12 2 8 3v6c0 6-8 11-8 11S4 17 4 11V5l8-3Z"/><path d="m8 11 3 3 5-5"/>',
  refresh: '<path d="M20 5v5h-5M4 19v-5h5M19 9a7 7 0 0 0-12-5L4 7M5 15a7 7 0 0 0 12 5l3-3"/>',
  edit: '<path d="m14 5 5 5M4 20l5-1L21 7a2 2 0 0 0-5-5L4 14v6Z"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H3v13h2"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  heart: '<path d="M12 21S1 14 2 7c1-6 8-5 10 0 2-5 9-6 10 0 1 7-10 14-10 14Z"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7v.1"/>',
  device: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2M10 5h4"/>',
  sparkle: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>',
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.heart}</svg>`;
let state = {
  screen: 'home', size: 10, creatorName: '', playerName: '',
  quiz: [], creatorAnswers: {}, playerAnswers: {}, index: 0, editing: false,
  ready: false, result: null, attempt: null, seenQuestionIds: new Set(),
  game:null, busy:false, createRequestId:null, games:[], ownerData:null, apiError:'', savedByMe:false,
};
let navigationVersion=0;
let pendingDelete=null;
let pendingManagement=null;
let toastTimer;
let dialogReturnFocus;
let invitationSharing=false;
let answerTransition = null;
let answerTimer;
const FEEDBACK_DELAY = { correct: 1200, incorrect: 2000 };

function cancelAnswerTransition() {
  clearTimeout(answerTimer);
  const wasPending=Boolean(answerTransition);
  answerTransition=null;
  return wasPending;
}

function toast(message) {
  clearTimeout(toastTimer);
  const target = document.querySelector('#toast');
  target.textContent = message; target.hidden = false;
  toastTimer = setTimeout(() => { target.hidden = true; }, 4200);
}
function openDialog(title, content, actions = '') {
  cancelAnswerTransition();
  dialogReturnFocus = document.activeElement;
  dialogContent.innerHTML = `<div class="dialog-inner"><div class="dialog-top"><h2 id="dialog-title">${e(title)}</h2><button type="button" class="close-button" data-action="close-dialog" aria-label="داخستن">${icon('close')}</button></div>${content}${actions}</div>`;
  dialog.showModal();
}
function closeDialog() { dialog.close(); }
function focusView(position={top:0,left:0}) {
  const target = document.querySelector('#question-title') || document.querySelector('#main');
  target.focus({ preventScroll: true });
  window.scrollTo({ ...position, behavior: 'instant' });
}
function refreshQuestion(){
  // Capture before replacing the DOM: its new height can affect browser scrolling.
  const position={top:window.scrollY,left:window.scrollX};
  render();focusView(position);
}
function navigate(screen, replace = false) {
  navigationVersion++;
  cancelAnswerTransition();
  if(['home','setup','dashboard'].includes(screen))pendingManagement=null;
  if (!['home','setup','answer','review','ready','join','play','result','dashboard','manage','loading','error'].includes(screen)) screen='home';
  if (['answer','review','join','play','result'].includes(screen) && !state.quiz.length) screen='setup';
  if(screen==='ready'&&!state.game)screen='setup';
  if(screen==='ready'&&!state.savedByMe)screen='join';
  if (state.ready && ['setup','answer','review'].includes(screen)) screen=state.attempt?(state.attempt.complete?'result':'play'):state.savedByMe?'ready':'join';
  if (state.attempt && ['ready','join','play'].includes(screen)) screen=state.attempt.complete?'result':'play';
  if (['ready','join','play','result'].includes(screen) && !state.ready) screen='review';
  if (screen==='review' && !answersComplete(state.quiz,state.creatorAnswers)) screen='answer';
  if (screen==='result') {
    state.result=state.attempt?.result??null;
    if(!state.result)screen=state.attempt?'play':'join';
  }
  if (screen==='play' && !state.attempt)screen='join';
  if (['answer','review','ready','join','play','result'].includes(screen) && !validName(state.creatorName)) screen='setup';
  if (['play','result'].includes(screen) && !validName(state.playerName)) screen='join';
  if(screen==='play')state.index=Math.max(0,state.quiz.findIndex(q=>!Object.hasOwn(state.attempt.answers,q.id)));
  const position=state.screen===screen&&['answer','play'].includes(screen)?{top:window.scrollY,left:window.scrollX}:undefined;
  state.screen=screen;
  const target=['join','play','result'].includes(screen)&&state.game?`/?game=${state.game.id}#${screen}`:screen==='manage'||screen==='ready'?`/#manage/${state.game.id}`:`/#${screen}`;
  history[replace?'replaceState':'pushState']({},'',target);
  render();focusView(position);
}

function loadingView(){return '<section class="center-layout"><p class="initial-loading" role="status">یارییەکەت ئامادە دەکرێت…</p></section>';}
function errorView(){return `<section class="center-layout"><div class="success-symbol">${icon('info')}</div><h1>ئێستا ناتوانین بەردەوام بین.</h1><p class="subtitle" role="alert">${e(errorText[state.apiError]||errorText.UNAVAILABLE)}</p><div class="ready-buttons screen-actions"><button class="button button-primary" data-action="retry-load">دووبارە هەوڵ بدە${icon('refresh')}</button><button class="button button-secondary" data-go="home">ماڵەوە</button></div></section>`;}
const dateText=value=>new Intl.DateTimeFormat('ckb',{dateStyle:'medium'}).format(new Date(value));
const gameActive=g=>g.status==='active'&&g.expiresAt>Date.now();
const gameStatus=g=>g.expiresAt<=Date.now()?'بەسەرچووە':g.status==='active'?'چالاکە':'داخراوە';
function dashboardView(){
  return `<section class="workspace page-enter"><div class="workspace-head"><div><h1>یارییەکانم</h1><p>یارییەکانی ئەم وێبگەڕە لێرەن. لینکی تایبەتی بەڕێوەبردن بۆ ئامێرێکی تر هەڵبگرە.</p></div><button class="button button-primary" data-action="reset">یارییەکی نوێ${icon('arrow')}</button></div>${state.games.length?`<div class="saved-games">${state.games.map(g=>`<article class="panel saved-game"><div class="saved-game-heading"><h2>یاریی <bdi>${e(g.creatorName)}</bdi></h2><span class="game-status">${gameStatus(g)}</span></div><p>${n(g.questionCount)} پرسیار · کۆتایی: ${e(dateText(g.expiresAt))}</p><div class="saved-game-actions"><button class="button button-primary button-small" data-game-action="results" data-game-id="${g.id}">ئەنجامەکان ببینە</button>${gameActive(g)?`<button class="button button-secondary button-small" data-game-action="share" data-game-id="${g.id}">${icon('share')}بڵاوی بکەرەوە</button><button class="button button-secondary button-small" data-game-action="copy" data-game-id="${g.id}">${icon('copy')}کۆپیی لینک</button>`:''}</div></article>`).join('')}</div>`:`<div class="panel empty-state">${icon('chat')}<h2>هێشتا یارییەکت نییە.</h2><p>یەکەم یارییەکەت دروست بکە و لینکەکە بۆ هاوڕێکانت بنێرە.</p><button class="button button-primary" data-action="reset">یاری دروست بکە${icon('arrow')}</button></div>`}</section>`;
}
function manageView(){
  const {game:g,results,next}=state.ownerData;
  return `<section class="workspace page-enter"><button class="text-button back-link" data-action="dashboard">${icon('back')}یارییەکانم</button><div class="workspace-head"><div><h1>یاریی <bdi>${e(g.creatorName)}</bdi></h1><p>${n(g.questionCount)} پرسیار · ${gameStatus(g)} · کۆتایی: ${e(dateText(g.expiresAt))}</p></div><button class="button button-secondary button-small" data-game-action="results" data-game-id="${g.id}">${icon('refresh')}نوێکردنەوە</button></div><div class="setup-grid"><div class="panel"><h2>ئەنجامی هاوڕێکانت</h2><p class="field-hint">ئەم لیستە بۆ بەڕێوەبەری یارییەکەیە. ناوەکان ناوی خوازراون.</p>${results.length?`<div class="results-table-wrap"><table class="results-table"><thead><tr><th scope="col">ناو</th><th scope="col">ئەنجام</th><th scope="col">کات</th></tr></thead><tbody>${results.map(r=>`<tr><td><bdi>${e(r.playerName)}</bdi></td><td>${r.complete?`<strong>${n(r.matches)} لە ${n(r.total)}</strong>`:`<span class="field-hint">بەردەوامە · ${n(r.answered)} لە ${n(r.total)}</span>`}</td><td>${e(dateText(r.createdAt))}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty-state"><h3>هێشتا کەسێک دەستی پێ نەکردووە.</h3><p>لینکەکە کۆپی بکە و بۆ هاوڕێکانت بنێرە.</p></div>'}${next!==null?'<button class="button button-secondary button-wide" data-action="more-results">زیاتر ببینە</button>':''}</div><aside class="side-card"><h2>بەڕێوەبردنی یاری</h2>${gameActive(g)?`<label class="field-label" for="game-link">لینکی یاری</label><input id="game-link" class="text-input share-link" dir="ltr" readonly value="${e(inviteUrl(g.id))}"><div class="invitation-actions"><button class="button button-primary button-wide" data-game-action="share" data-game-id="${g.id}">${icon('share')}بڵاوی بکەرەوە</button><button class="button button-secondary button-wide" data-game-action="copy" data-game-id="${g.id}">${icon('copy')}لینک کۆپی بکە</button></div><button class="text-button" data-game-action="close" data-game-id="${g.id}">${icon('lock')}یاری دابخە</button><p class="field-hint">داخستن یارییەکە ڕادەگرێت؛ ئەنجامە تۆمارکراوەکان دەمێننەوە.</p>`:'<p>ئەم یارییە وەڵامی نوێ وەرناگرێت. ئەنجامە تۆمارکراوەکانت لێرەن.</p>'}${managementLinkNote()}<div class="manage-delete"><button class="button button-rose button-wide" data-game-action="delete" data-game-id="${g.id}">یاری بسڕەوە</button><p class="field-hint">سڕینەوە یاری، وەڵام و ئەنجامەکان بە یەکەوە دەسڕێتەوە.</p></div></aside></div></section>`;
}
function beginLoad(url,replace=false){
  cancelAnswerTransition();const version=++navigationVersion;
  history[replace?'replaceState':'pushState']({},'',url);state.screen='loading';render();focusView();return version;
}
function failLoad(error,version){
  if(version!==navigationVersion)return;
  state.apiError=error.message;state.screen='error';render();focusView();
}
async function loadGame(id,replace=false){
  const version=beginLoad(`/?game=${encodeURIComponent(id)}#join`,replace);
  try{
    const data=await api(`games/${encodeURIComponent(id)}`);if(version!==navigationVersion)return;
    state={...state,game:data.game,quiz:data.questions,creatorName:data.game.creatorName,creatorAnswers:{},playerName:data.attempt?.playerName||'',ready:true,savedByMe:false,attempt:data.attempt?hydrateAttempt(data.attempt):null,result:null,editing:false,busy:false};
    state.playerAnswers=state.attempt?.answers||{};navigate(state.attempt?(state.attempt.complete?'result':'play'):'join',true);
  }catch(error){failLoad(error,version);}
}
async function loadDashboard(replace=false){
  const version=beginLoad('/#dashboard',replace);
  try{const data=await api('owner/games');if(version!==navigationVersion)return;state.games=data.games;navigate('dashboard',true);}catch(error){failLoad(error,version);}
}
async function loadOwner(id,more=false,replace=false){
  if(more&&state.ownerData?.next==null)return;
  const previous=more?state.ownerData:null,version=beginLoad(`/#manage/${id}`,replace||more);
  try{
    const data=await api(`owner/games/${id}/results${more?`?before=${previous.next}`:''}`);if(version!==navigationVersion)return;
    state.ownerData={...data,results:more?[...previous.results,...data.results]:data.results};state.game=data.game;state.creatorName=data.game.creatorName;state.ready=true;state.savedByMe=true;state.quiz=[];state.creatorAnswers={};state.attempt=null;state.playerAnswers={};state.result=null;
    navigate('manage',true);
  }catch(error){failLoad(error,version);}
}
async function saveGame(){
  if(state.screen!=='review'||state.ready||state.busy||!answersComplete(state.quiz,state.creatorAnswers)||!validName(state.creatorName))return;
  state.createRequestId??=crypto.randomUUID();state.busy=true;const version=navigationVersion;
  const button=document.querySelector('[data-action="prepare-game"]');if(button){button.disabled=true;button.textContent='لینکەکەت ئامادە دەکرێت…';}
  try{
    const data=await api('owner/games','POST',{creatorName:state.creatorName,questions:state.quiz.map(q=>({id:q.id,optionId:state.creatorAnswers[q.id]})),requestId:state.createRequestId});
    if(version!==navigationVersion)return;
    state.game=data.game;state.ready=true;state.savedByMe=true;state.creatorAnswers={};navigate('ready');
  }catch(error){
    if(version!==navigationVersion)return;
    toast(errorText[error.message]||errorText.UNAVAILABLE);render();
  }finally{state.busy=false;}
}
async function gameAction(action,id){
  if(!/^[A-Za-z0-9_-]{32}$/.test(id)||state.busy)return;
  if(action==='share')return shareInvitation(id);
  if(action==='copy')return copyInvitation(id);
  if(action==='results')return loadOwner(id);
  if(action==='delete'||action==='close'){
    pendingDelete={id,action};
    openDialog(action==='delete'?'ئەم یارییە بسڕیتەوە؟':'ئەم یارییە دابخەیت؟',action==='delete'?'<p>یارییەکە و هەموو وەڵام و ئەنجامەکانی دەسڕێنەوە. ئەم کارە ناگەڕێندرێتەوە.</p>':'<p>کەس ناتوانێت وەڵامی نوێ بنێرێت. ئەنجامەکان بۆ تۆ دەمێننەوە.</p>',`<div class="dialog-actions"><button class="button button-secondary" data-action="close-dialog">بگەڕێوە</button><button class="button button-rose" data-action="confirm-delete">${action==='delete'?'بەڵێ، بیسڕەوە':'بەڵێ، دایبخە'}</button></div>`);
  }
}
async function deleteGame(){
  if(!pendingDelete||state.busy)return;const {id,action}=pendingDelete;pendingDelete=null;state.busy=true;
  try{await api(`owner/games/${id}${action==='close'?'/close':''}`,action==='close'?'POST':'DELETE',action==='close'?{}:undefined);closeDialog();if(action==='close')await loadOwner(id);else{if(state.game?.id===id)clearGame();await loadDashboard();}toast(action==='delete'?'یارییەکە سڕایەوە.':'یارییەکە داخرا.');}
  catch(error){pendingDelete={id,action};toast(errorText[error.message]||errorText.UNAVAILABLE);}finally{state.busy=false;}
}
function clearGame(){state={...state,creatorName:'',playerName:'',quiz:[],creatorAnswers:{},playerAnswers:{},index:0,editing:false,ready:false,savedByMe:false,result:null,attempt:null,game:null,createRequestId:null,seenQuestionIds:new Set()};}
async function routeLocation(){
  captureManagementLink();
  if(pendingManagement){
    const {id,key}=pendingManagement,version=beginLoad(`/#manage/${pendingManagement.id}`,true);
    try{await api(`owner/games/${id}/access`,'POST',{managementKey:key});if(version!==navigationVersion)return;pendingManagement=null;return loadOwner(id,false,true);}
    catch(error){if(error.message==='NOT_FOUND')pendingManagement=null;failLoad(error,version);return;}
  }
  const url=new URL(location.href),id=url.searchParams.get('game'),hash=url.hash.slice(1);
  if(id)return loadGame(id,true);
  if(hash==='dashboard')return loadDashboard(true);
  if(/^manage\/[A-Za-z0-9_-]{32}$/.test(hash))return loadOwner(hash.slice(7),false,true);
  if(['home','setup','answer','review','ready','join','play','result'].includes(hash))return navigate(hash,true);
  navigate('home',true);
}
function captureManagementLink(){
  const match=location.hash.match(/^#manage\/([A-Za-z0-9_-]{32})\/([A-Za-z0-9_-]{32})$/);
  if(!match)return;
  pendingManagement={id:match[1],key:match[2]};
  // Remove the capability from the address/history before any network request.
  // URL fragments are not transmitted as request paths or referrers.
  history.replaceState({},'',`/#manage/${match[1]}`);
}
async function boot(){
  captureManagementLink();
  const version=++navigationVersion;state.screen='loading';render();
  try{await api('session');if(version!==navigationVersion)return;await routeLocation();}catch(error){failLoad(error,version);}
}

function steps(active) {
  return `<div class="flow-steps" aria-label="هەنگاوەکانی دروستکردنی یاری">${['ڕێکخستن','وەڵامدانەوە','پێداچوونەوە','یاری'].map((label, i) => `${i ? '<span class="flow-divider" aria-hidden="true"></span>' : ''}<span class="flow-step ${i === active ? 'is-current' : i < active ? 'is-done' : ''}" ${i === active ? 'aria-current="step"' : ''}><span class="num">${i < active ? icon('check','icon-small') : n(i+1)}</span>${label}</span>`).join('')}</div>`;
}
function backButton(target, label = 'گەڕانەوە') {
  return `<button type="button" class="text-button back-link" data-go="${target}">${icon('back')}${label}</button>`;
}

function homeView() {
  const previewQuestion = QUESTIONS.find(q => q.id === 'P151') || QUESTIONS[0];
  return `<div class="page-wrap page-enter"><section class="hero"><div class="hero-copy"><h1><span>هاوڕێکانت</span><span class="hero-highlight">چەند دەتناسن؟</span></h1><div class="hero-actions"><button type="button" class="button button-primary" data-go="${state.ready?(state.attempt?(state.attempt.complete?'result':'play'):'ready'):'setup'}">${state.attempt?(state.attempt.complete?'ئەنجامەکەم ببینە':'بەردەوام بە لە یاری'):state.ready?'یارییەکەت ببینە':state.quiz.length?'بەردەوام بە لە یارییەکەت':'یارییەک دروست بکە'}${icon('arrow')}</button><button type="button" class="button button-secondary" data-action="help">چۆن یاری بکەم؟${icon('book')}</button></div></div><div class="hero-art"><img src="./assets/gathering.svg" alt="دوو پەرداخە چای لەسەر ڕاخەرێک، لەبەردەم شاخ و خۆر" width="620" height="520">${icon('sparkle','spark')}<div class="preview-card"><div class="preview-top"><span>پرسیارێک بۆ دەستپێکردن</span>${icon('cup','icon-small')}</div><h3>${e(previewQuestion.prompt)}</h3><div class="preview-options">${previewQuestion.options.map((o,i) => `<span class="${i===1?'picked':''}">${e(o.text)}${i===1?icon('check'):''}</span>`).join('')}</div></div></div></section></div>`;
}

function setupView() {
  return `<div class="workspace setup-workspace page-enter">${backButton('home','ماڵەوە')}${steps(0)}<div class="workspace-head"><h1>یارییەک دروست بکە</h1></div><form id="setup-form" class="panel" novalidate><div class="field-group"><label for="creator-name" class="field-label">ناوی تۆ <small>— پێویستە</small></label><input id="creator-name" name="creatorName" required aria-describedby="creator-name-hint creator-name-error" class="text-input" dir="auto" maxlength="96" autocomplete="off" value="${e(state.creatorName)}" placeholder="ناو یان ناوی خوازراو"><p id="creator-name-hint" class="field-hint">ناوی خوازراویش دەکرێت؛ تا ٢٤ پیت.</p><p id="creator-name-error" class="field-error" role="alert" hidden></p></div><fieldset class="field-group"><legend class="field-label">چەند پرسیار؟</legend><div class="size-options">${[5,10,15].map(size=>`<label class="size-choice"><input class="visually-hidden" type="radio" name="size" value="${size}" ${state.size===size?'checked':''}><strong>${n(size)}</strong><span>پرسیار</span></label>`).join('')}</div></fieldset><div class="panel-actions"><button type="submit" class="button button-primary" id="begin-answers">${state.quiz.length && !state.ready?'بەردەوام بە':'دەست پێ بکە'}${icon('arrow')}</button></div></form></div>`;
}

function answerView(player = false) {
  const q=state.quiz[state.index];
  if(!q)return homeView();
  const selected=player?state.attempt?.answers[q.id]:state.creatorAnswers[q.id];
  const title=player?q.friend_prompt.split('{name}').map(e).join(`<bdi>${e(state.creatorName)}</bdi>`):e(q.prompt);
  const progress=Math.round(state.index/state.quiz.length*100);
  const guidance=player?'وەڵامێک هەڵبژێرە؛ دوای ناردن ناگۆڕدرێت.':'وەڵامێک هەڵبژێرە بۆ بەردەوامبوون.';
  return `<div class="quiz-layout"><div class="${player?'visually-hidden':'creator-steps'}">${player?'':steps(1)}</div><div class="quiz-meta"><span>${player?'یاریی هاوڕێیەتی':'وەڵامەکانی تۆ'}</span><strong>پرسیاری ${n(state.index+1)} لە ${n(state.quiz.length)}</strong></div><div class="progress-track" role="progressbar" aria-label="پێشکەوتنی یاری" aria-valuemin="0" aria-valuemax="${state.quiz.length}" aria-valuenow="${state.index}"><div class="progress-fill" data-width="${progress}"></div></div><section class="panel quiz-panel"><div class="question-category"><span class="icon-tile tone-gold">${icon('heart')}</span><span>${player?'پێشبینیی تۆ':'دەربارەی تۆ'}</span>${!player&&!state.ready?`<button class="replace-button" type="button" data-action="replace-question">${icon('refresh')}پرسیارێکی تر</button>`:''}</div><div class="question-heading"><div class="question-copy"><h1 id="question-title" tabindex="-1">${title}</h1></div><img class="question-art" src="${QUESTION_ART[q.id]}" width="360" height="240" alt="" decoding="async"></div><p id="answer-guidance" class="question-instruction">${guidance}</p><div class="answer-options" role="group" aria-labelledby="question-title" aria-describedby="answer-guidance">${q.options.map((o,i)=>`<button type="button" id="answer-${o.id}" class="answer-option ${!player&&selected===o.id?'is-chosen':''}" data-answer="${o.id}" data-question-id="${q.id}" ${player&&selected?'disabled':''}><span class="option-letter" aria-hidden="true">${letters[i]}</span><span>${e(o.text)}</span><span id="answer-marker-${o.id}" class="answer-marker">${!player&&selected===o.id?'وەڵامی تۆ':''}</span></button>`).join('')}</div>${player?'<p id="answer-feedback" class="answer-feedback" role="status" aria-live="polite" aria-atomic="true"></p>':`<div class="quiz-actions"><button type="button" class="text-button" data-action="previous-question">${icon('back')}${state.index===0?'ڕێکخستنی یاری':'پێشوو'}</button></div>`}</section></div>`;
}

function reviewView() {
  return `<div class="workspace page-enter">${steps(2)}<div class="workspace-head"><div><h1>وەڵامەکانت بپشکنە</h1></div>${backButton('answer','گەڕانەوە')}</div><div class="setup-grid"><section><div class="review-callout">${icon('info')}<p>دوای دروستکردنی لینک، وەڵامەکانت ناگۆڕدرێن.</p></div><div class="review-list">${state.quiz.map((q,i)=>`<article class="review-row"><span class="review-num">${n(i+1)}</span><div><h3>${e(q.prompt)}</h3><p>${icon('check')}${e(q.options.find(o=>o.id===state.creatorAnswers[q.id])?.text||'')}</p></div><button type="button" data-edit="${i}" aria-label="گۆڕینی وەڵامی پرسیاری ${n(i+1)}">${icon('edit','icon-small')} گۆڕین</button></article>`).join('')}</div></section><aside class="side-card"><h2>یاریی <bdi>${e(state.creatorName||'هاوڕێ')}</bdi></h2><p>یارییەکەت ٣٠ ڕۆژ چالاکە.</p><div class="summary-stats"><div><strong>${n(state.quiz.length)}</strong><span>پرسیار</span></div></div><button type="button" class="button button-primary button-wide" data-action="prepare-game">لینکی یاری دروست بکە${icon('arrow')}</button></aside></div></div>`;
}
function inviteUrl(id=state.game?.id){return `${location.origin}/?game=${id}#join`;}
function managementLinkNote(){
  return `<div class="management-note"><p>یارییەکەت لەم وێبگەڕە دەناسرێتەوە. بۆ گەڕانەوە لە ئامێرێکی تر، ئەم لینکە تایبەتە بۆ خۆت هەڵبگرە.</p><button class="text-button" type="button" data-action="copy-management">${icon('lock')}لینکی تایبەتی بەڕێوەبردن کۆپی بکە</button><p class="field-hint">ئەم لینکە بۆ خۆتە؛ بۆ هاوڕێکانت مەینێرە. بەو لینکە دەکرێت ئەنجامەکان ببینرێن و یارییەکە بسڕدرێتەوە.</p></div>`;
}
async function copyManagementLink(){
  if(state.busy||!state.savedByMe||!state.game)return;
  state.busy=true;const id=state.game.id;
  try{
    const {managementKey}=await api(`owner/games/${id}/management-link`,'POST',{});
    const link=`${location.origin}/#manage/${id}/${managementKey}`;
    try{await navigator.clipboard.writeText(link);toast('لینکی تایبەتی بەڕێوەبردن کۆپی کرا؛ بۆ خۆت هەڵیبگرە.');}
    catch{openDialog('لینکی تایبەتی بەڕێوەبردن',`<p>ئەم لینکە بۆ خۆت هەڵبگرە؛ بۆ هاوڕێکانت مەینێرە.</p><label for="management-link" class="visually-hidden">لینکی تایبەتی بەڕێوەبردن</label><textarea id="management-link" class="text-input" dir="ltr" readonly>${e(link)}</textarea>`);selectCopyField('#management-link');}
  }catch(error){toast(errorText[error.message]||errorText.UNAVAILABLE);}finally{state.busy=false;}
}
function readyView(){
  return `<section class="center-layout page-enter">${steps(3)}<div class="success-symbol">${icon('check')}</div><h1>لینکی یارییەکەت ئامادەیە!</h1><p class="subtitle">لینکەکە بۆ هاوڕێکانت بنێرە؛ لە ئامێری خۆیان یاری دەکەن.</p><div class="invite-card"><div class="invite-brand">هاوڕێ<span>بانگهێشتی یاری</span></div><h2>یاریی <bdi>${e(state.creatorName)}</bdi></h2><p>پێت وایە وەڵامەکانم دەزانیت؟</p><div class="invite-info"><span>${icon('book')}${n(state.game.questionCount)} پرسیار</span><span>${icon('heart')}بۆ خۆشی</span></div></div><label class="visually-hidden" for="game-link">لینکی یاری</label><input id="game-link" class="text-input share-link" readonly dir="ltr" value="${e(inviteUrl())}"><div class="ready-buttons"><button type="button" class="button button-primary" data-action="share-invite">${icon('share')}بڵاوی بکەرەوە</button><button type="button" class="button button-secondary" data-action="copy-invite">${icon('copy')}لینک کۆپی بکە</button><button type="button" class="button button-secondary" data-action="owner-results">ئەنجامەکان ببینە${icon('arrow')}</button></div><button type="button" class="text-button" data-action="handover">لینکی یاری بکەرەوە</button>${managementLinkNote()}</section>`;
}
function joinView() {
  const creator=state.creatorName||'هاوڕێ';
  return `<section class="center-layout page-enter"><div class="creator-monogram" aria-hidden="true">${e([...creator][0])}</div><p class="eyebrow">بانگهێشت کراویت بۆ یاری</p><h1><bdi>${e(creator)}</bdi> چەند دەناسیت؟</h1><p class="subtitle">هەوڵ بدە وەڵامەکانی هاوڕێکەت پێشبینی بکەیت.</p><form id="join-form" class="panel join-panel" novalidate><label for="player-name" class="field-label">ناوی تۆ <small>— پێویستە</small></label><input id="player-name" required aria-describedby="player-name-hint player-name-error" class="text-input" name="playerName" value="${e(state.playerName)}" dir="auto" maxlength="96" autocomplete="off" placeholder="ناو یان ناوی خوازراو"><p id="player-name-hint">پێش یاری ناوێک بنووسە؛ ناوی خوازراویش دەکرێت، تا ٢٤ پیت.</p><p id="player-name-error" class="field-error" role="alert" hidden></p><div class="join-summary"><span>${n(state.quiz.length)} پرسیار</span><span>بێ سنووری کات</span><span>بۆ خۆشی</span></div><button type="submit" class="button button-primary button-wide">${Object.keys(state.playerAnswers).length?'بەردەوام بە لە یاری':'ئامادەم، با یاری بکەین'}${icon('arrow')}</button></form><p class="result-footer">ناو و ئەنجامەکەت بۆ دروستکەری یاری دەردەکەون. ناوی خوازراو بەکار بهێنە. کوکییەکی پێویست یارییەکەت لەم وێبگەڕەدا بەردەوام دەکات.</p></section>`;
}
function resultView() {
  const {matches,total,percent}=state.result;
  const headline=percent>=80?'زۆر شتی یەکتر دەزانن!':percent>=50?'هێشتا شتی جوان ماوە بۆ ناسین.':'هەر ئێستا گفتوگۆکە دەست پێ دەکات.';
  return `<section class="center-layout page-enter"><p class="eyebrow">یارییەکە تەواو بوو</p><h1>کەمێک زیاتر یەکتر ناسیتان.</h1><p class="subtitle"><bdi>${e(state.playerName||'هاوڕێ')}</bdi> و <bdi>${e(state.creatorName||'هاوڕێکەی')}</bdi></p><div class="panel score-panel"><div class="score-mark"><svg viewBox="0 0 180 180" aria-hidden="true"><circle class="score-ring-bg" cx="90" cy="90" r="76"/><circle class="score-ring-fill" cx="90" cy="90" r="76" stroke-dasharray="${(477.522*percent/100).toFixed(2)} 477.522"/></svg><div class="score-value"><strong>${n(matches)}</strong><span>لە ${n(total)}</span></div></div><h2>${headline}</h2><p>ئەم ئەنجامە تەنها ژمارەی وەڵامە هاوبەشەکانی ئەم یارییەیە. هاوڕێیەتی لە هەر نمرەیەک گەورەترە.</p><div class="score-fraction">${icon('check','icon-small')}${n(matches)} وەڵامی هاوبەش لە ${n(total)} پرسیار</div></div><button type="button" class="text-button" data-action="review-answers">${icon('book')}وەڵامەکانم ببینە</button><div class="result-note">${icon('chat')}<div><h3>کاتی گفتوگۆیە.</h3><p>کەمێک کات بۆ قسەکردن لەسەر هەڵبژاردەکانتان تەرخان بکەن.</p></div></div><div class="result-actions"><button type="button" class="button button-primary" data-action="reset">یارییەکی خۆت دروست بکە${icon('arrow')}</button><button type="button" class="button button-secondary" data-action="copy-invite">${icon('copy')}لینکی یاری کۆپی بکە</button></div><p class="result-footer">ئەنجامەکەت هەڵگیرا. ناوەکان ناوی خوازراون و پشتڕاست نەکراونەتەوە.</p></section>`;
}

function render() {
  const views={loading:loadingView,error:errorView,dashboard:dashboardView,manage:manageView,home:homeView,setup:setupView,answer:()=>answerView(false),review:reviewView,ready:readyView,join:joinView,play:()=>answerView(true),result:resultView};
  app.innerHTML=(views[state.screen]||homeView)();
  document.querySelectorAll('[data-width]').forEach(el=>{el.style.width=`${Number(el.dataset.width)}%`;});
  document.querySelectorAll('[data-nav]').forEach(a=>{if(a.dataset.nav===state.screen)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  const titles={home:'هاوڕێ — هەر پرسیارێک، گفتوگۆیەک',setup:'دروستکردنی یاری — هاوڕێ',answer:'وەڵامەکانی تۆ — هاوڕێ',review:'پێداچوونەوە — هاوڕێ',ready:'یارییەکەت ئامادەیە — هاوڕێ',join:'بانگهێشتی یاری — هاوڕێ',play:'یاریی هاوڕێیەتی — هاوڕێ',result:'ئەنجامی یاری — هاوڕێ'};
  document.title=({dashboard:'یارییەکانم — هاوڕێ',manage:'ئەنجامی هاوڕێکانم — هاوڕێ',...titles})[state.screen]||titles.home;
}

function updateSetup() {
  if(state.ready)return;
  const form=document.querySelector('#setup-form');
  if(!form)return;
  if(state.creatorName!==form.elements.creatorName.value||state.size!==Number(form.elements.size.value))state.createRequestId=null;
  state.creatorName=form.elements.creatorName.value;
  state.size=Number(form.elements.size.value);
}
function beginCreator() {
  if(state.ready||state.busy)return;
  updateSetup();
  const name=requireName('creator-name');
  if(!name)return;
  state.creatorName=name;
  const canResume=state.quiz.length===state.size && !state.ready;
  if(!canResume){state.quiz=chooseQuestions(QUESTIONS,state.size);state.creatorAnswers={};state.seenQuestionIds=new Set(state.quiz.map(q=>q.id));}
  state.index=Math.max(0,state.quiz.findIndex(q=>!Object.hasOwn(state.creatorAnswers,q.id)));
  state.ready=false;state.result=null;state.attempt=null;state.playerAnswers={};state.editing=false;state.createRequestId=null;
  navigate(answersComplete(state.quiz,state.creatorAnswers)?'review':'answer');
}
function reset() {
  if(state.busy)return;
  clearGame();
  if(dialog.open)closeDialog();
  navigate('setup');
}
function confirmReset() {
  if(state.ready){reset();return;}
  if(!state.quiz.length){navigate('setup');return;}
  openDialog('یارییەکی نوێ دەست پێ بکەیت؟','<p>ڕەشنووسی نەهەڵگیراو لەم پەڕەیە دەسڕێتەوە. یارییە هەڵگیراوەکانت لە «یارییەکانم» دەمێننەوە.</p>','<div class="dialog-actions"><button type="button" class="button button-secondary" data-action="close-dialog">بگەڕێوە</button><button type="button" class="button button-primary" data-action="confirm-reset">بەڵێ، یارییەکی نوێ</button></div>');
}
async function copyInvitation(id=state.game?.id){
  if(!/^[A-Za-z0-9_-]{32}$/.test(id))return;
  const text=inviteUrl(id);
  try {await navigator.clipboard.writeText(text);toast('لینکی یاری کۆپی کرا.');}
  catch {openDialog('لینکی یاری','<p>ئەم لینکە کۆپی بکە و بۆ هاوڕێکانت بینێرە.</p><label for="invite-text" class="visually-hidden">لینکی یاری</label><textarea id="invite-text" class="text-input" dir="ltr" readonly>'+e(text)+'</textarea>');selectCopyField('#invite-text');}
}
function selectCopyField(selector){
  const field=document.querySelector(selector);
  field.focus();field.select();
}
async function shareInvitation(id=state.game?.id){
  if(invitationSharing||!/^[A-Za-z0-9_-]{32}$/.test(id))return;
  invitationSharing=true;
  // Construct the play invitation explicitly, never the current management URL.
  const data={title:'هاوڕێ — یاریی هاوڕێیەتی',text:'پێت وایە هاوڕێکەت چەند دەناسیت؟ با یاری بکەین!',url:inviteUrl(id)};
  try{
    try{
      if(typeof navigator.share==='function'&&(typeof navigator.canShare!=='function'||navigator.canShare(data))){
        // Call before any asynchronous work to preserve the user's activation.
        await navigator.share(data);
        return;
      }
    }catch(error){
      // Dismissing the share sheet must not copy or send anything automatically.
      if(error?.name==='AbortError')return;
    }
    await copyInvitation(id);
  }finally{
    invitationSharing=false;
  }
}
function help() {
  openDialog('چۆن یاری بکەم؟',`<div class="help-step"><span class="num">١</span><div><h3>یارییەک دروست بکە</h3><p>ناوەکەت بنووسە و درێژیی یارییەکەت هەڵبژێرە: ٥، ١٠ یان ١٥ پرسیار.</p></div></div><div class="help-step"><span class="num">٢</span><div><h3>وەڵامی خۆت دیاری بکە</h3><p>بە هەڵبژاردنی وەڵام دەچیتە پرسیاری دواتر. بۆ گۆڕین «پێشوو» دابگرە. ئەگەر پرسیارێک لەگەڵ تۆ نەگونجا، «پرسیارێکی تر» هەڵبژێرە.</p></div></div><div class="help-step"><span class="num">٣</span><div><h3>لینکەکە بۆ هاوڕێکەت بنێرە</h3><p>«بڵاوی بکەرەوە» هەڵبژێرە یان لینکەکە کۆپی بکە و بۆ هاوڕێکەت بینێرە. هاوڕێکەت ناوی خۆی دەنووسێت و وەڵامێک هەڵدەبژێرێت. وەڵامی ڕاست سەوزە؛ وەڵامی هەڵە سوورە و وەڵامی ڕاستیش پیشان دەدرێت. وەڵامی نێردراو ناگۆڕدرێت.</p></div></div><div class="help-step"><span class="num">٤</span><div><h3>ئەنجامەکە ببینن</h3><p>هەر وەڵامێکی هاوبەش یەک نمرەی هەیە. ئەنجامەکە لە ٥، ١٠ یان ١٥ دەبێت، بەپێی درێژیی یارییەکە. خێرایی گرنگ نییە.</p></div></div><p>یارییەکان ٣٠ ڕۆژ چالاکن. ناو و ئەنجامی یاریزانەکان لە «یارییەکانم» بۆ دروستکەر دەردەکەون.</p>`);
}
function privacy(){
  openDialog('تایبەتمەندی','<p>هیچ هەژمارێک یان چوونەژوورەوەیەک پێویست نییە. تۆ و هاوڕێکانت تەنها ناوێک دەنووسن. یارییەکانت لەم وێبگەڕە دەناسرێنەوە. بۆ بەڕێوەبردن لە ئامێرێکی تر، لینکی تایبەتی بەڕێوەبردن هەڵبگرە؛ ئەو لینکە بۆ هاوڕێکانت مەبنێرە. ناو و ئەنجامی یاریزانەکان بۆ دروستکەری یاری دەردەکەون؛ لیستی گشتیی نمرەکان نییە.</p><p>ناوی خوازراو، پرسیارە هەڵبژێردراوەکان، وەڵام و ئەنجامەکان لە سێرڤەر هەڵدەگیرێن. وەڵامی دروستکەر تەنها دوای تۆمارکردنی وەڵامی ئەو پرسیارە بۆ یاریزان دەردەکەوێت. زانیاریی هەستیار مەنووسە.</p><p>کوکییەکی پێویست تا ٣٠ ڕۆژ یارییەکەت لەم وێبگەڕە دەناسێتەوە. ئەگەر کوکی بسڕیتەوە یان وێبگەڕ بگۆڕیت، بۆ بەڕێوەبردنی یارییەکانت پێویستت بە لینکی تایبەتی بەڕێوەبردن دەبێت. هەر کەسێک ئەو لینکەی هەبێت دەتوانێت ئەنجامەکان ببینێت و یارییەکە بسڕێتەوە. یاریزانی هاوڕێ بە سڕینەوەی کوکی ناتوانێت هەوڵی پێشووی بەردەوام بکات. یارییەکان دوای ٣٠ ڕۆژ کۆتایی دێن؛ پاککردنەوەی تۆمارە بەسەرچووەکان لە کاتی بەکارهێنانی ماڵپەڕدا ئەنجام دەدرێت.</p><p>دروستکەر دەتوانێت یارییەکە و وەڵامە پەیوەندیدارەکان لە «یارییەکانم» بسڕێتەوە. یاریزان بۆ سڕینەوەی تۆمارەکەی دەتوانێت داوا لە دروستکەر بکات. خزمەتگوزاریی میوانداری تۆمارە تەکنیکییەکان و پاشەکەوتەکانی خۆی هەیە.</p><p>بۆ ڕێگری لە خراپ بەکارهێنان، ژمارەی داواکارییەکان سنووردارە. یارییەکە ڕیکلام یان ئامرازی بەدواداچوونی ڕیکلامی نییە.</p>');
}

function requireName(id) {
  const input=document.querySelector(`#${id}`);
  const error=document.querySelector(`#${id}-error`);
  if(!input||!error)return '';
  const name=validName(input.value);
  if(!name){
    input.setAttribute('aria-invalid','true');
    error.textContent='تکایە ناوێک بنووسە؛ لانیکەم پیتێک یان ژمارەیەک تێدا بێت.';
    error.hidden=false;input.focus();return '';
  }
  input.removeAttribute('aria-invalid');error.hidden=true;input.value=name;
  return name;
}
function showAnswerFeedback(outcome) {
  const q=state.quiz[state.index];
  if(!q || outcome.questionId!==q.id)return;
  for(const option of q.options){
    const button=document.querySelector(`#answer-${option.id}`);
    const marker=document.querySelector(`#answer-marker-${option.id}`);
    if(!button||!marker)continue;
    button.disabled=true;
    if(option.id===outcome.correctId){
      button.classList.add('is-correct');
      marker.innerHTML=`${icon('check','icon-small')}<span>وەڵامی ڕاست</span>`;
    }else if(option.id===outcome.selectedId){
      button.classList.add('is-incorrect');
      marker.innerHTML=`${icon('close','icon-small')}<span>وەڵامی تۆ</span>`;
    }
  }
  const status=document.querySelector('#answer-feedback');
  status.className=`answer-feedback ${outcome.matches?'feedback-correct':'feedback-incorrect'}`;
  const correctText=q.options.find(o=>o.id===outcome.correctId).text;
  status.textContent=outcome.matches?'ڕاستە! وەڵامەکەت وەک وەڵامی هاوڕێکەتە.':`وەڵامەکەت هەڵە بوو. وەڵامی هاوڕێکەت: ${correctText}`;
}
function scheduleFeedback(outcome) {
  cancelAnswerTransition();
  const transition={attempt:state.attempt,index:state.index,id:outcome.questionId};
  answerTransition=transition;
  answerTimer=setTimeout(()=>{
    if(answerTransition!==transition)return;
    answerTransition=null;
    if(state.screen!=='play'||state.attempt!==transition.attempt||state.index!==transition.index||state.quiz[state.index]?.id!==transition.id)return;
    navigate(state.attempt.complete?'result':'play',true);
  },outcome.matches?FEEDBACK_DELAY.correct:FEEDBACK_DELAY.incorrect);
}
function resumeFeedback() {
  if(state.screen!=='play'||dialog.open)return;
  const outcome=state.attempt?.feedbackFor(state.quiz[state.index]?.id);
  if(outcome)scheduleFeedback(outcome);
}
async function chooseAnswer(optionId,questionId){
  if(answerTransition||state.busy||!['answer','play'].includes(state.screen))return;
  const q=state.quiz[state.index];
  if(!q||q.id!==questionId||!q.options.some(o=>o.id===optionId))return;
  if(state.screen==='answer'){
    if(state.ready||!validName(state.creatorName))return;
    state.creatorAnswers[q.id]=optionId;state.createRequestId=null;
    if(state.editing){state.editing=false;navigate('review');}
    else if(state.index<state.quiz.length-1){state.index++;refreshQuestion();}
    else navigate('review');
    return;
  }
  if(!state.attempt||!validName(state.playerName))return;
  const attemptId=state.attempt.id;state.busy=true;
  q.options.forEach(o=>{document.querySelector(`#answer-${o.id}`).disabled=true;});
  document.querySelector('#answer-feedback').textContent='وەڵامەکەت تۆمار دەکرێت…';
  try{
    const {attempt}=await api(`attempts/${attemptId}/answers`,'POST',{questionId:q.id,optionId});
    if(state.attempt?.id!==attemptId)return;
    state.attempt=hydrateAttempt(attempt);state.playerAnswers=state.attempt.answers;
    if(state.screen==='play'&&state.quiz[state.index]?.id===q.id){const outcome=state.attempt.feedbackFor(q.id);showAnswerFeedback(outcome);if(!dialog.open)scheduleFeedback(outcome);}
  }catch(error){
    if(state.attempt?.id!==attemptId)return;
    if(['ANSWER_LOCKED','ANSWER_OUT_OF_ORDER'].includes(error.message)){await loadGame(state.game.id);return;}
    if(state.screen==='play'&&state.quiz[state.index]?.id===q.id){
      q.options.forEach(o=>{document.querySelector(`#answer-${o.id}`).disabled=false;});
      const status=document.querySelector('#answer-feedback');status.className='answer-feedback feedback-incorrect';status.textContent=errorText[error.message]||errorText.UNAVAILABLE;
    }
  }finally{state.busy=false;}
}
function reviewAttempt() {
  if(state.screen!=='result'||!state.attempt?.complete)return;
  const rows=state.quiz.map((q,i)=>{
    const outcome=state.attempt.feedbackFor(q.id);
    const title=q.friend_prompt.split('{name}').map(e).join(`<bdi>${e(state.creatorName)}</bdi>`);
    const selected=q.options.find(o=>o.id===outcome.selectedId).text;
    const correct=q.options.find(o=>o.id===outcome.correctId).text;
    return `<article class="attempt-review-row"><h3>${n(i+1)}. ${title}</h3><p class="${outcome.matches?'feedback-correct':'feedback-incorrect'}">${icon(outcome.matches?'check':'close','icon-small')} وەڵامی تۆ: ${e(selected)}</p>${outcome.matches?'':`<p class="feedback-correct">${icon('check','icon-small')} وەڵامی ڕاست: ${e(correct)}</p>`}</article>`;
  }).join('');
  openDialog('وەڵامەکانت','<p>ئەم پەڕەیە تەنها بۆ بینینەوەیە؛ وەڵام و نمرەی نێردراو ناگۆڕدرێن.</p><div class="attempt-review">'+rows+'</div>');
}

const actions={
  help,privacy,'copy-management':copyManagementLink,'close-dialog':closeDialog,'reset':confirmReset,'confirm-reset':reset,'copy-invite':copyInvitation,'share-invite':shareInvitation,
  'replace-question':()=>{
    if(state.screen!=='answer'||state.ready||state.busy)return;
    cancelAnswerTransition();
    const q=replacementQuestion(QUESTIONS,state.quiz,state.index,state.seenQuestionIds);
    if(!q){toast('ئێستا پرسیاری جێگرەوە بەردەست نییە.');return;}
    const newCycle=state.seenQuestionIds.has(q.id);
    if(newCycle)state.seenQuestionIds=new Set(state.quiz.map(item=>item.id));
    state.seenQuestionIds.add(q.id);
    delete state.creatorAnswers[state.quiz[state.index].id];state.createRequestId=null;state.quiz[state.index]=q;refreshQuestion();
    toast(newCycle?'هەموو پرسیارەکان بینران؛ خولێکی نوێ دەست پێ دەکات.':'پرسیارێکی نوێ هەڵبژێردرا.');
  },
  'previous-question':()=>{if(state.screen!=='answer'||state.ready)return;state.editing=false;if(state.index>0){state.index--;refreshQuestion();}else navigate('setup');},
  'prepare-game':saveGame,
  handover:()=>loadGame(state.game.id),
  'review-answers':reviewAttempt,
  dashboard:loadDashboard,'owner-results':()=>loadOwner(state.game.id),'retry-load':boot,'confirm-delete':deleteGame,'more-results':()=>loadOwner(state.game.id,true),
};
document.addEventListener('click',async event=>{
  if(state.busy&&!['help','privacy','close-dialog'].includes(event.target.closest('[data-action]')?.dataset.action))return;
  const gameControl=event.target.closest('[data-game-action]');
  if(gameControl){event.preventDefault();return gameAction(gameControl.dataset.gameAction,gameControl.dataset.gameId);}
  const answer=event.target.closest('[data-answer]');
  if(answer){event.preventDefault();if(event.detail>1)return;return chooseAnswer(answer.dataset.answer,answer.dataset.questionId);}
  const action=event.target.closest('[data-action]');
  if(action){event.preventDefault();return actions[action.dataset.action]?.();}
  const go=event.target.closest('[data-go]');
  if(go){event.preventDefault();if(go.dataset.go==='setup'&&state.ready){confirmReset();return;}navigate(go.dataset.go);return;}
  const anchor=event.target.closest('a[href^="#"]');
  if(anchor&&!anchor.classList.contains('skip-link')){event.preventDefault();navigate(anchor.getAttribute('href').slice(1));return;}
  const edit=event.target.closest('[data-edit]');
  if(edit&&state.screen==='review'&&!state.ready){const index=Number(edit.dataset.edit);if(!Number.isInteger(index)||index<0||index>=state.quiz.length)return;state.index=index;state.editing=true;navigate('answer');}
});
document.addEventListener('change',event=>{
  if(event.target.closest('#setup-form'))updateSetup();
});
document.addEventListener('input',event=>{
  if((event.target.id==='creator-name'&&!state.ready)||(event.target.id==='player-name'&&!state.attempt)){
    if(event.target.id==='creator-name'){state.creatorName=event.target.value;state.createRequestId=null;}
    else state.playerName=event.target.value;
    const error=document.querySelector(`#${event.target.id}-error`);
    event.target.removeAttribute('aria-invalid');if(error)error.hidden=true;
  }
});
document.addEventListener('submit',async event=>{
  event.preventDefault();
  if(event.target.id==='setup-form')beginCreator();
  if(event.target.id==='join-form'){
    if(state.screen!=='join'||state.attempt){if(state.attempt)navigate(state.attempt.complete?'result':'play');return;}
    const name=requireName('player-name');
    if(!name)return;
    state.playerName=name;
    if(state.busy)return;state.busy=true;
    const button=document.querySelector('#join-form button[type=submit]');if(button)button.disabled=true;
    const version=navigationVersion,gameId=state.game.id;
    try{const {attempt}=await api(`games/${gameId}/attempts`,'POST',{playerName:name});if(version!==navigationVersion)return;state.attempt=hydrateAttempt(attempt);state.playerAnswers=state.attempt.answers;state.playerName=attempt.playerName;state.result=null;state.index=0;navigate(attempt.complete?'result':'play');}
    catch(error){toast(errorText[error.message]||errorText.UNAVAILABLE);if(button)button.disabled=false;}finally{state.busy=false;}
  }
});
dialog.addEventListener('click',event=>{if(event.target===dialog)closeDialog();});
dialog.addEventListener('close',()=>{dialogReturnFocus?.focus?.({preventScroll:true});resumeFeedback();});
window.addEventListener('popstate',()=>routeLocation());
window.addEventListener('beforeunload',event=>{if(state.quiz.length&&!state.ready){event.preventDefault();event.returnValue='';}});
const initialized=boot();
