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
    return this.repository.transaction(tx => {
      const key = "artifact/" + JSON.stringify([runId, artifact.name]);
      const record = { ...artifact, runId };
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
}
