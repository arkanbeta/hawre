import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { QUESTIONS } from '../public/questions.mjs';
import { QUESTION_ART } from '../public/artwork.mjs';

test('all approved questions resolve to small local SVG artwork with no remote or executable content',()=>{
  assert.deepEqual(Object.keys(QUESTION_ART).sort(),QUESTIONS.map(q=>q.id).sort());
  const paths=new Set(Object.values(QUESTION_ART));
  assert.equal(paths.size,28);
  for(const path of paths){
    assert.match(path,/^\.\/assets\/questions\/[a-z]+\.svg$/);
    const url=new URL(`../public/${path}`,import.meta.url);
    const svg=readFileSync(url,'utf8');
    assert.match(svg,/viewBox="0 0 360 240"/);
    assert.doesNotMatch(svg,/<script|<foreignObject|\bon[a-z]+\s*=|(?:href|src)=|<text|\{name\}|correct|selected/i);
    assert.ok(statSync(url).size<10000);
  }
});
