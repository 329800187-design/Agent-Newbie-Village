import { canonicalJson } from "./canonical";
import { isRecord, type LabArgs, type LabValue, type ToolAccess, type ToolDefinition, type ToolMetadata, type ValueKind } from "./agent-types";

function matches(value: unknown, kind: ValueKind): boolean {
  switch (kind) {
    case "json":
      if (value === null || typeof value === "string" || typeof value === "boolean") return true;
      if (Array.isArray(value)) return value.every(item => matches(item, "json"));
      if (isRecord(value)) return Object.values(value).every(item => matches(item, "json"));
      return Number.isFinite(value);
    case "object": return isRecord(value);
    case "strings": return Array.isArray(value) && value.every(item => typeof item === "string");
    case "numbers": return Array.isArray(value) && value.every(Number.isFinite);
    case "number": return Number.isFinite(value);
    default: return typeof value === kind;
  }
}

// Policy errors are terminal. Retrying them cannot grant access or repair a schema.
export class ToolContractError extends Error {}

export function toolErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return typeof err === "string" ? err : "tool_error";
}

export class ToolRegistry {
  readonly #entries = new Map<string, { metadata: ToolMetadata; definition: ToolDefinition }>();

  constructor(fixtures: LabArgs = { lantern: { owner: "Moon Sprite", count: 4 } }, builtins = true) {
    if (!builtins) return;
    const data = structuredClone(fixtures);
    const add = (toolId: string, description: string, inputSchema: ToolDefinition["inputSchema"],
      type: ValueKind, executionHandler: ToolDefinition["executionHandler"]) => this.register({
      toolId, name: toolId.replaceAll("_", " "), description, inputSchema, outputSchema: { type },
      permissionLevel: toolId === "write_artifact" ? "write" : "read", timeoutMs: 1000,
      retryPolicy: { maxRetries: 0 }, executionHandler,
    });

    add("read_fixture", "Read one named local fixture.", { fixture: "string" }, "json", ({ fixture }) => {
      const id = String(fixture);
      if (!Object.hasOwn(data, id)) throw new ToolContractError("fixture_missing");
      return data[id];
    });
    add("search_fixture", "Find fixture names by case-insensitive substring.", { query: "string" }, "strings", ({ query }) =>
      Object.keys(data).filter(id => (id + " " + canonicalJson(data[id])).toLowerCase().includes(String(query).toLowerCase())).sort());
    add("extract_fields", "Project the requested fields from a record.", { value: "object", fields: "strings" }, "object",
      ({ value, fields }) => Object.fromEntries((fields as string[]).map(key => {
        if (!Object.hasOwn(value as LabArgs, key)) throw new ToolContractError("field_missing");
        return [key, (value as LabArgs)[key]];
      })));
    add("calculate", "Sum finite numeric inputs.", { values: "numbers" }, "number",
      ({ values }) => (values as number[]).reduce((total, n) => total + n, 0));
    add("validate_json", "Check a JSON object for required own properties.", { value: "json", required: "strings" },
      "boolean", ({ value, required }) => isRecord(value) && (required as string[]).every(key => Object.hasOwn(value, key)));
    add("write_artifact", "Create a named in-memory artifact.", { name: "string", value: "json" }, "object",
      ({ name, value }) => ({ name, value }));
  }

  register(def: ToolDefinition): void {
    if (this.#entries.has(def.toolId)) throw new Error("duplicate_tool");
    if (!Number.isSafeInteger(def.retryPolicy.maxRetries) || def.retryPolicy.maxRetries < 0 ||
      !Number.isSafeInteger(def.timeoutMs) || def.timeoutMs < 1 || def.timeoutMs > 2147483647 ||
      (def.toolId === "write_artifact" && def.permissionLevel !== "write")) throw new Error("invalid_tool_policy");
    const metadata: ToolMetadata = Object.freeze({
      toolId: def.toolId, name: def.name, description: def.description,
      permissionLevel: def.permissionLevel, timeoutMs: def.timeoutMs,
      inputSchema: Object.freeze({ ...def.inputSchema }),
      outputSchema: Object.freeze({ ...def.outputSchema }),
      retryPolicy: Object.freeze({ ...def.retryPolicy }),
    });
    const definition = Object.freeze({ ...def, ...metadata, executionHandler: def.executionHandler });
    this.#entries.set(def.toolId, { metadata, definition });
  }
  get(id: string) { return this.#entries.get(id)?.metadata; }
  list() { return Array.from(this.#entries.values(), entry => entry.metadata); }

  authorize(id: string, access: ToolAccess): ToolMetadata {
    return this.#authorizedEntry(id, access).metadata;
  }

  #authorizedEntry(id: string, access: ToolAccess) {
    const entry = this.#entries.get(id);
    if (!entry) throw new ToolContractError("unknown_tool");
    if (access.allowedTools && !access.allowedTools.includes(id)) throw new ToolContractError("permission_denied");
    if (entry.metadata.permissionLevel === "write" && !(access.approval?.type === "approved" && access.approval.toolId === id))
      throw new ToolContractError("approval_required");
    return entry;
  }

  async execute(id: string, args: LabArgs, access: ToolAccess = {}): Promise<LabValue> {
    const { definition: def } = this.#authorizedEntry(id, access);
    for (const [key, kind] of Object.entries(def.inputSchema)) {
      if (!Object.hasOwn(args, key) || !matches(args[key], kind)) throw new ToolContractError("invalid_input");
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("tool_timeout")), def.timeoutMs);
      });
      const value = await Promise.race([def.executionHandler(structuredClone(args)), timeout]);
      if (!matches(value, def.outputSchema.type)) throw new ToolContractError("invalid_output");
      return structuredClone(value);
    } finally {
      clearTimeout(timer);
    }
  }
}
