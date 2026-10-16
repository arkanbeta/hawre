import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parseApprovedBank } from './parse-approved-bank.mjs';
import { OWNER_CORRECTION,applyOwnerCorrections } from './owner-corrections.mjs';
import { readOwnerTextEdits,applyOwnerTextEdits } from './owner-text-edits.mjs';

const root = new URL('../', import.meta.url);
const sourcePath = 'content/imports/2026-10-13-user-selected.md';
const raw = readFileSync(new URL(sourcePath, root), 'utf8');
const { questions: selected, normalized } = parseApprovedBank(raw);
applyOwnerCorrections(selected);
const ownerEdits=readOwnerTextEdits(root);
applyOwnerTextEdits(selected,ownerEdits);
if (selected.length !== 58 || !raw.includes('okey chat now use exactly') || !raw.includes('these questions this questions were verifyed by me')) {
  throw new Error('This import requires the exact owner-approved selection');
}

// Internal mixing tags only; never shown as categories or selection controls.
const categories = {
  food: [1, 13, 19, 21, 32, 47, 48, 51, 60, 67, 82, 93],
  sleep: [18, 24, 29, 43, 54],
  digital: [2, 7, 9, 14, 17, 20, 22, 27, 28, 36, 64, 73, 77, 92, 95, 96],
  everyday: [12, 25, 34, 35, 44, 45, 55, 68, 71, 80, 100],
  friendship: [3, 5, 8, 11, 16, 23, 31, 33, 38, 61, 62, 63, 65, 89],
};
const categoryFor = number => {
  const matches = Object.entries(categories).filter(([, ids]) => ids.includes(number));
  if (matches.length !== 1) throw new Error(`Missing or duplicate mixing tag for HQR${number}`);
  return matches[0][0];
};
const bank = {
  schema_version: '1.0.0',
  content_version: ownerEdits.content_version,
  locale: 'ckb', direction: 'rtl', status: 'owner_approved',
  generated_on: ownerEdits.reviewed_on || '2026-10-14',
  approval: {
    reviewer: 'project_owner', reviewed_on: '2026-10-13',
    review_scope: 'owner_verified_selection_and_wording',
    source_file: sourcePath,
    source_sha256: createHash('sha256').update(raw).digest('hex'),
    instruction: 'okey chat now use exactly',
    confirmation: 'these questions this questions were verifyed by me',
    corrections:[OWNER_CORRECTION,...ownerEdits.edits],
    owner_text_edits_file:'content/owner-text-edits.json',
  },
  notes: [
    'Only the 58 questions present in the owner-edited upload are active. Its older 100-item/pending-approval boilerplate is historical.',
    'Creator prompts, friend prompts, choice IDs and order are preserved. Owner wording corrections are recorded in approval.corrections and content/owner-text-edits.json; the original approved upload is kept unchanged.',
    'HQR source identifiers remain in editorial metadata. P101–P200 map to HQR001–HQR100 with the exact same gaps; previous production IDs are not reused.',
    'The owner explicitly verified this selection. This records owner approval, not independent professional linguistic certification or approval of every interface string.',
    'Categories are private-to-the-editorial-workflow mixing tags, not player controls. These personal preferences have no universal answer key.',
    'Source observations and optional image briefs are retained from the supplied file; they were not independently researched again during import. No new question assets are introduced.',
    'HQR029 preserves a wording difference in the approved upload: the friend prompt adds that the creator is not in a hurry. No silent wording correction was made.',
    'Published games snapshot their wording and creator answers in server storage. Public question data contains no creator selections. Existing games keep their original snapshots when the bank changes.',
  ],
  questions: selected.map(q => {
    const number = Number(q.source_question_id.slice(3));
    return {
      id: `P${100 + number}`, source_question_id: q.source_question_id,
      type: 'preference', locale: 'ckb', category: categoryFor(number), region_tags: ['cross_region'],
      prompt: q.prompt, friend_prompt: q.friend_prompt, options: q.options,
      answer_policy: 'creator_choice',
      context_source_ids: [...new Set(q.editorial_notes.idea_source.match(/\bS\d{2}\b/g) ?? [])].map(id => `USR_${id}`),
      editorial_status: 'approved', reviewer: 'project_owner', reviewed_on: '2026-10-13',
      review_scope: 'owner_verified_selection_and_wording',
      editorial_notes: q.editorial_notes,
    };
  }),
};

// Keep historical source records and label the supplied research as provenance,
// rather than implying that this import independently checked the websites.
const registryPath = new URL('content/sources.json', root);
const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
registry.sources = registry.sources.filter(source => !source.id.startsWith('USR_S'));
const sourceRows = normalized.split('\n').filter(line => /^\| S\d{2} \|/.test(line));
if (sourceRows.length !== 21) throw new Error('Unexpected source registry in approved export');
for (const row of sourceRows) {
  const [, sourceId, title, links, date, scope] = row.split('|').map(part => part.trim());
  const url = links.match(/https:\/\/[^\s\[\]()]+/)?.[0];
  if (!url) throw new Error(`Missing URL for ${sourceId}`);
  registry.sources.push({
    id: `USR_${sourceId}`, title, publisher: title.split(' — ')[0], url,
    kind: 'user_supplied_research', supplied_checked_on: date,
    scope, provenance: sourcePath,
    verification_note: 'Observation reported in the supplied research file; not independently revisited during this import.',
  });
}
writeFileSync(new URL('content/questions.ckb.json', root), JSON.stringify(bank, null, 2) + '\n');
writeFileSync(registryPath, JSON.stringify(registry, null, 2) + '\n');
console.log(`Imported ${bank.questions.length} owner-selected questions with the recorded owner wording corrections and ${sourceRows.length} supplied research records.`);
