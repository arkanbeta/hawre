import { handleApi } from '../server/api.mjs';
import { independentHeaders } from './headers.mjs';

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === '/api' || path.startsWith('/api/')) {
      const response = await handleApi(request, {
        db: env.DB,
        // Never trust client-supplied oai-authenticated-* headers outside Sites.
        // Browser sessions and private management links retain ownership.
        userId: null,
        network: request.headers.get('cf-connecting-ip') || null,
      });
      const result = new Response(response.body, response);
      for (const [key, value] of Object.entries(independentHeaders)) result.headers.set(key, value);
      return result;
    }
    return env.ASSETS.fetch(request);
  },
};
