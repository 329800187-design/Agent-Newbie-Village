import type { LabArtifact, LabValue } from "./agent-types";
import { canonicalJson, computeArtifactHashes } from "./canonical";
import type { PrototypeRepository } from "./indexeddb-storage";

export interface StoredArtifactFile {
  runId: string;
  path: string;
  content: string;
  sha256: string;
}

export interface ArtifactFileManifest {
  runId: string;
  artifactContentHash: string;
  bundleHash: string;
  fileHashes: Record<string, string>;
}

export class ArtifactStore {
  constructor(private readonly repository: PrototypeRepository) {}
  collect(runId: string, artifact: LabArtifact) {
    // Runtime results may contain optional diagnostic properties whose value
    // is `undefined`. The repository is intentionally JSON-only, so normalize
    // at this single persistence boundary instead of making every runtime
    // caller hand-strip diagnostics.
    const safeArtifact = JSON.parse(JSON.stringify(artifact)) as LabArtifact;
    return this.repository.transaction(tx => {
      const key = "artifact/" + JSON.stringify([runId, safeArtifact.name]);
      const record = { ...safeArtifact, runId };
      const existing = tx.get(key);
      if (existing === undefined) tx.put(key, record);
      else if (canonicalJson(existing) !== canonicalJson(record)) throw Error("ARTIFACT_CONFLICT");
    });
  }
  list() {
    return this.repository.transaction(tx => tx.entries("artifact/").map(([, value]) => value as unknown as LabArtifact & { runId: string }));
  }

  async collectFiles(runId: string, files: Record<string, string>): Promise<ArtifactFileManifest> {
    const hashes = await computeArtifactHashes(files);
    await this.repository.transaction(tx => {
      for (const path of Object.keys(files).sort()) {
        const record: StoredArtifactFile = { runId, path, content: files[path], sha256: hashes.fileHashes[path] };
        const key = `artifact-file/${JSON.stringify([runId, path])}`;
        const existing = tx.get(key);
        if (existing === undefined) tx.put(key, record as unknown as LabValue);
        else if (canonicalJson(existing) !== canonicalJson(record)) throw Error("ARTIFACT_FILE_CONFLICT");
      }
      tx.put(`artifact-manifest/${runId}`, {
        runId,
        artifactContentHash: hashes.artifactContentHash,
        bundleHash: hashes.bundleHash,
        fileHashes: hashes.fileHashes,
      });
    });
    return { runId, artifactContentHash: hashes.artifactContentHash, bundleHash: hashes.bundleHash, fileHashes: hashes.fileHashes };
  }

  listFiles(runId?: string): Promise<StoredArtifactFile[]> {
    return this.repository.transaction(tx => tx.entries("artifact-file/")
      .map(([, value]) => value as unknown as StoredArtifactFile)
      .filter(file => runId === undefined || file.runId === runId));
  }

  getManifest(runId: string): Promise<ArtifactFileManifest | undefined> {
    return this.repository.get(`artifact-manifest/${runId}`) as Promise<ArtifactFileManifest | undefined>;
  }

  async verifyFiles(runId: string): Promise<{ valid: boolean; reason?: string; manifest?: ArtifactFileManifest }> {
    const [files, manifest] = await Promise.all([this.listFiles(runId), this.getManifest(runId)]);
    if (!manifest) return { valid: false, reason: "ARTIFACT_MANIFEST_MISSING" };
    const contents = Object.fromEntries(files.map(file => [file.path, file.content]));
    const hashes = await computeArtifactHashes(contents);
    if (canonicalJson(hashes.fileHashes) !== canonicalJson(manifest.fileHashes)) return { valid: false, reason: "ARTIFACT_FILE_HASH_MISMATCH", manifest };
    if (hashes.artifactContentHash !== manifest.artifactContentHash) return { valid: false, reason: "ARTIFACT_CONTENT_HASH_MISMATCH", manifest };
    if (hashes.bundleHash !== manifest.bundleHash) return { valid: false, reason: "ARTIFACT_BUNDLE_HASH_MISMATCH", manifest };
    return { valid: true, manifest };
  }
}
