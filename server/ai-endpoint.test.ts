import { describe, expect, it, vi } from 'vitest';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { lookup } from 'node:dns/promises';
import { normalizeAIBaseUrl } from '../src/lib/ai-providers';
import { publicAIAddress, resolveAIEndpoint, requestCustomAI } from './ai-endpoint';

describe('Destino das credenciais da IA local', () => {
  it.each(['http://example.com/v1', 'https://user:secret@example.com/v1', 'https://example.com/v1?api_key=secret', 'https://example.com/#fragment', 'file:///secret', 'http://localhost:3010/api', 'http://127.0.0.1:5180/api', 'http://localhost:80'])('recusa endpoint inseguro %s', value => {
    expect(() => normalizeAIBaseUrl(value)).toThrow();
  });
  it.each(['127.0.0.1', '10.0.0.1', '172.16.2.1', '192.168.2.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1', '::1', '::ffff:127.0.0.1', 'fc00::1', 'fe80::1', '2002:7f00:1::', '2001:db8::1', '3fff::1'])('não trata %s como endereço público', value => expect(publicAIAddress(value)).toBe(false));
  it('valida todos os endereços e fixa o resultado, sem resolver localhost por DNS', async () => {
    const dns = vi.fn().mockResolvedValue([{ address: '8.8.8.8', family: 4 }]);
    expect(await resolveAIEndpoint('https://provider.example/v1', dns as unknown as typeof lookup)).toMatchObject({ address: '8.8.8.8', family: 4 });
    expect(publicAIAddress('2001:4860:4860::8888')).toBe(true);
    dns.mockResolvedValue([{ address: '8.8.8.8', family: 4 }, { address: '127.0.0.1', family: 4 }]);
    await expect(resolveAIEndpoint('https://provider.example/v1', dns as unknown as typeof lookup)).rejects.toThrow();
    dns.mockClear();
    expect(await resolveAIEndpoint('http://localhost:11434/v1', dns as unknown as typeof lookup)).toMatchObject({ address: '127.0.0.1', family: 4 });
    expect(dns).not.toHaveBeenCalled();
  });
  it('envia somente os cabeçalhos explícitos à IA local e não segue redirecionamentos', async () => {
    const calls: string[] = [];
    const server = createServer((req, res) => {
      calls.push(req.url || '');
      expect(req.headers.authorization).toBe('Bearer fixture-provider-key');
      expect(req.headers.cookie).toBeUndefined();
      res.writeHead(302, { Location: 'http://127.0.0.1:3010/api/state' }); res.end();
    });
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    try {
      const response = await requestCustomAI(`http://127.0.0.1:${(server.address() as AddressInfo).port}/v1/chat/completions`, { headers: { Authorization: 'Bearer fixture-provider-key' }, body: '{}', signal: AbortSignal.timeout(2000) });
      expect(response.status).toBe(302); expect(calls).toEqual(['/v1/chat/completions']);
    } finally { await new Promise<void>(resolve => server.close(() => resolve())); }
  });
});
