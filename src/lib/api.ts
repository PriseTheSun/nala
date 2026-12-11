import { clearLocalAIKey, localAIKeyForRequest } from "./local-ai-key";
let documentUser: string | null = null;
const documentSession = new AbortController();
let expiration: ReturnType<typeof setTimeout> | undefined;

export function bindDocumentUser(id: string) {
  if (documentUser && documentUser !== id) return invalidateDocument();
  documentUser = id;
}

export function invalidateDocument() {
  if (documentSession.signal.aborted) return;
  clearLocalAIKey();
  clearTimeout(expiration);
  documentSession.abort();
  document.documentElement.style.visibility = "hidden";
  location.reload();
}

export class ApiError extends Error {
  constructor(message: string, readonly code?: string) { super(message); }
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (documentUser) headers.set("X-Nala-User", documentUser);
  headers.delete("X-Nala-Local-AI-Key");
  const localKey = localAIKeyForRequest(path, options.method || "GET");
  if (localKey) headers.set("X-Nala-Local-AI-Key", localKey);
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: "same-origin",
    headers,
    signal: options.signal ? AbortSignal.any([options.signal, documentSession.signal]) : documentSession.signal,
  });
  const deadline = Date.parse(response.headers.get("X-Nala-Session-Expires") || "");
  if (Number.isFinite(deadline)) {
    clearTimeout(expiration);
    expiration = setTimeout(invalidateDocument, Math.max(0, deadline - Date.now()));
  }
  const data = await response.json().catch(() => {
    throw new Error(
      "A API local não retornou uma resposta válida. Verifique se o servidor está em execução.",
    );
  });
  if (documentUser && (response.status === 412 || data?.code === "SESSION_EXPIRED")) invalidateDocument();
  documentSession.signal.throwIfAborted();
  if (!response.ok)
    throw new ApiError(data.message || "Não foi possível concluir a solicitação.", data.code);
  if (path === '/auth/password') clearLocalAIKey();
  return data as T;
}
