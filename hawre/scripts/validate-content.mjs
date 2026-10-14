import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const bank = JSON.parse(readFileSync(new URL('content/questions.ckb.json', root), 'utf8'));
const registry = JSON.parse(readFileSync(new URL('content/sources.json', root), 'utf8'));
const release = process.argv.includes('--release');
const errors = [];
const check = (condition, message) => { if (!condition) errors.push(message); };
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const isoDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const sourceIds = new Set();
for (const source of registry.sources ?? []) {
  check(nonempty(source.id) && !sourceIds.has(source.id), `Duplicate or missing source ID: ${source.id}`);
  sourceIds.add(source.id);
  check(nonempty(source.title) && nonempty(source.publisher) && nonempty(source.scope), `Incomplete source: ${source.id}`);
  try { check(new URL(source.url).protocol === 'https:', `Source must use HTTPS: ${source.id}`); }
  catch { errors.push(`Invalid source URL: ${source.id}`); }
}
check(bank.schema_version === '1.0.0', 'Unsupported schema version');
check(bank.locale === 'ckb' && bank.direction === 'rtl', 'This bank must declare ckb/rtl');
check(Array.isArray(bank.questions) && bank.questions.length > 0, 'Missing questions');
const ids = new Set();
const prompts = new Set();
const counts = { preference: 0, knowledge: 0, conversation: 0 };
const validRegions = new Set(['cross_region', 'bashur', 'bakur', 'rojhilat', 'rojava', 'diaspora']);
let pending = 0;
for (const q of bank.questions ?? []) {
  const label = q.id ?? '(missing ID)';
  check(typeof q.id === 'string' && /^[PKC]\d{3,}$/.test(q.id) && !ids.has(q.id), `Invalid/duplicate question ID: ${label}`);
  ids.add(q.id);
  check(Object.hasOwn(counts, q.type), `${label}: invalid type`);
  if (Object.hasOwn(counts, q.type)) counts[q.type]++;
  const expectedPrefix = {preference:'P', knowledge:'K', conversation:'C'}[q.type];
  check(q.id?.startsWith(expectedPrefix), `${label}: type/ID mismatch`);
  check(q.locale === 'ckb', `${label}: wrong locale`);
  check(nonempty(q.category), `${label}: missing category`);
  check(Array.isArray(q.region_tags) && q.region_tags.length > 0 && q.region_tags.every(r => validRegions.has(r)), `${label}: invalid region tags`);
  check(nonempty(q.prompt) && /\p{Script=Arabic}/u.test(q.prompt), `${label}: missing Sorani prompt`);
  if (q.type === 'preference') {
    check(nonempty(q.friend_prompt) && /\p{Script=Arabic}/u.test(q.friend_prompt), `${label}: missing Sorani friend prompt`);
    check(q.friend_prompt?.split('{name}').length === 2, `${label}: friend prompt needs exactly one creator-name placeholder`);
    check(!/\{[^}]*\}/.test(q.friend_prompt?.replace('{name}', '') ?? ''), `${label}: unknown friend-prompt placeholder`);
  }
  const normalized = typeof q.prompt === 'string' ? q.prompt.normalize('NFC').trim() : '';
  check(!prompts.has(normalized), `${label}: duplicate prompt`);
  prompts.add(normalized);
  const options = Array.isArray(q.options) ? q.options : [];
  check(Array.isArray(q.options), `${label}: options must be an array`);
  check(options.length === (q.type === 'conversation' ? 0 : Math.max(2, Math.min(4, options.length))), `${label}: expected 2–4 options, or none for conversation`);
  const optionIds = new Set();
  const optionTexts = new Set();
  for (const opt of options) {
    check(typeof opt.id === 'string' && /^[a-z]$/.test(opt.id) && !optionIds.has(opt.id), `${label}: invalid/duplicate option ID`);
    check(nonempty(opt.text) && !optionTexts.has(opt.text?.normalize('NFC')), `${label}: blank/duplicate option text`);
    optionIds.add(opt.id); optionTexts.add(opt.text?.normalize('NFC'));
  }
  const visibleCopy = [q.prompt, q.friend_prompt, q.explanation, ...options.map(o => o.text)].filter(Boolean).join(' ');
  check(!/[\u202A-\u202E\u2066-\u2069]/u.test(visibleCopy), `${label}: hidden direction-control character`);
  if (q.type === 'knowledge') {
    check(optionIds.has(q.correct_option_id), `${label}: key is not an option`);
    check(nonempty(q.explanation) && nonempty(q.supported_claim), `${label}: missing explanation/evidence`);
    check(q.fact_check_status === 'desk_checked' && isoDate(q.checked_on), `${label}: missing desk-check metadata`);
    check(Array.isArray(q.source_ids) && q.source_ids.length > 0 && q.source_ids.every(id => sourceIds.has(id)), `${label}: unknown or absent factual source`);
  } else {
    check(!Object.hasOwn(q, 'correct_option_id'), `${label}: preference/conversation must not contain a universal answer key`);
    check(!Object.hasOwn(q, 'chosen_option_id'), `${label}: private creator answer must not be in the content bank`);
    check(q.answer_policy === (q.type === 'preference' ? 'creator_choice' : 'unscored_offline_conversation'), `${label}: incorrect answer policy`);
  }
  check((q.context_source_ids ?? []).every(id => sourceIds.has(id)), `${label}: unknown context source`);
  check(['native_review_pending','approved','retired'].includes(q.editorial_status), `${label}: invalid editorial status`);
  if (q.editorial_status === 'approved') {
    check(nonempty(q.reviewer) && isoDate(q.reviewed_on), `${label}: approval needs reviewer and date`);
  } else if (q.editorial_status !== 'retired') pending++;
}
if (errors.length) {
  console.error(errors.join('\n')); process.exit(1);
}
console.log(`Structural validation passed: ${bank.questions.length} questions; ${JSON.stringify(counts)}; ${sourceIds.size} sources.`);
console.log(`Editorial approval pending: ${pending}. Reviewer and scope are recorded per item; this check does not certify translations or application security.`);
if (release && pending > 0) {
  console.error('Release blocked: unresolved editorial review. No content is published by this command.');
  process.exit(2);
}
console.log(`Validated: ${fileURLToPath(new URL('content/questions.ckb.json', root))}`);
