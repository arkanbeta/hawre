import shell from '../web/index.html?raw';
import { securityHeaders } from '../server/http.mjs';
export const dynamic = 'force-dynamic';
export function GET() {
  return new Response(shell, {headers:{...securityHeaders,'Content-Type':'text/html; charset=utf-8'}});
}
