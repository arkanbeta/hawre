export const securityHeaders={
  'Cache-Control':'private, no-store, max-age=0',
  'Vary':'Cookie, oai-authenticated-user-id',
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer',
  'Permissions-Policy':'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com",
};
export class ApiError extends Error {
  constructor(code,status=400){super(code);this.code=code;this.status=status;}
}
export function json(value,status=200,headers={}){
  return new Response(JSON.stringify(value),{status,headers:{...securityHeaders,'Content-Type':'application/json; charset=utf-8',...headers}});
}
export function exact(value,keys){
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==keys.length||keys.some(k=>!Object.hasOwn(value,k)))throw new ApiError('INVALID_REQUEST');
}
export async function readBody(request){
  if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json')throw new ApiError('INVALID_REQUEST',415);
  if(Number(request.headers.get('content-length'))>16384)throw new ApiError('BODY_TOO_LARGE',413);
  const reader=request.body?.getReader();if(!reader)throw new ApiError('INVALID_REQUEST');
  let size=0;const chunks=[];
  while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();throw new ApiError('BODY_TOO_LARGE',413);}chunks.push(value);}
  const joined=new Uint8Array(size);let offset=0;for(const c of chunks){joined.set(c,offset);offset+=c.length;}
  try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(joined));}catch{throw new ApiError('INVALID_REQUEST');}
}
export function checkOrigin(request){
  if(!['POST','DELETE'].includes(request.method))return;
  if(request.headers.get('origin')!==new URL(request.url).origin||request.headers.get('sec-fetch-site')==='cross-site')throw new ApiError('ORIGIN_REJECTED',403);
}
export function randomToken(){
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(24)))).replaceAll('+','-').replaceAll('/','_');
}
export function isToken(value){return typeof value==='string'&&/^[A-Za-z0-9_-]{32}$/.test(value);}
export async function digest(value){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))].map(b=>b.toString(16).padStart(2,'0')).join('');}
export const COOKIE='__Host-hawre_guest';
export function readGuest(request){
  const raw=request.headers.get('cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
  return isToken(raw)?raw:null;
}
export function guestCookie(value){return `${COOKIE}=${value}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`;}
