import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseApprovedBank } from './parse-approved-bank.mjs';
import { OWNER_CORRECTION, applyOwnerCorrections } from './owner-corrections.mjs';

const defaultRoot = new URL('../', import.meta.url);
export const APPROVED_SOURCE_SHA = '2b055f7a202ae34a426e77e28228622ab23abf10060b4a55275b6d4e5c3d52aa';
const sourceFile = 'content/imports/2026-10-13-user-selected.md';
const ledgerFile = 'content/owner-text-edits.json';
const bankFile = 'content/questions.ckb.json';
const readJSON = url => JSON.parse(readFileSync(url, 'utf8').replace(/^\uFEFF/, ''));
const digest = value => createHash('sha256').update(value).digest('hex');
function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  return value;
}
export function questionStructureHash(questions) {
  return digest(JSON.stringify(stable(questions.map(({ prompt, friend_prompt, options, ...rest }) => ({
    ...rest, options: options.map(({ text, ...option }) => option),
  })))));
}
export function readOwnerTextEdits(root = defaultRoot) {
  const ledger = readJSON(new URL(ledgerFile, root));
  if (ledger.schema_version !== 1 || ledger.source_sha256 !== APPROVED_SOURCE_SHA ||
      !/^[a-f0-9]{64}$/.test(ledger.structure_sha256) || !/^\d+\.\d+\.\d+$/.test(ledger.content_version) || !Array.isArray(ledger.edits)) {
    throw new Error('The owner text-edit record is invalid. Restore it from Git before continuing.');
  }
  return ledger;
}
export function approvedTextBaseline(root = defaultRoot) {
  const raw = readFileSync(new URL(sourceFile, root), 'utf8');
  if (digest(raw) !== APPROVED_SOURCE_SHA) throw new Error('The archived question upload changed. Edit content/questions.ckb.json instead.');
  return applyOwnerCorrections(parseApprovedBank(raw).questions);
}
const productionId = sourceId => `P${100 + Number(sourceId.slice(3))}`;
function textSlot(questions, edit) {
  const q = questions.find(value => value.source_question_id === edit.sourceQuestionId);
  if (!q || edit.questionId !== productionId(q.source_question_id)) throw new Error('A text correction references an unknown question.');
  if (['prompt', 'friend_prompt'].includes(edit.field) && edit.optionId === undefined) return [q, edit.field];
  if (edit.field === 'option.text') {
    const option = q.options.find(value => value.id === edit.optionId);
    if (option) return [option, 'text'];
  }
  throw new Error('Only prompt, friend_prompt and existing option text may be corrected.');
}
export function applyOwnerTextEdits(questions, ledger) {
  const seen = new Set();
  for (const edit of ledger.edits) {
    const key = `${edit.sourceQuestionId}:${edit.field}:${edit.optionId ?? ''}`;
    if (seen.has(key)) throw new Error('Duplicate owner text correction.');
    seen.add(key);
    const [target, field] = textSlot(questions, edit);
    if (target[field] !== edit.previousText || typeof edit.text !== 'string' || !edit.text.trim() ||
        edit.reviewer !== 'project_owner' || !/^\d{4}-\d{2}-\d{2}$/.test(edit.reviewedOn)) {
      throw new Error(`Invalid owner text correction for ${edit.questionId}.`);
    }
    target[field] = edit.text;
  }
  return questions;
}
const textProjection = questions => questions.map(q => ({
  source_question_id: q.source_question_id, prompt: q.prompt, friend_prompt: q.friend_prompt,
  options: q.options.map(({ id, text }) => ({ id, text })),
}));
export function verifyOwnerTextBank(root = defaultRoot) {
  const bank = readJSON(new URL(bankFile, root));
  const ledger = readOwnerTextEdits(root);
  const expected = applyOwnerTextEdits(approvedTextBaseline(root), ledger);
  if (questionStructureHash(bank.questions) !== ledger.structure_sha256) throw new Error('Question structure or metadata changed; only wording edits are supported.');
  if (bank.approval.source_sha256 !== APPROVED_SOURCE_SHA || bank.content_version !== ledger.content_version ||
      !isDeepStrictEqual(bank.approval.corrections, [OWNER_CORRECTION, ...ledger.edits]) ||
      !isDeepStrictEqual(textProjection(bank.questions), textProjection(expected))) {
    throw new Error('Question wording has unrecorded changes. Run node scripts/record-text-edits.mjs after reviewing your spelling edits.');
  }
  return { bank, ledger };
}
function runScript(root, name, ...args) {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL(`scripts/${name}`, root)), ...args], {
    cwd: fileURLToPath(root), encoding: 'utf8',
  });
  if (result.error || result.status !== 0) throw new Error(result.error?.message || result.stderr?.trim() || result.stdout?.trim() || `${name} failed.`);
  return result.stdout;
}
export function recordOwnerTextEdits(root = defaultRoot) {
  const bank = readJSON(new URL(bankFile, root));
  const previous = readOwnerTextEdits(root);
  const baseline = approvedTextBaseline(root);
  const previouslyApproved = applyOwnerTextEdits(structuredClone(baseline), previous);
  if (questionStructureHash(bank.questions) !== previous.structure_sha256) {
    throw new Error('Edit only prompt, friend_prompt and options[].text. Question IDs, option IDs, order and metadata must stay unchanged.');
  }
  if (bank.approval.source_sha256 !== APPROVED_SOURCE_SHA || bank.content_version !== previous.content_version) {
    throw new Error('Do not edit the approval metadata or content_version. The recording command manages them.');
  }
  runScript(root, 'validate-content.mjs', '--release');
  const date = new Date().toISOString().slice(0, 10);
  const edits = [];
  for (let i = 0; i < baseline.length; i++) {
    const original = baseline[i], current = bank.questions[i];
    const add = (field, before, after, optionId) => {
      if (before === after) return;
      const old = previous.edits.find(value => value.sourceQuestionId === original.source_question_id && value.field === field && value.optionId === optionId && value.text === after);
      edits.push(old ?? {
        questionId: current.id, sourceQuestionId: original.source_question_id, field,
        ...(optionId === undefined ? {} : { optionId }), previousText: before, text: after,
        reviewedOn: date, reviewer: 'project_owner', reason: 'Wording reviewed and recorded locally by the project owner.',
      });
    };
    add('prompt', original.prompt, current.prompt);
    add('friend_prompt', original.friend_prompt, current.friend_prompt);
    original.options.forEach((option, j) => add('option.text', option.text, current.options[j].text, option.id));
  }
  const changed = !isDeepStrictEqual(textProjection(bank.questions), textProjection(previouslyApproved));
  const version = previous.content_version.split('.').map(Number);
  if (changed) version[2]++;
  const ledger = { ...previous, content_version: version.join('.'), reviewed_on: changed ? date : previous.reviewed_on, edits };
  bank.content_version = ledger.content_version;
  bank.approval.corrections = [OWNER_CORRECTION, ...edits];
  bank.approval.owner_text_edits_file = ledgerFile;
  if (changed) bank.generated_on = date;
  bank.notes = bank.notes.map(note => note.startsWith('Creator prompts, friend prompts, choice IDs and order are preserved.')
    ? 'Question identity and option order are preserved. Owner wording corrections are recorded in approval.corrections and content/owner-text-edits.json; the original approved upload remains unchanged.'
    : note);
  writeFileSync(new URL(ledgerFile, root), JSON.stringify(ledger, null, 2) + '\n', 'utf8');
  writeFileSync(new URL(bankFile, root), JSON.stringify(bank, null, 2) + '\n', 'utf8');
  const output = runScript(root, 'build-content.mjs');
  verifyOwnerTextBank(root);
  return { changed, contentVersion: ledger.content_version, corrections: edits.length, output };
}
