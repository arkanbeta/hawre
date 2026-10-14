import { QUESTIONS,CONTENT_VERSION } from '../public/questions.mjs';
import { validName } from '../public/core.mjs';
import { ApiError, json, exact, readBody, checkOrigin, randomToken, isToken, digest, readGuest, guestCookie } from './http.mjs';
const bank=new Map(QUESTIONS.map(q=>[q.id,q]));
const DAY=86400000;
function nickname(value){
  if(typeof value!=='string'||new TextEncoder().encode(value).length>384)throw new ApiError('NAME_REQUIRED');
  const clean=validName(value);if(!clean)throw new ApiError('NAME_REQUIRED');return clean;
}
const stmt=(ctx,sql,...args)=>ctx.db.prepare(sql).bind(...args);
async function rows(ctx,sql,...args){return (await stmt(ctx,sql,...args).all()).results;}
async function first(ctx,sql,...args){return stmt(ctx,sql,...args).first();}
async function guest(ctx){if(!ctx.guest)throw new ApiError('SESSION_REQUIRED',401);return digest(ctx.guest);}
async function owner(ctx){return `browser:${await guest(ctx)}`;}
async function limit(ctx,scope,identity,max,windowMs){
  const window=Math.floor(ctx.now/windowMs),key=await digest(`${scope}:${window}:${identity}`);
  const entry=await stmt(ctx,'INSERT INTO rate_limits (key,hits,expires_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET hits=hits+1 RETURNING hits',key,(window+1)*windowMs).first();
  if(entry.hits>max)throw new ApiError('RATE_LIMITED',429);
}
function gameView(g){return {id:g.id,creatorName:g.creator_name,questionCount:g.question_count,status:g.status,createdAt:g.created_at,expiresAt:g.expires_at};}
function active(g,now){if(!g)throw new ApiError('NOT_FOUND',404);if(g.expires_at<=now)throw new ApiError('GAME_EXPIRED',410);if(g.status!=='active')throw new ApiError('GAME_CLOSED',410);}
async function owned(ctx,id){
  const session=await guest(ctx);
  const g=await first(ctx,'SELECT * FROM games WHERE id=? AND (owner_id=? OR owner_id=? OR EXISTS(SELECT 1 FROM game_managers WHERE game_id=games.id AND session_hash=?))',id,await owner(ctx),ctx.userId??'',session);
  if(!g)throw new ApiError('NOT_FOUND',404);return g;
}
async function questionViews(ctx,id){
  return (await rows(ctx,'SELECT question_id,prompt,friend_prompt,options_json FROM game_questions WHERE game_id=? ORDER BY position',id)).map(q=>({id:q.question_id,prompt:q.prompt,friend_prompt:q.friend_prompt,options:JSON.parse(q.options_json)}));
}
async function attemptFor(ctx,id){
  const a=await first(ctx,'SELECT a.*,g.question_count,g.creator_name,g.status,g.expires_at FROM attempts a JOIN games g ON g.id=a.game_id WHERE a.id=? AND a.session_hash=?',id,await guest(ctx));
  if(!a)throw new ApiError('NOT_FOUND',404);return a;
}
async function attemptView(ctx,a){
  // Joining the key is permitted only for positions already locked in this attempt.
  const answered=await rows(ctx,'SELECT q.question_id,q.correct_option,aa.option_id,aa.matches FROM attempt_answers aa JOIN game_questions q ON q.game_id=? AND q.position=aa.position WHERE aa.attempt_id=? ORDER BY aa.position',a.game_id,a.id);
  const complete=answered.length===a.question_count;
  return {id:a.id,gameId:a.game_id,playerName:a.player_name,complete,answers:answered.map(v=>({questionId:v.question_id,selectedId:v.option_id,correctId:v.correct_option,matches:Boolean(v.matches)})),result:complete?{matches:answered.reduce((n,v)=>n+v.matches,0),total:a.question_count,percent:Math.round(100*answered.reduce((n,v)=>n+v.matches,0)/a.question_count)}:null};
}
async function createGame(ctx,body){
  const userId=await owner(ctx);exact(body,['creatorName','questions','requestId']);
  const name=nickname(body.creatorName);
  if(typeof body.requestId!=='string'||!/^[-a-zA-Z0-9]{16,64}$/.test(body.requestId))throw new ApiError('INVALID_REQUEST');
  if(!Array.isArray(body.questions)||![5,10,15].includes(body.questions.length))throw new ApiError('INVALID_QUESTIONS');
  const seen=new Set();
  const choices=body.questions.map(item=>{exact(item,['id','optionId']);const q=bank.get(item.id);if(!q||seen.has(item.id)||!q.options.some(o=>o.id===item.optionId))throw new ApiError('INVALID_QUESTIONS');seen.add(item.id);return {q,optionId:item.optionId};});
  const hash=await digest(JSON.stringify({name,questions:body.questions}));
  const existing=await first(ctx,'SELECT * FROM games WHERE owner_id=? AND create_key=?',userId,body.requestId);
  if(existing){if(existing.payload_hash!==hash)throw new ApiError('REQUEST_CONFLICT',409);return json({game:gameView(existing)});}
  await limit(ctx,'create',userId,30,DAY);
  if(ctx.network)await limit(ctx,'create-network',ctx.network,60,3600000);
  const id=randomToken(),expiry=ctx.now+30*DAY;
  // D1 batch is transactional: no incomplete game or duplicate request can be published.
  const insert=stmt(ctx,"INSERT INTO games(id,owner_id,creator_name,question_count,content_version,create_key,payload_hash,status,created_at,expires_at) SELECT ?,?,?,?,?,?,?,'active',?,? WHERE (SELECT COUNT(*) FROM games WHERE owner_id=? AND expires_at>?)<20 ON CONFLICT(owner_id,create_key) DO NOTHING",id,userId,name,choices.length,CONTENT_VERSION,body.requestId,hash,ctx.now,expiry,userId,ctx.now);
  const inserts=choices.map(({q,optionId},position)=>stmt(ctx,'INSERT INTO game_questions(game_id,position,question_id,prompt,friend_prompt,options_json,correct_option) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM games WHERE id=?)',id,position,q.id,q.prompt,q.friend_prompt,JSON.stringify(q.options),optionId,id));
  await ctx.db.batch([insert,...inserts]);
  const saved=await first(ctx,'SELECT * FROM games WHERE owner_id=? AND create_key=?',userId,body.requestId);
  if(!saved)throw new ApiError('GAME_LIMIT',409);
  if(saved.payload_hash!==hash)throw new ApiError('REQUEST_CONFLICT',409);
  return json({game:gameView(saved)},201);
}
async function grantManagement(ctx,id,body){
  exact(body,['managementKey']);const session=await guest(ctx);
  await limit(ctx,'management-claim',session,30,3600000);
  if(!isToken(body.managementKey))throw new ApiError('NOT_FOUND',404);
  const keyHash=await digest(body.managementKey);
  const key=await first(ctx,'SELECT game_id FROM game_access_keys WHERE key_hash=? AND game_id=?',keyHash,id);
  if(!key)throw new ApiError('NOT_FOUND',404);
  await stmt(ctx,'INSERT INTO game_managers(game_id,session_hash,created_at) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM games WHERE id=?) ON CONFLICT(game_id,session_hash) DO NOTHING',id,session,ctx.now,id).run();
  return json({granted:true});
}
async function startAttempt(ctx,id,body){
  exact(body,['playerName']);const name=nickname(body.playerName),session=await guest(ctx);
  const g=await first(ctx,'SELECT * FROM games WHERE id=?',id);active(g,ctx.now);
  let a=await first(ctx,'SELECT id FROM attempts WHERE game_id=? AND session_hash=?',id,session);
  if(!a){
    await limit(ctx,'attempt',session,12,3600000);
    const attemptId=randomToken();
    await stmt(ctx,"INSERT INTO attempts(id,game_id,session_hash,player_name,created_at) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM games WHERE id=? AND status='active' AND expires_at>?) AND (SELECT COUNT(*) FROM attempts WHERE game_id=?)<500 ON CONFLICT(game_id,session_hash) DO NOTHING",attemptId,id,session,name,ctx.now,id,ctx.now,id).run();
    a=await first(ctx,'SELECT id FROM attempts WHERE game_id=? AND session_hash=?',id,session);
    if(!a){active(await first(ctx,'SELECT * FROM games WHERE id=?',id),ctx.now);throw new ApiError('GAME_FULL',409);}
  }
  return json({attempt:await attemptView(ctx,await attemptFor(ctx,a.id))});
}
async function submitAnswer(ctx,id,body){
  exact(body,['questionId','optionId']);
  if(typeof body.questionId!=='string'||typeof body.optionId!=='string')throw new ApiError('INVALID_OPTION');
  const a=await attemptFor(ctx,id);
  const q=await first(ctx,'SELECT * FROM game_questions WHERE game_id=? AND question_id=?',a.game_id,body.questionId);
  if(!q||!JSON.parse(q.options_json).some(o=>o.id===body.optionId))throw new ApiError('INVALID_OPTION');
  const previous=await first(ctx,'SELECT option_id FROM attempt_answers WHERE attempt_id=? AND position=?',id,q.position);
  if(previous){if(previous.option_id!==body.optionId)throw new ApiError('ANSWER_LOCKED',409);return json({attempt:await attemptView(ctx,a)});}
  active(a,ctx.now);
  if(a.finished_at!==null)throw new ApiError('ANSWER_LOCKED',409);
  await limit(ctx,'answer',a.session_hash,80,60000);
  await ctx.db.batch([
    stmt(ctx,"INSERT INTO attempt_answers(attempt_id,position,option_id,matches,submitted_at) SELECT a.id,q.position,?,CASE WHEN q.correct_option=? THEN 1 ELSE 0 END,? FROM attempts a JOIN games g ON g.id=a.game_id JOIN game_questions q ON q.game_id=g.id WHERE a.id=? AND a.session_hash=? AND a.finished_at IS NULL AND g.status='active' AND g.expires_at>? AND q.question_id=? AND q.position=(SELECT COUNT(*) FROM attempt_answers WHERE attempt_id=a.id) ON CONFLICT(attempt_id,position) DO NOTHING",body.optionId,body.optionId,ctx.now,id,a.session_hash,ctx.now,body.questionId),
    stmt(ctx,"UPDATE attempts SET finished_at=? WHERE id=? AND finished_at IS NULL AND (SELECT COUNT(*) FROM attempt_answers WHERE attempt_id=attempts.id)=(SELECT question_count FROM games WHERE id=attempts.game_id) AND EXISTS(SELECT 1 FROM games WHERE id=attempts.game_id AND status='active' AND expires_at>?)",ctx.now,id,ctx.now),
  ]);
  const saved=await first(ctx,'SELECT option_id FROM attempt_answers WHERE attempt_id=? AND position=?',id,q.position);
  if(!saved){active(await first(ctx,'SELECT * FROM games WHERE id=?',a.game_id),ctx.now);throw new ApiError('ANSWER_OUT_OF_ORDER',409);}
  if(saved.option_id!==body.optionId)throw new ApiError('ANSWER_LOCKED',409);
  return json({attempt:await attemptView(ctx,await attemptFor(ctx,id))});
}
export async function handleApi(request,options){
  try{
    const ctx={...options,now:options.now??Date.now(),guest:readGuest(request)};
    if(!ctx.db)throw new ApiError('UNAVAILABLE',503);
    checkOrigin(request);
    if(ctx.network)await limit(ctx,'network',ctx.network,1000,600000);
    const parts=new URL(request.url).pathname.split('/').filter(Boolean).slice(1),method=request.method;
    if(parts.join('/')==='session'&&method==='GET'){
      if(ctx.network)await limit(ctx,'session',ctx.network,120,3600000);
      // Bounded cleanup, separate from immutable schema migrations; no content is seeded.
      await ctx.db.batch([stmt(ctx,'DELETE FROM rate_limits WHERE key IN(SELECT key FROM rate_limits WHERE expires_at<? LIMIT 100)',ctx.now),stmt(ctx,'DELETE FROM games WHERE id IN(SELECT id FROM games WHERE expires_at<? LIMIT 100)',ctx.now-DAY)]);
      return json({ready:true},200,ctx.guest?{}:{'Set-Cookie':guestCookie(randomToken())});
    }
    if(parts.join('/')==='owner/games'){
      if(method==='POST')return await createGame(ctx,await readBody(request));
      if(method==='GET')return json({games:(await rows(ctx,'SELECT * FROM games WHERE owner_id=? OR owner_id=? OR EXISTS(SELECT 1 FROM game_managers WHERE game_id=games.id AND session_hash=?) ORDER BY created_at DESC LIMIT 100',await owner(ctx),ctx.userId??'',await guest(ctx))).map(gameView)});
    }
    if(parts[0]==='owner'&&parts[1]==='games'&&isToken(parts[2])){
      const id=parts[2];
      if(parts.length===4&&parts[3]==='access'&&method==='POST')return await grantManagement(ctx,id,await readBody(request));
      const g=await owned(ctx,id);
      if(parts.length===3&&method==='DELETE'){await stmt(ctx,'DELETE FROM games WHERE id=?',id).run();return json({deleted:true});}
      if(parts[3]==='close'&&parts.length===4&&method==='POST'){exact(await readBody(request),[]);await stmt(ctx,"UPDATE games SET status='closed' WHERE id=?",id).run();return json({closed:true});}
      if(parts[3]==='management-link'&&parts.length===4&&method==='POST'){
        exact(await readBody(request),[]);await limit(ctx,'management-link',await guest(ctx),30,3600000);
        const managementKey=randomToken();
        await stmt(ctx,'INSERT INTO game_access_keys(key_hash,game_id,created_at) VALUES(?,?,?)',await digest(managementKey),id,ctx.now).run();
        return json({managementKey});
      }
      if(parts[3]==='results'&&parts.length===4&&method==='GET'){
        const url=new URL(request.url),before=Number(url.searchParams.get('before')??0),offset=Number.isSafeInteger(before)&&before>=0?before:0;
        const items=await rows(ctx,'SELECT a.player_name,a.created_at,a.finished_at,COALESCE(SUM(aa.matches),0) AS matches,COUNT(aa.position) AS answered FROM attempts a LEFT JOIN attempt_answers aa ON aa.attempt_id=a.id WHERE a.game_id=? GROUP BY a.id ORDER BY a.created_at DESC,a.id LIMIT 51 OFFSET ?',id,offset);
        return json({game:gameView(g),results:items.slice(0,50).map(v=>({playerName:v.player_name,complete:v.finished_at!==null,matches:v.finished_at!==null?v.matches:null,answered:v.answered,total:g.question_count,createdAt:v.created_at})),next:items.length>50?offset+50:null});
      }
    }
    if(parts[0]==='games'&&isToken(parts[1])){
      const id=parts[1];
      if(parts.length===2&&method==='GET'){
        const g=await first(ctx,'SELECT * FROM games WHERE id=?',id);active(g,ctx.now);
        const a=ctx.guest?await first(ctx,'SELECT id FROM attempts WHERE game_id=? AND session_hash=?',id,await guest(ctx)):null;
        return json({game:gameView(g),questions:await questionViews(ctx,id),attempt:a?await attemptView(ctx,await attemptFor(ctx,a.id)):null});
      }
      if(parts.length===3&&parts[2]==='attempts'&&method==='POST')return await startAttempt(ctx,id,await readBody(request));
    }
    if(parts[0]==='attempts'&&isToken(parts[1])){
      if(parts.length===2&&method==='GET')return json({attempt:await attemptView(ctx,await attemptFor(ctx,parts[1]))});
      if(parts.length===3&&parts[2]==='answers'&&method==='POST')return await submitAnswer(ctx,parts[1],await readBody(request));
    }
    throw new ApiError('NOT_FOUND',404);
  }catch(error){
    if(error instanceof ApiError)return json({error:error.code},error.status,error.status===429?{'Retry-After':'60'}:{});
    // Never return or log SQL, names, session cookies, keys or request bodies.
    return json({error:'UNAVAILABLE'},503);
  }
}
