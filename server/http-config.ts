export function httpConfiguration(env: NodeJS.ProcessEnv = process.env) {
  const production = env.NODE_ENV === "production";
  const origin = env.APP_ORIGIN || (production ? "" : "http://localhost:5180");
  let url: URL;
  try { url = new URL(origin); } catch { throw new Error("APP_ORIGIN precisa conter a origem pública da aplicação."); }
  if (url.origin !== origin || (production && url.protocol !== "https:") ||
      !["http:", "https:"].includes(url.protocol))
    throw new Error("APP_ORIGIN deve ser uma origem sem caminho; produção exige HTTPS.");
  const proxyHops = env.TRUST_PROXY_HOPS || "0";
  if (!/^[0-9]$/.test(proxyHops)) throw new Error("TRUST_PROXY_HOPS deve ser um inteiro de 0 a 9.");
  const port = Number(env.PORT || 3010);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT inválida.");
  return {
    host: env.HOST || "127.0.0.1",
    port,
    proxyHops: Number(proxyHops),
    allowedOrigins: new Set(production ? [origin] : [origin, "http://127.0.0.1:5180"]),
  };
}
