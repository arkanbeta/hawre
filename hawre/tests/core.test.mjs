import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { QUESTIONS } from '../public/questions.mjs';
import { chooseQuestions, replacementQuestion, answersComplete, scoreQuiz, createAttempt, cleanName, validName, escapeHTML } from '../public/core.mjs';

const seeded = seed => () => {seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const answersFor = (quiz, index=0) => Object.fromEntries(quiz.map(q=>[q.id,q.options[index].id]));

test('public bank matches the approved selection, supports varied options and exposes no chosen answer',()=>{
  const canonical=JSON.parse(readFileSync(new URL('../content/questions.ckb.json',import.meta.url)));
  assert.deepEqual(QUESTIONS,canonical.questions.map(({id,category,prompt,friend_prompt,options})=>({id,category,prompt,friend_prompt,options})));
  assert.deepEqual([...new Set(QUESTIONS.map(q=>q.options.length))].sort(),[2,3]);
  for(const q of QUESTIONS){
    assert.equal('correct_option_id' in q,false);
    assert.equal('chosen_option_id' in q,false);
    assert.ok(!q.options.some(o=>o.id==='unknown'||o.text.includes('نازانم')));
  }
  for(const q of canonical.questions){
    assert.equal(q.editorial_status,'approved');
    assert.equal(q.review_scope,'owner_verified_selection_and_wording');
  }
});

test('5, 10 and 15 question games draw unique questions from the full bank',()=>{
  const reached=new Set();
  for(const size of [5,10,15])for(let seed=1;seed<=30;seed++){
    const quiz=chooseQuestions(QUESTIONS,size,seeded(seed));
    assert.equal(quiz.length,size);assert.equal(new Set(quiz.map(q=>q.id)).size,size);
    quiz.forEach(q=>reached.add(q.id));
  }
  assert.equal(reached.size,QUESTIONS.length);
});

test('unsupported sizes and insufficient pools fail rather than silently duplicate',()=>{
  assert.throws(()=>chooseQuestions(QUESTIONS,7),RangeError);
  assert.throws(()=>chooseQuestions([],5),RangeError);
  assert.throws(()=>chooseQuestions(QUESTIONS.slice(0,4),5),RangeError);
  assert.equal(chooseQuestions(QUESTIONS.slice(0,5),5).length,5);
});

test('replacement exhausts the whole unseen bank before repeating, for all game sizes',()=>{
  for(const size of [5,10,15]){
    const random=seeded(size);
    const quiz=chooseQuestions(QUESTIONS,size,random);
    const seen=new Set(quiz.map(q=>q.id));
    for(let i=0;i<QUESTIONS.length-size;i++){
      const replacement=replacementQuestion(QUESTIONS,quiz,0,seen,random);
      assert.ok(!seen.has(replacement.id));
      assert.ok(!quiz.some(q=>q.id===replacement.id));
      quiz[0]=replacement;seen.add(replacement.id);
    }
    assert.equal(seen.size,QUESTIONS.length);
    const next=replacementQuestion(QUESTIONS,quiz,0,seen,random);
    assert.ok(next && !quiz.some(q=>q.id===next.id));
    assert.equal(replacementQuestion(quiz,quiz,0,seen,random),null);
  }
});

test('both players must answer every question with a real option; null or unknown cannot count as complete',()=>{
  const quiz=chooseQuestions(QUESTIONS,5,seeded(3));
  const answers=answersFor(quiz);
  assert.equal(answersComplete(quiz,answers),true);
  for(const invalid of [null,undefined,'unknown','not-an-option']){
    const incomplete={...answers,[quiz[0].id]:invalid};
    assert.equal(answersComplete(quiz,incomplete),false);
    assert.throws(()=>scoreQuiz(quiz,answers,incomplete),TypeError);
    assert.throws(()=>scoreQuiz(quiz,incomplete,answers),TypeError);
  }
});

test('every attainable score uses the selected 5/10/15 denominator and scoring does not mutate answers',()=>{
  for(const size of [5,10,15]){
    const quiz=chooseQuestions(QUESTIONS,size,seeded(size));
    const creator=answersFor(quiz);
    for(let matches=0;matches<=size;matches++){
      const player=Object.fromEntries(quiz.map((q,i)=>[q.id,q.options[i<matches?0:1].id]));
      const snapshot=structuredClone(player);
      const result=scoreQuiz(quiz,creator,player);
      assert.deepEqual(result,{matches,total:size,percent:Math.round(100*matches/size)});
      assert.equal(Object.isFrozen(result),true);
      assert.deepEqual(player,snapshot);
    }
  }
});

test('missing, foreign and invalid question/option input never produces a score',()=>{
  const quiz=chooseQuestions(QUESTIONS,5);const creator=answersFor(quiz);
  const missing={...creator};delete missing[quiz[0].id];
  assert.throws(()=>scoreQuiz(quiz,creator,missing),TypeError);
  assert.throws(()=>scoreQuiz(quiz,creator,{...creator,foreign:'a'}),TypeError);
  const binary=QUESTIONS.find(q=>q.options.length===2);
  assert.throws(()=>scoreQuiz([binary],{[binary.id]:'a'},{[binary.id]:'d'}),TypeError);
});

test('Kurdish and mixed-script names remain readable; directional controls and long names are bounded',()=>{
  assert.equal(cleanName('  ڕۆژ Roj  '),'ڕۆژ Roj');
  assert.equal(cleanName('ڕۆژ\u202E<script>'),'ڕۆژ<script>');
  assert.equal(Array.from(new Intl.Segmenter('ckb',{granularity:'grapheme'}).segment(cleanName('ڕ'.repeat(50)))).length,24);
  assert.equal(cleanName('   '),'');
});

test('untrusted names are escaped rather than interpreted as HTML',()=>{
  assert.equal(escapeHTML('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;');
  assert.equal(escapeHTML("A&B's"),'A&amp;B&#39;s');
});

test('names require visible letters or numbers while allowing Kurdish and nicknames',()=>{
  for(const name of ['', '   ', '\u202E\u2066', '\u200B\u200C', '---', '😊'])assert.equal(validName(name),'');
  for(const name of ['ڕۆژ','ArkanBeta','هاوڕێ ٢','A'])assert.equal(validName(name),name);
});

test('attempts reveal feedback only after a valid in-order answer, and each answer is final',()=>{
  const quiz=chooseQuestions(QUESTIONS,5,seeded(42));
  const attempt=createAttempt(quiz,answersFor(quiz));
  assert.equal(attempt.result,null);assert.equal(attempt.complete,false);
  assert.equal(attempt.feedbackFor(quiz[0].id),null);
  for(const [id,option] of [['foreign','a'],[quiz[1].id,'a'],[quiz[0].id,'unknown']])assert.equal(attempt.submit(id,option),null);
  assert.deepEqual(attempt.answers,{});
  const feedback=attempt.submit(quiz[0].id,'b');
  assert.deepEqual(feedback,{questionId:quiz[0].id,selectedId:'b',correctId:'a',matches:false});
  assert.equal(attempt.feedbackFor(quiz[0].id),feedback);
  assert.equal(attempt.submit(quiz[0].id,'a'),null);
  assert.equal(attempt.answers[quiz[0].id],'b');
  assert.throws(()=>{feedback.matches=true;},TypeError);
  assert.throws(()=>{attempt.answers[quiz[0].id]='a';},TypeError);
  assert.equal(attempt.feedbackFor(quiz[1].id),null);
});

test('attempt snapshots isolate the creator key and freeze scores for every game length',()=>{
  for(const size of [5,10,15]){
    const quiz=structuredClone(chooseQuestions(QUESTIONS,size,seeded(size))),ids=quiz.map(q=>q.id);
    const key=answersFor(quiz),attempt=createAttempt(quiz,key),emptySnapshot=attempt.answers;
    key[ids[0]]='b';quiz[0].id='changed';quiz[1].options[0].id='changed';quiz.length=0;
    for(const [i,id] of ids.entries())attempt.submit(id,i===0?'b':'a');
    assert.equal(attempt.complete,true);
    assert.deepEqual(attempt.result,{matches:size-1,total:size,percent:Math.round(100*(size-1)/size)});
    assert.deepEqual(emptySnapshot,{});
    const result=attempt.result,answers=attempt.answers;
    for(const id of ids)assert.equal(attempt.submit(id,'a'),null);
    assert.equal(attempt.result,result);assert.equal(attempt.answers,answers);
    assert.throws(()=>{result.matches=size;},TypeError);
    assert.throws(()=>{attempt.result={matches:size};},TypeError);
  }
});

test('attempt creation rejects empty, incomplete, invalid or duplicate creator keys',()=>{
  const quiz=chooseQuestions(QUESTIONS,5,seeded(2));
  assert.throws(()=>createAttempt([],{}),TypeError);
  assert.throws(()=>createAttempt(quiz,{}),TypeError);
  assert.throws(()=>createAttempt(quiz,{...answersFor(quiz),[quiz[0].id]:'unknown'}),TypeError);
  assert.throws(()=>createAttempt([quiz[0],quiz[0]],answersFor(quiz)),TypeError);
});
