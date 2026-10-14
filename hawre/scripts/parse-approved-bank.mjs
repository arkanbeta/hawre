// Decode the presentation escaping in the owner's Markdown export, without
// rewriting, normalizing spelling, renumbering choices or restoring omitted items.
export function normalizeExport(markdown) {
  return markdown.split(/\r?\n/).map(line => line
    .replace(/\s*\\\s*$/, '')
    .replace(/\\([\\`*_{}\[\]()#+.!>|-])/g, '$1')
    .replaceAll('&#x20;', ' ')
    .trim()).join('\n');
}

export function parseApprovedBank(markdown) {
  const normalized = normalizeExport(markdown);
  const questions = [];
  const seen = new Set();
  const sections = normalized.matchAll(/^## (HQR\d{3})\n([\s\S]*?)(?=^## |$(?![\s\S]))/gm);
  for (const [, sourceQuestionId, body] of sections) {
    if (seen.has(sourceQuestionId)) throw new Error(`Duplicate source ID: ${sourceQuestionId}`);
    seen.add(sourceQuestionId);
    const field = label => body.split('\n').find(line => line.startsWith(`**${label}:** `))?.slice(`**${label}:** `.length);
    const note = label => body.split('\n').find(line => line.startsWith(`> **${label}:** `))?.slice(`> **${label}:** `.length) ?? '';
    const prompt = field('پرسیاری دروستکەر');
    const friend_prompt = field('پرسیار بۆ هاوڕێ');
    const options = [...body.matchAll(/^- ([a-d])\. (.+)$/gm)].map(([, id, text]) => ({ id, text: text.trim() }));
    if (!prompt || !friend_prompt?.includes('{name}') || options.length < 2 || options.length > 4 || new Set(options.map(o => o.id)).size !== options.length) {
      throw new Error(`Incomplete question: ${sourceQuestionId}`);
    }
    questions.push({
      source_question_id: sourceQuestionId,
      prompt, friend_prompt, options,
      editorial_notes: {
        selection_reason: note('بۆچی هەڵبژێردرا؟'),
        idea_source: note('سەرچاوەی بیرۆکە'),
        image_brief: note('وێنە'),
        image_alt_text_brief: note('دەقی جێگرەوەی وێنە'),
      },
    });
  }
  if (!questions.length) throw new Error('No approved question sections found');
  return { questions, normalized };
}
