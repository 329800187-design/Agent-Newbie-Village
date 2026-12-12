export const HASH_EXCLUDED_KEYS = ["runId", "timestamp", "createdAt", "elapsed_seconds", "stage_durations", "artifactHash"] as const;

export function normalizeText(value: string): string {
  return value.replace(/\r\n?/g, "\n");
}

export function canonicalize(value: unknown, excludedKeys: readonly string[] = []): unknown {
  if (Array.isArray(value)) return value.map((item) => canonicalize(item, excludedKeys));
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(object)
        .filter((key) => !excludedKeys.includes(key))
        .sort()
        .map((key) => [key, canonicalize(object[key], excludedKeys)]),
    );
  }
  return value;
}

export function canonicalJson(value: unknown, excludedKeys: readonly string[] = []): string {
  return JSON.stringify(canonicalize(value, excludedKeys));
}

export async function sha256Text(value: string): Promise<string> {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) throw new Error("WEB_CRYPTO_UNAVAILABLE");
  const bytes = new TextEncoder().encode(normalizeText(value));
  const digest = await cryptoApi.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function sha256Json(value: unknown, excludedKeys: readonly string[] = []): Promise<string> {
  return sha256Text(canonicalJson(value, excludedKeys));
}

export async function computeArtifactHashes(
  files: Record<string, string>,
): Promise<{ artifactContentHash: string; bundleHash: string; fileHashes: Record<string, string> }> {
  const fileHashes: Record<string, string> = {};
  for (const path of Object.keys(files).sort()) fileHashes[path] = await sha256Text(files[path]);
  const canonicalFiles = Object.fromEntries(
    Object.keys(files)
      .sort()
      .map((path) => {
        const raw = normalizeText(files[path]);
        if (path.endsWith(".json")) {
          try {
            return [path, canonicalJson(JSON.parse(raw), HASH_EXCLUDED_KEYS)];
          } catch {
            return [path, raw];
          }
        }
        return [path, raw];
      }),
  );
  const artifactContentHash = await sha256Json(canonicalFiles);
  const bundleHash = await sha256Json({
    files: Object.keys(fileHashes).sort().map((path) => ({ path, sha256: fileHashes[path] })),
    manifest: "EXCLUDED_TO_AVOID_SELF_REFERENCE",
  });
  return { artifactContentHash, bundleHash, fileHashes };
}
