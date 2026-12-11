import { describe, expect, it, vi } from 'vitest';
import { sendSharingEmail } from './sharing-email';
const config = { apiKey: 'fixture-email-key', from: 'noreply@nala.invalid', origin: 'https://nala.invalid' };
describe('E-mail de compartilhamento', () => {
  it('usa destino fixo, token no fragmento e explica o consentimento', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ id: 'fixture' }));
    await sendSharingEmail('recipient@nala.invalid', 'a'.repeat(64), 'Pessoa A', 'Casa', config, request);
    const [url, options] = request.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails'); expect(options?.redirect).toBe('error');
    const body = JSON.parse(options?.body as string);
    expect(body.to).toEqual(['recipient@nala.invalid']);
    expect(body.text).toContain('https://nala.invalid/compartilhamento/aceitar#token=');
    expect(body.text).toContain('72 horas'); expect(body.text).toContain('Nada é compartilhado antes');
    expect(body.text).not.toContain(config.apiKey);
  });
  it('suprime erros e dados privados do provedor', async () => {
    const request = vi.fn<typeof fetch>().mockRejectedValue(new Error('private-provider-content'));
    await expect(sendSharingEmail('recipient@nala.invalid','a'.repeat(64),'Pessoa A','Casa',config,request)).rejects.toThrow('Não foi possível enviar o convite');
  });
  it('informa os módulos e o alcance antes do aceite', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ id: 'fixture' }));
    await sendSharingEmail('recipient@nala.invalid', 'a'.repeat(64), 'Pessoa A', 'Metas, Relatórios', config, request, ['goals','reports']);
    const body = JSON.parse(request.mock.calls[0][1]?.body as string);
    expect(body.text).toContain('Módulos escolhidos: Metas, Relatórios');
    expect(body.text).toContain('dados existentes e futuros');
    expect(body.text).toContain('Credenciais, configurações e conversas de IA permanecem privadas');
    expect(body.text).not.toContain('área separada');
    expect(body.text).not.toContain('Em Movimentações');
  });
});
