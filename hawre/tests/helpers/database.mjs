import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { handleApi } from '../../server/api.mjs';

// Executes production SQL against an actual SQLite database, with D1-shaped
// statements and transactional batches. This is not a deployed D1 emulator.
export function database(){
  const sqlite=new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys=ON');
  const directory=new URL('../../drizzle/',import.meta.url);
  for(const file of readdirSync(directory).filter(f=>f.endsWith('.sql')).sort())sqlite.exec(readFileSync(new URL(file,directory),'utf8'));
  const db={sqlite,prepare(sql){
    let args=[];
    const statement={bind(...values){args=values;return statement;},
      async first(){return sqlite.prepare(sql).get(...args)??null;},
      async all(){return {results:sqlite.prepare(sql).all(...args)};},
      async run(){return statement.execute();},
      execute(){return {results:sqlite.prepare(sql).all(...args)};}};
    return statement;
  },async batch(statements){
    sqlite.exec('BEGIN IMMEDIATE');
    try{const result=statements.map(s=>s.execute());sqlite.exec('COMMIT');return result;}
    catch(error){sqlite.exec('ROLLBACK');throw error;}
  }};
  return db;
}
export function client(db,userId=null){
  let cookie='',now=Date.now();
  const invoke=async(path,method='GET',body,headers={})=>{
    const response=await handleApi(new Request(`https://hawre.test/api/${path}`,{method,headers:{Origin:'https://hawre.test',Cookie:cookie,...(body===undefined?{}:{'Content-Type':'application/json'}),...headers},body:body===undefined?undefined:JSON.stringify(body)}),{db,userId,now});
    if(response.headers.has('Set-Cookie'))cookie=response.headers.get('Set-Cookie').split(';')[0];
    return {status:response.status,headers:response.headers,data:await response.json()};
  };
  return {invoke,get cookie(){return cookie;},set cookie(value){cookie=value;},set now(value){now=value;},get now(){return now;},async api(...args){const {status,data}=await invoke(...args);if(status>=400)throw new Error(data.error);return data;}};
}
