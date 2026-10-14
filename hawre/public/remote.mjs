export async function api(path,method='GET',body){
  let response;
  try{response=await fetch(`/api/${path}`,{method,credentials:'same-origin',cache:'no-store',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});}catch{throw new Error('NETWORK');}
  let data;try{data=await response.json();}catch{throw new Error('NETWORK');}
  if(!response.ok)throw new Error(data.error||'UNAVAILABLE');return data;
}
export function hydrateAttempt(value){
  const outcomes=new Map(value.answers.map(v=>[v.questionId,Object.freeze({...v})]));
  return Object.freeze({id:value.id,gameId:value.gameId,playerName:value.playerName,complete:value.complete,
    answers:Object.freeze(Object.fromEntries(value.answers.map(v=>[v.questionId,v.selectedId]))),
    result:value.result?Object.freeze({...value.result}):null,feedbackFor:id=>outcomes.get(id)??null});
}
export const errorText={
  NAME_REQUIRED:'تکایە ناوێک بنووسە.',
  SESSION_REQUIRED:'تکایە پەڕەکە نوێ بکەوە و ڕێگە بە کوکییە پێویستەکان بدە.',
  NOT_FOUND:'ئەم یارییە نەدۆزرایەوە یان سڕاوەتەوە.', GAME_CLOSED:'دروستکەری یارییەکە داخستوویەتی.',
  GAME_EXPIRED:'ماوەی ئەم یارییە بەسەرچووە.', RATE_LIMITED:'تکایە کەمێک چاوەڕێ بکە، پاشان دووبارە هەوڵ بدە.',
  GAME_LIMIT:'ژمارەی یارییە چالاکەکانت زۆرە. یارییەکی کۆن بسڕەوە.', GAME_FULL:'ئەم یارییە گەیشتووەتە سنووری یاریزانەکان.',
  ANSWER_LOCKED:'ئەم وەڵامە پێشتر تۆمار کراوە و ناگۆڕدرێت.', ANSWER_OUT_OF_ORDER:'تکایە پرسیارەکان بە ڕیز وەڵام بدەوە.',
  NETWORK:'پەیوەندییەکە پچڕا. دووبارە هەوڵ بدە؛ وەڵامی تۆمارکراو دووبارە ناژمێردرێت.',
  UNAVAILABLE:'ئێستا پەیوەندی بە سێرڤەرەوە ناکرێت. تکایە دووبارە هەوڵ بدە.',
};
