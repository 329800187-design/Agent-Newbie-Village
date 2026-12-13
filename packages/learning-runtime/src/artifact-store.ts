import type { LabArtifact } from "./agent-types";
import { canonicalJson } from "./canonical";
import type { PrototypeRepository } from "./indexeddb-storage";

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
}
