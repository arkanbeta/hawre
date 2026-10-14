import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const bank=JSON.parse(readFileSync(new URL('content/questions.ckb.json',root),'utf8'));
if(bank.questions.some(q=>q.type!=='preference'))throw new Error('Only preference questions may enter this prototype.');
const questions=bank.questions.map(q=>({id:q.id,category:q.category,prompt:q.prompt,friend_prompt:q.friend_prompt,options:q.options.map(o=>({id:o.id,text:o.text}))}));
writeFileSync(new URL('public/questions.mjs',root),'export const CONTENT_VERSION = '+JSON.stringify(bank.content_version)+';\nexport const QUESTIONS = '+JSON.stringify(questions,null,2)+';\n');
console.log(`Exported ${questions.length} questions without editorial/private metadata.`);
