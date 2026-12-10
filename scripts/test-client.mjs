const identities = new Map();

export async function testFetch(url, options = {}) {
  const path = new URL(url).pathname;
  const headers = new Headers(options.headers);
  const cookie = headers.get("Cookie");
  if (identities.has(cookie) && !headers.has("X-Nala-User")) headers.set("X-Nala-User", identities.get(cookie));
  const response = await fetch(url, { ...options, headers });
  if (response.ok && ["/api/auth/register", "/api/auth/login", "/api/auth/password"].includes(path)) {
    const updated = response.headers.get("set-cookie")?.split(";")[0];
    const owner = path.endsWith("/password") ? identities.get(cookie) : (await response.clone().json()).id;
    if (updated && owner) identities.set(updated, owner);
  }
  return response;
}
