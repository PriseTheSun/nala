// Remove the bearer token before any API calls or UI navigation. It is kept only
// in memory, never in localStorage/sessionStorage or a query string.
export function captureRegistrationLink(
  location: Pick<Location, "pathname" | "hash">,
  history: Pick<History, "replaceState" | "state">,
) {
  if (location.pathname !== "/cadastro/verificar") return null;
  const parameters = new URLSearchParams(location.hash.slice(1));
  const token = parameters.get("token");
  history.replaceState(history.state, "", "/cadastro/verificar");
  return token && /^[0-9a-f]{64}$/.test(token) ? token : null;
}
