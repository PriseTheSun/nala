import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { localEndpoint, normalizeAIBaseUrl } from '../src/lib/ai-providers';

export function publicAIAddress(address: string) {
  if (isIP(address) === 4) {
    const [a, b, c] = address.split('.').map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
      (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) || (a === 203 && b === 0 && c === 113));
  }
  // Only globally routed IPv6; exclude transition and documentation ranges.
  const lower = address.toLowerCase();
  const [first, second] = lower.split(':').map(value => parseInt(value || '0', 16));
  return isIP(address) === 6 && /^[23][0-9a-f]{3}:/.test(lower) && first !== 0x2002 && first !== 0x3fff &&
    !(first === 0x2001 && (second < 0x200 || second === 0xdb8));
}
export async function resolveAIEndpoint(raw: string, resolve = lookup) {
  const url = new URL(normalizeAIBaseUrl(raw));
  if (localEndpoint(url)) return { url, address: url.hostname === '[::1]' ? '::1' : '127.0.0.1', family: url.hostname === '[::1]' ? 6 : 4 };
  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  const addresses = isIP(hostname) ? [{ address: hostname, family: isIP(hostname) }] : await resolve(hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(item => !publicAIAddress(item.address))) throw new Error('Endpoint indisponível.');
  return { url, ...addresses[0] };
}
// Pin the validated address for the connection; never re-resolve or follow redirects.
// Only the explicit development credential is forwarded, never a server credential/cookie.
export async function requestCustomAI(url: string, options: RequestInit) {
  options.signal?.throwIfAborted();
  let aborted: (() => void) | undefined;
  const endpoint = await Promise.race([resolveAIEndpoint(url), new Promise<never>((_resolve, reject) => {
    aborted = () => reject(new Error('Consulta cancelada.'));
    options.signal?.addEventListener('abort', aborted, { once: true });
  })]).finally(() => { if (aborted) options.signal?.removeEventListener('abort', aborted); });
  return new Promise<Response>((resolve, reject) => {
    const transport = endpoint.url.protocol === 'https:' ? httpsRequest : httpRequest;
    const req = transport(endpoint.url, {
      method: options.method === 'GET' ? 'GET' : 'POST', headers: Object.fromEntries(new Headers(options.headers)), agent: false,
      signal: options.signal || undefined,
      lookup: (_hostname, lookupOptions, callback) => {
        if (lookupOptions.all) callback(null, [{ address: endpoint.address, family: endpoint.family }]);
        else callback(null, endpoint.address, endpoint.family);
      },
    }, response => {
      const chunks: Buffer[] = []; let bytes = 0;
      response.on('data', (chunk: Buffer) => {
        bytes += chunk.length;
        if (bytes > 2 * 1024 * 1024) { response.destroy(); req.destroy(new Error('Resposta excedeu o limite.')); }
        else chunks.push(chunk);
      });
      response.on('error', reject);
      response.on('end', () => {
        const status = response.statusCode || 502;
        resolve(new Response([204, 205, 304].includes(status) ? null : Buffer.concat(chunks), { status }));
      });
    });
    req.on('error', reject);
    req.setTimeout(45000, () => req.destroy(new Error('Tempo de resposta excedido.')));
    req.end(typeof options.body === 'string' ? options.body : undefined);
  });
}
