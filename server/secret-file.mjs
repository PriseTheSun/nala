import { closeSync, constants, fstatSync, openSync, readSync } from "node:fs";

// A configured but unavailable secret must never fall back to an old env key.
export function readOpenAISecretFile(path) {
  let fd;
  try {
    fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const metadata = fstatSync(fd);
    if (!metadata.isFile() || metadata.nlink !== 1 || metadata.size > 2049 ||
        (metadata.mode & 0o027) !== 0) return "";
    const bytes = Buffer.alloc(2050);
    const length = readSync(fd, bytes, 0, bytes.length, 0);
    const value = bytes.subarray(0, length).toString("utf8").trim();
    bytes.fill(0);
    return /^sk-[A-Za-z0-9_-]{20,2045}$/.test(value) ? value : "";
  } catch {
    return "";
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
}
