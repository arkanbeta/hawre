import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parseApprovedBank } from '../scripts/parse-approved-bank.mjs';
import { OWNER_CORRECTION } from '../scripts/owner-corrections.mjs';
import { readOwnerTextEdits, applyOwnerTextEdits, questionStructureHash } from '../scripts/owner-text-edits.mjs';

const root = new URL('../', import.meta.url);
const raw = readFileSync(new URL('content/imports/2026-10-13-user-selected.md', root), 'utf8');
const bank = JSON.parse(readFileSync(new URL('content/questions.ckb.json', root), 'utf8'));

test('approved upload is unchanged and wording changes only by recorded owner corrections', () => {
  const hash = createHash('sha256').update(raw).digest('hex');
  assert.equal(hash, '2b055f7a202ae34a426e77e28228622ab23abf10060b4a55275b6d4e5c3d52aa');
  assert.equal(bank.approval.source_sha256, hash);
  const { questions } = parseApprovedBank(raw);
  const ownerEdits = readOwnerTextEdits(root);
  const cup=questions.find(q=>q.source_question_id==='HQR051');
  assert.equal(cup.options[1].text,'بە هەردوو دەست لە دەوری ماگەکە');
  cup.options[1].text='بە هەردوو دەست لە دەوری کووپەکە';
  assert.equal(bank.content_version,ownerEdits.content_version);
  assert.equal(bank.approval.corrections.length,1+ownerEdits.edits.length);
  assert.equal(bank.approval.corrections[0].questionId,'P151');
  assert.equal(bank.approval.corrections[0].text,cup.options[1].text);
  assert.deepEqual(bank.approval.corrections,[OWNER_CORRECTION,...ownerEdits.edits]);
  assert.equal(questionStructureHash(bank.questions),ownerEdits.structure_sha256);
  applyOwnerTextEdits(questions,ownerEdits);
  assert.equal(questions.length, 58);
  const projection = ({source_question_id, prompt, friend_prompt, options, editorial_notes}) => ({source_question_id, prompt, friend_prompt, options, editorial_notes});
  assert.deepEqual(bank.questions.map(projection), questions.map(projection));
  assert.equal(bank.questions.reduce((total, q) => total + q.options.length, 0), 143);
  assert.ok(questions.every(q => !/\\|&#x20;|\*\*/.test(q.prompt + q.friend_prompt + q.options.map(o => o.text).join(''))));
});

test('source gaps remain gaps and new IDs never reuse retired production IDs', () => {
  const selected = [1,2,3,5,7,8,9,11,12,13,14,16,17,18,19,20,21,22,23,24,25,27,28,29,31,32,33,34,35,36,38,43,44,45,47,48,51,54,55,60,61,62,63,64,65,67,68,71,73,77,80,82,89,92,93,95,96,100];
  assert.deepEqual(bank.questions.map(q => q.source_question_id), selected.map(n => `HQR${String(n).padStart(3, '0')}`));
  assert.deepEqual(bank.questions.map(q => q.id), selected.map(n => `P${100 + n}`));
  assert.ok(bank.questions.every(q => Number(q.id.slice(1)) > 97));
});
