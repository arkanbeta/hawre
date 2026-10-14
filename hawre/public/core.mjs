export function shuffle(items, random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function chooseQuestions(bank, count, random = Math.random) {
  if (![5, 10, 15].includes(count)) throw new RangeError('Unsupported quiz size');
  const unique = [...new Map(bank.map(q => [q.id, q])).values()];
  if (unique.length < count) throw new RangeError('Not enough questions');
  return shuffle(unique, random).slice(0, count);
}

export function replacementQuestion(bank, quiz, index, seenIds = new Set(), random = Math.random) {
  if (!quiz[index]) throw new RangeError('Unknown question');
  const occupied = new Set(quiz.map(q => q.id));
  const allowed = bank.filter(q => !occupied.has(q.id));
  const unseen = allowed.filter(q => !seenIds.has(q.id));
  const pool = unseen.length ? unseen : allowed;
  if (!pool.length) return null;
  return pool[Math.floor(random() * pool.length)];
}

export function answersComplete(quiz, answers) {
  return quiz.length > 0 && quiz.every(q => Object.hasOwn(answers, q.id) &&
    q.options.some(o => o.id === answers[q.id]));
}

export function scoreQuiz(quiz, creatorAnswers, playerAnswers) {
  if (!answersComplete(quiz, creatorAnswers) || !answersComplete(quiz, playerAnswers)) throw new TypeError('Incomplete or invalid answers');
  const expectedIds = new Set(quiz.map(q => q.id));
  if (Object.keys(playerAnswers).some(id => !expectedIds.has(id))) throw new TypeError('Unexpected question');
  const matches = quiz.reduce((sum, q) => sum + Number(playerAnswers[q.id] === creatorAnswers[q.id]), 0);
  return Object.freeze({ matches, total: quiz.length, percent: Math.round(100 * matches / quiz.length) });
}

// UI attempt integrity only: the browser is not a production trust boundary.
// Snapshot the creator key, accept each answer once, then freeze the result.
export function createAttempt(quiz, creatorAnswers) {
  if (!answersComplete(quiz, creatorAnswers)) throw new TypeError('Incomplete creator key');
  const questions = quiz.map(q => Object.freeze({
    id: q.id, options: Object.freeze(q.options.map(o => Object.freeze({ id: o.id }))),
  }));
  if (new Set(questions.map(q => q.id)).size !== questions.length) throw new TypeError('Duplicate question');
  const key = Object.freeze(Object.fromEntries(questions.map(q => [q.id, creatorAnswers[q.id]])));
  let answers = Object.freeze({});
  let result = null;
  const feedback = new Map();
  return Object.freeze({
    get answers() { return answers; },
    get result() { return result; },
    get complete() { return result !== null; },
    feedbackFor(id) { return feedback.get(id) ?? null; },
    submit(id, optionId) {
      if (result || Object.hasOwn(answers, id)) return null;
      const next = questions.find(q => !Object.hasOwn(answers, q.id));
      if (!next || next.id !== id || !next.options.some(o => o.id === optionId)) return null;
      const outcome = Object.freeze({questionId:id, selectedId:optionId, correctId:key[id], matches:optionId===key[id]});
      answers = Object.freeze({...answers, [id]:optionId});
      feedback.set(id, outcome);
      if (answersComplete(questions, answers)) result = scoreQuiz(questions, key, answers);
      return outcome;
    },
  });
}

export function cleanName(value) {
  const normalized = String(value).normalize('NFC').replace(/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/gu, '').trim();
  const segments = typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter('ckb', { granularity: 'grapheme' }).segment(normalized), s => s.segment)
    : Array.from(normalized);
  return segments.slice(0, 24).join('');
}

export function validName(value) {
  const name = cleanName(value);
  return /[\p{L}\p{N}]/u.test(name) ? name : '';
}

export function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
