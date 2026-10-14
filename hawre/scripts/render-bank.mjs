import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const bank = JSON.parse(readFileSync(new URL('content/questions.ckb.json', root), 'utf8'));
const letters = ['ا', 'ب', 'ج', 'د'];
const lines = [
  '# هاوڕێ — بانکی پرسیارەکان', '',
  `**پرسیارە کەسییەکان — وەشانی ${bank.content_version}**`, '',
  '**ئەم پرسیارانە لەلایەن خاوەن پڕۆژەکەوە پەسەند کراون.**', '',
  'ئەم لیستە بۆ پێداچوونەوەی ناوەڕۆکە، نە پەڕەیەک لە ناو یارییەکە. پرسیارەکان لە عادەت و هەڵبژاردەکانی ژیانی ڕۆژانە نزیکن و دوو تا چوار هەڵبژاردەیان هەیە.', '',
  'پرسیارە کەسییەکان وەڵامی ڕاستی گشتییان نییە؛ دروستکەری یارییەکە وەڵامەکانی خۆی هەڵدەبژێرێت.', '',
];
for(const q of bank.questions) {
  if(q.type !== 'preference') throw new Error('Only selected preference questions belong in this release');
  lines.push(`## ${q.id} · ${q.source_question_id}`, '', `**پرسیاری دروستکەر:** ${q.prompt}`, '', `**پرسیار بۆ هاوڕێ:** ${q.friend_prompt}`, '');
  q.options.forEach((o,i) => lines.push(`- ${letters[i]}. ${o.text}`));
  lines.push('');
}
writeFileSync(new URL('content/QUESTION_BANK_CKB.md', root), lines.join('\n')+'\n');
console.log(`Rendered ${bank.questions.length} selected questions from canonical JSON.`);
