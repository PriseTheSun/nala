import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { followRegistrationProgress, type RegistrationProgress } from "./registration-progress";

class Visibility extends EventTarget {
  hidden = false;
  change(hidden: boolean) { this.hidden = hidden; this.dispatchEvent(new Event("visibilitychange")); }
}
const progress = (status: "pending" | "verified" | "complete"): RegistrationProgress => ({
  status, email: "fixture@nala.invalid", expiresAt: "2099-01-01T00:00:00.000Z", watchExpiresAt: "2099-01-01T00:00:00.000Z", retryAt: "2099-01-01T00:00:00.000Z",
});
let stop: (() => void) | undefined;
beforeEach(() => vi.useFakeTimers());
afterEach(() => { stop?.(); stop = undefined; vi.useRealTimers(); });

describe("Acompanhamento do cadastro", () => {
  it("acompanha confirmação e conclusão, encerrando as consultas ao terminar", async () => {
    const read = vi.fn().mockResolvedValueOnce(progress("pending")).mockResolvedValueOnce(progress("verified")).mockResolvedValue(progress("complete"));
    const changed = vi.fn();
    stop = followRegistrationProgress(read, changed, vi.fn(), new Visibility());
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(5000);
    await vi.advanceTimersByTimeAsync(5000);
    expect(changed.mock.calls.map(([value]) => value.status)).toEqual(["pending", "verified", "complete"]);
    await vi.advanceTimersByTimeAsync(60000);
    expect(read).toHaveBeenCalledTimes(3);
  });
  it("pausa a aba oculta e confere novamente quando ela fica visível", async () => {
    const visibility = new Visibility();
    visibility.hidden = true;
    const read = vi.fn().mockResolvedValue(progress("pending"));
    stop = followRegistrationProgress(read, vi.fn(), vi.fn(), visibility);
    await vi.advanceTimersByTimeAsync(20000);
    expect(read).not.toHaveBeenCalled();
    visibility.change(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(read).toHaveBeenCalledTimes(1);
    visibility.change(true);
    await vi.advanceTimersByTimeAsync(20000);
    expect(read).toHaveBeenCalledTimes(1);
    visibility.change(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(read).toHaveBeenCalledTimes(2);
  });
  it("não sobrepõe consultas e ignora respostas que chegam depois do cancelamento", async () => {
    let finish!: (value: RegistrationProgress) => void;
    const read = vi.fn<(signal: AbortSignal) => Promise<RegistrationProgress>>(() => new Promise(resolve => { finish = resolve; }));
    const changed = vi.fn();
    stop = followRegistrationProgress(read, changed, vi.fn(), new Visibility());
    await vi.advanceTimersByTimeAsync(5000);
    expect(read).toHaveBeenCalledTimes(1);
    stop();
    expect(read.mock.calls[0][0].aborted).toBe(true);
    finish(progress("complete"));
    await vi.advanceTimersByTimeAsync(60000);
    expect(changed).not.toHaveBeenCalled();
    expect(read).toHaveBeenCalledTimes(1);
  });
  it("recupera falhas com espera crescente sem informar conclusão falsa", async () => {
    const read = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(progress("pending"));
    const changed = vi.fn(), unavailable = vi.fn();
    stop = followRegistrationProgress(read, changed, unavailable, new Visibility());
    await vi.advanceTimersByTimeAsync(0);
    expect(changed).not.toHaveBeenCalled();
    expect(unavailable).toHaveBeenLastCalledWith(true);
    await vi.advanceTimersByTimeAsync(9999);
    expect(read).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(changed).toHaveBeenLastCalledWith(progress("pending"));
    expect(unavailable).toHaveBeenLastCalledWith(false);
  });
});
