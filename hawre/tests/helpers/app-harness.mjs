import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { QUESTIONS } from '../../public/questions.mjs';
import { QUESTION_ART } from '../../public/artwork.mjs';
import * as core from '../../public/core.mjs';
import { hydrateAttempt,errorText } from '../../public/remote.mjs';
import { database,client } from './database.mjs';
const source=readFileSync(new URL('../../public/app.mjs',import.meta.url),'utf8').replace(/^import .*;\n/gm,'');

// Tests shipped DOM handlers against the real API and SQL with controlled
// timers. It does not claim layout, browser, or accessibility-tree verification.
export async function appHarness(options={}){
  const db=options.db||database(),transport=options.transport||client(db,options.userId??null);
  let html='',timerId=0,renderCount=0,requests=[],activeElement=null,scrollY=0,scrollX=0;
  const scrollCalls=[];
  const handlers=new Map(),windowHandlers=new Map(),dialogHandlers=new Map(),nodes=new Map(),timers=new Map();
  const element=()=>{
    const classes=new Set();
    return {value:'',textContent:'',innerHTML:'',disabled:false,hidden:false,attributes:new Map(),
      get className(){return [...classes].join(' ');},set className(value){classes.clear();value.split(/\s+/).filter(Boolean).forEach(c=>classes.add(c));},
      classList:{add(...values){values.forEach(c=>classes.add(c));},contains(value){return classes.has(value);}},
      focus(options){this.focused=true;this.focusOptions=options;activeElement=this;},select(){this.selected=true;},setAttribute(k,v){this.attributes.set(k,v);},removeAttribute(k){this.attributes.delete(k);}};
  };
  const staticNodes=new Map(['#main','#toast','#dialog-content'].map(key=>[key,element()]));
  let dialogHTML='';
  Object.defineProperty(staticNodes.get('#dialog-content'),'innerHTML',{get:()=>dialogHTML,set(value){
    for(const match of dialogHTML.matchAll(/id="([^"]+)"/g))nodes.delete('#'+match[1]);
    dialogHTML=value;
  }});
  const dialog={...element(),open:false,showModal(){this.open=true;},close(){this.open=false;dialogHandlers.get('close')?.();},addEventListener:(type,fn)=>dialogHandlers.set(type,fn)};
  const app={get innerHTML(){return html;},set innerHTML(value){html=value;nodes.clear();renderCount++;if(options.resetScrollOnRender)scrollY=0;}};
  const location={};
  function setURL(url){const parsed=new URL(url,'https://hawre.test');Object.assign(location,{href:parsed.href,hash:parsed.hash,search:parsed.search,origin:parsed.origin});}
  setURL(options.url||'/');
  function querySelector(selector){
    if(selector==='#app')return app;if(selector==='#info-dialog')return dialog;if(staticNodes.has(selector))return staticNodes.get(selector);
    const markup=html+(dialog.open?dialogHTML:'');
    const tag=selector.startsWith('#')?markup.match(new RegExp(`<[^>]+id="${selector.slice(1)}"[^>]*>`))?.[0]:selector.startsWith('[data-action=')?markup.match(new RegExp(`<[^>]+${selector.slice(1,-1)}[^>]*>`))?.[0]:null;
    if(!tag)return null;if(nodes.has(selector))return nodes.get(selector);
    const node=element();nodes.set(selector,node);node.hidden=/ hidden(?:[ >])/.test(tag);node.value=tag.match(/value="([^"]*)"/)?.[1]||'';
    if(tag.startsWith('<textarea'))node.value=markup.slice(markup.indexOf(tag)+tag.length).split('</textarea>')[0];
    node.className=tag.match(/class="([^"]*)"/)?.[1]||'';node.disabled=/ disabled(?:[ >])/.test(tag);
    if(selector==='#setup-form')node.elements={creatorName:querySelector('#creator-name'),size:{value:html.match(/name="size" value="(\d+)" checked/)?.[1]||''}};
    return node;
  }
  const context=vm.createContext({QUESTIONS,QUESTION_ART,...core,hydrateAttempt,errorText,URL,crypto,console,Intl,Date,
    document:{querySelector,querySelectorAll:()=>[],get activeElement(){return activeElement;},addEventListener:(type,handler)=>handlers.set(type,handler)},
    window:{get scrollY(){return scrollY;},get scrollX(){return scrollX;},scrollTo(position){scrollY=position.top??scrollY;scrollX=position.left??scrollX;scrollCalls.push({...position});},addEventListener:(type,fn)=>windowHandlers.set(type,fn)},history:{pushState(_s,_t,url){setURL(url);},replaceState(_s,_t,url){setURL(url);}},location,
    api:async(...args)=>{requests.push(args);return options.api?options.api(transport,...args):transport.api(...args);},navigator:{clipboard:{writeText:async text=>{context.copied=text;}},...options.navigator},
    setTimeout:(fn,delay)=>{const id=++timerId;timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id)});
  vm.runInContext(source,context);await vm.runInContext('initialized',context);
  const dispatch=(type,target,extra={})=>handlers.get(type)({target,detail:1,preventDefault(){},...extra});
  const click=(selector,dataset,extra={})=>dispatch('click',{closest:s=>s===selector?{dataset}:null},extra);
  const go=screen=>click('[data-go]',{go:screen}),action=name=>click('[data-action]',{action:name}),submit=id=>dispatch('submit',{id});
  const flush=()=>{for(const [id,{fn,delay}] of [...timers])if(delay===1200||delay===2000){timers.delete(id);fn();}};
  const questionId=()=>html.match(/data-question-id="([^"]+)"/)?.[1];
  const select=(option='a',id=questionId(),extra={})=>click('[data-answer]',{answer:option,questionId:id},extra);
  const answer=async(option='a')=>{await select(option);flush();};
  const begin=async(size=5,name='ڕۆژ')=>{await go('setup');const form=querySelector('#setup-form');form.elements.creatorName.value=name;form.elements.size.value=String(size);dispatch('change',{closest:s=>s==='#setup-form'?form:null});await submit('setup-form');};
  return {db,transport,requests,get html(){return html;},get hash(){return location.hash;},get url(){return location.href;},get state(){return vm.runInContext('state',context);},get renderCount(){return renderCount;},get pending(){return [...timers.values()].filter(t=>t.delay!==4200);},get copied(){return context.copied;},
    get activeElement(){return activeElement;},get scrollY(){return scrollY;},scrollCalls,scrollTo(top){scrollY=top;},querySelector,go,action,submit,begin,select,answer,flush,questionId,edit:i=>click('[data-edit]',{edit:String(i)}),gameAction:(gameAction,gameId)=>click('[data-game-action]',{gameAction,gameId}),
    async pop(url){setURL(url);await windowHandlers.get('popstate')();},
    async join(name='ئاڤین'){querySelector('#player-name').value=name;await submit('join-form');},
    async finishCreator(size=5){for(let i=0;i<size;i++)await answer();await action('prepare-game');},
    async friend(){return appHarness({db,userId:null,url:`/?game=${vm.runInContext('state.game.id',context)}#join`});},
    async reload(){return appHarness({db,transport,url:location.href});},
  };
}
