import { securityHeaders } from '../server/http.mjs';

// The independent host has no trusted ChatGPT authentication gateway.
export const independentHeaders = {
  ...securityHeaders,
  Vary: 'Cookie',
  'Content-Security-Policy': securityHeaders['Content-Security-Policy']
    .replace("frame-ancestors 'self' https://chatgpt.com https://*.chatgpt.com", "frame-ancestors 'self'"),
};

export function staticHeaders() {
  const headers = { ...independentHeaders };
  delete headers.Vary;
  headers['Cache-Control'] = 'public, max-age=0, must-revalidate';
  return '/*\n' + Object.entries(headers).map(([key, value]) => `  ${key}: ${value}`).join('\n') + '\n';
}
