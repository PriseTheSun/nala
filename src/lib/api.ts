export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await response.json().catch(() => {
    throw new Error(
      "A API local não retornou uma resposta válida. Verifique se o servidor está em execução.",
    );
  });
  if (!response.ok)
    throw new Error(data.message || "Não foi possível concluir a solicitação.");
  return data as T;
}
