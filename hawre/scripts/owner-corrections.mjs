// Later owner instructions amend the archived approved upload, which stays intact.
export const OWNER_CORRECTION={
  questionId:'P151',sourceQuestionId:'HQR051',optionId:'b',
  previousText:'بە هەردوو دەست لە دەوری ماگەکە',
  text:'بە هەردوو دەست لە دەوری کووپەکە',
  reviewedOn:'2026-10-14',reviewer:'project_owner',
  reason:'Owner requested cup wording instead of mug in the homepage sample and question.',
};
export function applyOwnerCorrections(questions){
  const q=questions.find(q=>q.source_question_id===OWNER_CORRECTION.sourceQuestionId);
  const option=q?.options.find(o=>o.id===OWNER_CORRECTION.optionId);
  if(!option||![OWNER_CORRECTION.previousText,OWNER_CORRECTION.text].includes(option.text))throw new Error('Cup correction does not match the approved source');
  option.text=OWNER_CORRECTION.text;
  return questions;
}
