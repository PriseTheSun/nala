import { ServiceUnavailableException } from "@nestjs/common";
import { registrationEmailConfiguration, emailAddress, verificationToken } from "./registration-email";
import { sharingModuleLabels } from "../src/lib/sharing";
export async function sendSharingEmail(email: string, token: string, senderName: string, name: string,
  config = registrationEmailConfiguration(), request: typeof fetch = fetch, modules: readonly string[] = []) {
  emailAddress.parse(email); verificationToken.parse(token);
  const link = `${config.origin}/compartilhamento/aceitar#token=${token}`;
  const terms = modules.length
    ? `Módulos escolhidos: ${sharingModuleLabels(modules)}. Os dados existentes e futuros desses módulos ficarão visíveis para ambos nas telas habituais da Nala.${modules.includes('transactions') ? ' Em Movimentações, as receitas e despesas aparecem juntas em Lançamentos do mês.' : ''}${modules.includes('reports') ? ' Relatórios compartilha somente totais, gráficos e categorias, sem liberar os lançamentos individuais por esse módulo.' : ''} Cada pessoa altera somente os próprios registros. Credenciais, configurações e conversas de IA permanecem privadas.`
    : 'Vocês poderão incluir receitas e despesas selecionadas; cada pessoa edita somente seus próprios lançamentos.';
  try {
    const response = await request("https://api.resend.com/emails", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: `Nala <${config.from}>`, to: [email], subject: "Nala — convite de compartilhamento",
        text: `Olá!\n\n${senderName} convidou você para compartilhar ${name} na Nala.\n\n${terms}\n\nAbra o link e entre com este e-mail para revisar e aceitar o convite:\n${link}\n\nO link é pessoal e vale por 72 horas. Nada é compartilhado antes do seu aceite. Qualquer participante pode encerrar o compartilhamento a qualquer momento.\n\nSe não esperava este convite, ignore a mensagem.\n\nNala` }),
    });
    if (!response.ok) { await response.body?.cancel(); throw new Error(); }
    await response.body?.cancel();
  } catch { throw new ServiceUnavailableException("Não foi possível enviar o convite por e-mail. Tente novamente mais tarde."); }
}
