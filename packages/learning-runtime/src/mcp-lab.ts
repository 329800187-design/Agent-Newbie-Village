import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";
import type { JsonSchemaType, jsonSchemaValidator } from "@modelcontextprotocol/sdk/validation/types.js";

// The learner page runs under a strict CSP without unsafe-eval. Zod's runtime
// parser is sufficient for this offline teaching lab; disable its optional JIT
// compiler so the official MCP SDK remains usable in that browser boundary.
z.config({ jitless: true });

// The SDK's default AJV provider generates validators with Function(). The
// learner browser deliberately disallows unsafe-eval, so this lab supplies a
// small runtime validator for the schemas it emits. It is not a general JSON
// Schema implementation and is scoped to the offline teaching protocol.
const browserJsonSchemaValidator: jsonSchemaValidator = {
  getValidator<T>(schema: JsonSchemaType) {
    return (input: unknown) => {
      const errorMessage = validateBrowserSchema(input, schema as unknown as Record<string, unknown>, "$" );
      return errorMessage
        ? { valid: false, data: undefined, errorMessage }
        : { valid: true, data: input as T, errorMessage: undefined };
    };
  },
};

function validateBrowserSchema(value: unknown, schema: Record<string, unknown>, path: string): string | undefined {
  if (Array.isArray(schema.enum) && !schema.enum.some(candidate => JSON.stringify(candidate) === JSON.stringify(value))) return `${path}: enum`;
  if (Object.hasOwn(schema, "const") && JSON.stringify(schema.const) !== JSON.stringify(value)) return `${path}: const`;
  if (Array.isArray(schema.anyOf) && !schema.anyOf.some(candidate => !validateBrowserSchema(value, candidate as Record<string, unknown>, path))) return `${path}: anyOf`;
  if (Array.isArray(schema.oneOf) && schema.oneOf.filter(candidate => !validateBrowserSchema(value, candidate as Record<string, unknown>, path)).length !== 1) return `${path}: oneOf`;
  const type = schema.type;
  const validType = (candidate: unknown): boolean => {
    if (candidate === "null") return value === null;
    if (candidate === "object") return value !== null && typeof value === "object" && !Array.isArray(value);
    if (candidate === "array") return Array.isArray(value);
    if (candidate === "string") return typeof value === "string";
    if (candidate === "number" || candidate === "integer") return typeof value === "number" && Number.isFinite(value) && (candidate !== "integer" || Number.isInteger(value));
    if (candidate === "boolean") return typeof value === "boolean";
    return true;
  };
  if (typeof type === "string" && !validType(type)) return `${path}: type`;
  if (Array.isArray(type) && !type.some(validType)) return `${path}: type`;
  if (Array.isArray(value) && schema.items && typeof schema.items === "object") {
    for (let index = 0; index < value.length; index++) {
      const error = validateBrowserSchema(value[index], schema.items as Record<string, unknown>, `${path}[${index}]`);
      if (error) return error;
    }
  }
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    const object = value as Record<string, unknown>;
    for (const key of Array.isArray(schema.required) ? schema.required : []) {
      if (!Object.hasOwn(object, String(key))) return `${path}.${String(key)}: required`;
    }
    const properties = schema.properties && typeof schema.properties === "object" ? schema.properties as Record<string, unknown> : {};
    for (const [key, propertySchema] of Object.entries(properties)) {
      if (Object.hasOwn(object, key) && propertySchema && typeof propertySchema === "object") {
        const error = validateBrowserSchema(object[key], propertySchema as Record<string, unknown>, `${path}.${key}`);
        if (error) return error;
      }
    }
  }
  return undefined;
}

export interface McpTraceEvent { action: string; detail: string }
export interface McpLabResult {
  transport: "IN_MEMORY_MCP";
  capabilities: string[];
  tools: string[];
  toolResult: string;
  resourceText: string;
  promptText: string;
  trace: McpTraceEvent[];
}

export async function runMcpLab(value: string): Promise<McpLabResult> {
  const trace: McpTraceEvent[] = [{ action: "initialize", detail: "official-sdk" }];
  const server = new McpServer({ name: "agent-village-mcp-lab", version: "3.1.0" }, { instructions: "Offline MCP teaching server", jsonSchemaValidator: browserJsonSchemaValidator });
  server.registerTool("echo", {
    description: "Return the learner value.",
    inputSchema: { value: z.string() },
    outputSchema: { value: z.string() },
  }, async ({ value: input }) => ({ content: [{ type: "text", text: input }], structuredContent: { value: input } }));
  server.registerResource("brief", "fixture://brief", { description: "Offline brief fixture", mimeType: "text/plain" }, async uri => ({ contents: [{ uri: uri.href, text: `fixture:${value}` }] }));
  server.registerPrompt("summarize", { description: "Create a brief prompt", argsSchema: { topic: z.string() } }, async ({ topic }) => ({ messages: [{ role: "user", content: { type: "text", text: `Summarize ${topic}` } }] }));
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: "agent-village-mcp-client", version: "3.1.0" }, { capabilities: {}, jsonSchemaValidator: browserJsonSchemaValidator });
  await client.connect(clientTransport);
  const capabilities = Object.keys(client.getServerCapabilities() ?? {}).sort();
  const toolsResponse = await client.listTools();
  trace.push({ action: "list_tools", detail: String(toolsResponse.tools.length) });
  const callResponse = await client.callTool({ name: "echo", arguments: { value } });
  trace.push({ action: "call_tool", detail: "echo" });
  const toolContent = callResponse.content as Array<{ type?: string; text?: string }>;
  const structured = callResponse.structuredContent as { value?: unknown } | undefined;
  const toolResult = structured?.value ?? (toolContent[0]?.type === "text" ? toolContent[0].text : "");
  const resourceResponse = await client.readResource({ uri: "fixture://brief" });
  trace.push({ action: "read_resource", detail: "fixture://brief" });
  const firstResource = resourceResponse.contents[0];
  const resourceText = firstResource && "text" in firstResource ? firstResource.text : "";
  const promptResponse = await client.getPrompt({ name: "summarize", arguments: { topic: value } });
  trace.push({ action: "get_prompt", detail: "summarize" });
  const promptText = promptResponse.messages[0]?.content.type === "text" ? promptResponse.messages[0].content.text : "";
  await client.close();
  await server.close();
  return { transport: "IN_MEMORY_MCP", capabilities, tools: toolsResponse.tools.map(tool => tool.name), toolResult: String(toolResult), resourceText, promptText, trace };
}
