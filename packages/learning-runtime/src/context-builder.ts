import { sha256Json } from "./canonical";

export type ContextPartKind = "system" | "user" | "history" | "retrieval" | "tool" | "memory" | "constraint";

export interface ContextPart {
  kind: ContextPartKind;
  sourceId: string;
  content: string;
  confirmed?: boolean;
  createdAt?: string;
}

export interface BuiltContext {
  text: string;
  parts: ContextPart[];
  characterCount: number;
  tokenEstimate: number;
  contentHash: string;
}

export class ContextBuilder {
  private readonly parts: ContextPart[] = [];

  add(kind: ContextPartKind, sourceId: string, content: string, metadata: Omit<ContextPart, "kind" | "sourceId" | "content"> = {}): this {
    if (!sourceId.trim() || !content.trim()) throw new Error("CONTEXT_PART_EMPTY");
    this.parts.push({ kind, sourceId, content, ...metadata });
    return this;
  }

  remove(sourceId: string): this {
    const index = this.parts.findIndex(part => part.sourceId === sourceId);
    if (index >= 0) this.parts.splice(index, 1);
    return this;
  }

  async build(maxCharacters = 50_000): Promise<BuiltContext> {
    const parts = structuredClone(this.parts);
    const text = parts.map(part => `[${part.kind}:${part.sourceId}]\n${part.content}`).join("\n\n");
    if (text.length > maxCharacters) throw new Error("CONTEXT_TOO_LARGE");
    return {
      text,
      parts,
      characterCount: text.length,
      tokenEstimate: Math.ceil(text.length / 4),
      contentHash: await sha256Json(parts),
    };
  }
}
