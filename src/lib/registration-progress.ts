export type RegistrationProgress = { status: "none" } | {
  status: "pending" | "verified" | "complete" | "expired";
  email: string;
  expiresAt: string;
  watchExpiresAt: string;
  retryAt: string;
};

// Cookies carry the observation capability; no token reaches browser storage.
export function followRegistrationProgress(
  read: (signal: AbortSignal) => Promise<RegistrationProgress>,
  onProgress: (result: RegistrationProgress) => void,
  onUnavailable: (unavailable: boolean) => void,
  visibility: Pick<Document, "hidden" | "addEventListener" | "removeEventListener"> = document,
) {
  let stopped = false, running = false, failures = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  function stop() {
    stopped = true;
    clearTimeout(timer);
    controller?.abort();
    visibility.removeEventListener("visibilitychange", changed);
  }
  async function poll() {
    if (stopped || running || visibility.hidden) return;
    running = true;
    controller = new AbortController();
    try {
      const result = await read(AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]));
      if (stopped || controller.signal.aborted) return;
      failures = 0;
      onUnavailable(false);
      onProgress(result);
      if (result.status === "complete" || result.status === "expired") stop();
    } catch {
      if (!stopped && !controller.signal.aborted) {
        failures++;
        onUnavailable(true);
      }
    } finally {
      running = false;
      controller = undefined;
      if (!stopped && !visibility.hidden) timer = setTimeout(poll, Math.min(30000, 5000 * 2 ** Math.min(failures, 3)));
    }
  }
  function changed() {
    clearTimeout(timer);
    if (visibility.hidden) controller?.abort();
    else void poll();
  }
  visibility.addEventListener("visibilitychange", changed);
  void poll();
  return stop;
}
