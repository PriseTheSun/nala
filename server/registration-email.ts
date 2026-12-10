import { ServiceUnavailableException } from "@nestjs/common";
import { z } from "zod";

export const emailAddress = z.string().trim().email().max(254).transform(value => value.toLowerCase());
export const verificationToken = z.string().regex(/^[0-9a-f]{64}$/);
const unavailable = () => new ServiceUnavailableException("Não foi possível enviar o e-mail agora. Tente novamente mais tarde.");

export function registrationEmailConfiguration(env: NodeJS.ProcessEnv = process.env) {
  const apiKey = env.RESEND_API_KEY?.trim();
  const from = emailAddress.safeParse(env.REGISTRATION_EMAIL_FROM);
  let origin: URL;
  try { origin = new URL(env.APP_ORIGIN || ""); } catch { throw unavailable(); }
  // Never derive verification links from Host, Origin or a client-supplied redirect.
  if (!apiKey || !from.success || origin.origin !== env.APP_ORIGIN ||
      (origin.protocol !== "https:" && !(env.NODE_ENV !== "production" &&
        origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname)))) throw unavailable();
  return { apiKey, from: from.data, origin: origin.origin };
}

export async function sendRegistrationEmail(
  email: string,
  token: string,
  config = registrationEmailConfiguration(),
  request: typeof fetch = fetch,
) {
  email = emailAddress.parse(email);
  verificationToken.parse(token);
  // The fragment is never sent in HTTP requests, access logs or Referer headers.
  const link = `${config.origin}/cadastro/verificar#token=${token}`;
  const escape = (value: string) => value.replace(/[&<>"']/g, character =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
  try {
    const response = await request("https://api.resend.com/emails", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: `Nala <${config.from}>`, to: [email],
        subject: "Nala — confirme seu e-mail para criar sua conta",
        text: `Olá!\n\nRecebemos uma solicitação de cadastro na Nala com este e-mail. Confirme seu endereço para continuar:\n\n${link}\n\nDepois da confirmação, você poderá informar seu nome e criar sua senha.\n\nO link é pessoal, vale por 15 minutos e só pode ser utilizado uma vez. Não o compartilhe.\n\nSe você não solicitou o cadastro, ignore esta mensagem.\n\nNala · Inteligência em controle financeiro`,
        html: `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Confirme seu e-mail — Nala</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f7f3;color:#202c26;font-family:Arial,Helvetica,sans-serif;">
    <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">Confirme seu endereço para continuar o cadastro. O link vale por 15 minutos.</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f7f3;">
      <tr><td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e0e8df;border-radius:16px;">
          <tr><td style="padding:32px 28px 24px;border-bottom:1px solid #e0e8df;">
            <p style="margin:0;color:#245842;font-size:30px;font-weight:700;letter-spacing:-1px;">Nala</p>
            <p style="margin:8px 0 0;color:#626b65;font-size:12px;line-height:18px;">Inteligência em controle financeiro</p>
          </td></tr>
          <tr><td style="padding:28px;">
            <h1 style="margin:0 0 20px;font-size:26px;line-height:34px;letter-spacing:-0.5px;">Confirme seu e-mail</h1>
            <p style="margin:0 0 16px;font-size:16px;line-height:26px;">Olá!</p>
            <p style="margin:0 0 24px;font-size:16px;line-height:26px;">Recebemos uma solicitação de cadastro na Nala com este e-mail. Confirme seu endereço para continuar.</p>
            <table role="presentation" cellspacing="0" cellpadding="0" border="0">
              <tr><td bgcolor="#245842" style="border-radius:8px;text-align:center;">
                <a href="${escape(link)}" style="display:inline-block;padding:16px 24px;border:1px solid #245842;border-radius:8px;color:#ffffff;font-size:16px;font-weight:700;line-height:22px;text-decoration:none;">Confirmar meu e-mail</a>
              </td></tr>
            </table>
            <p style="margin:24px 0 16px;font-size:14px;line-height:23px;color:#626b65;">Depois da confirmação, você poderá informar seu nome e criar sua senha.</p>
            <p style="margin:0 0 24px;font-size:14px;line-height:23px;"><strong>Este link vale por 15 minutos</strong> e só pode ser utilizado uma vez. Ele é pessoal: não o compartilhe.</p>
            <p style="margin:0 0 8px;font-size:12px;line-height:20px;color:#626b65;">Se o botão não funcionar, copie e cole este endereço no navegador:</p>
            <p style="margin:0;font-size:12px;line-height:20px;word-break:break-all;overflow-wrap:anywhere;"><a href="${escape(link)}" style="color:#245842;text-decoration:underline;">${escape(link)}</a></p>
          </td></tr>
          <tr><td style="padding:20px 28px;border-top:1px solid #e0e8df;">
            <p style="margin:0;font-size:12px;line-height:20px;color:#626b65;">Se você não solicitou o cadastro, ignore esta mensagem.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`,
      }),
    });
    // Provider errors can contain recipients, tokens or credentials: never log/forward them.
    if (!response.ok) { await response.body?.cancel(); throw unavailable(); }
    await response.body?.cancel();
  } catch { throw unavailable(); }
}
