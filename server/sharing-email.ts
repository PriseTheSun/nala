import { ServiceUnavailableException } from "@nestjs/common";
import { registrationEmailConfiguration, emailAddress, verificationToken } from "./registration-email";
export async function sendSharingEmail(email: string, token: string, senderName: string, name: string,
  config = registrationEmailConfiguration(), request: typeof fetch = fetch) {
  emailAddress.parse(email); verificationToken.parse(token);
  const link = `${config.origin}/compartilhamento/aceitar#token=${token}`;
  try {
    const response = await request("https://api.resend.com/emails", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: `Nala <${config.from}>`, to: [email], subject: "Nala — convite para movimentações compartilhadas",
        text: `Olá!\n\n${senderName} convidou você para “${name}” na Nala.\n\nAbra o link e entre com este e-mail para revisar e aceitar o convite:\n${link}\n\nO link é pessoal e vale por 72 horas. Nada é compartilhado antes do seu aceite. Vocês poderão incluir receitas e despesas nessa área separada; cada pessoa edita somente seus próprios lançamentos. Qualquer participante pode encerrar o compartilhamento a qualquer momento.\n\nSe não esperava este convite, ignore a mensagem.\n\nNala` }),
    });
    if (!response.ok) { await response.body?.cancel(); throw new Error(); }
    await response.body?.cancel();
  } catch { throw new ServiceUnavailableException("Não foi possível enviar o convite por e-mail. Tente novamente mais tarde."); }
}
