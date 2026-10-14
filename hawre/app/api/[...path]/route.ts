import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../chatgpt-auth';
import { handleApi } from '../../../server/api.mjs';
export const dynamic = 'force-dynamic';
async function route(request: Request) {
  const user=await getChatGPTUser();
  // Existing signed-in games remain accessible, but creating/playing/managing
  // new games uses a browser cookie and never requires platform sign-in.
  return handleApi(request, {db:env.DB,userId:user?.userId??null,network:request.headers.get('cf-connecting-ip')??null});
}
export { route as GET, route as POST, route as DELETE };
