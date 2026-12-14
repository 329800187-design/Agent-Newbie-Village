import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod/v4";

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
  const server = new McpServer({ name: "agent-village-mcp-lab", version: "3.1.0" }, { instructions: "Offline MCP teaching server" });
  server.registerTool("echo", {
    description: "Return the learner value.",
    inputSchema: { value: z.string() },
    outputSchema: { value: z.string() },
  }, async ({ value: input }) => ({ content: [{ type: "text", text: input }], structuredContent: { value: input } }));
  server.registerResource("brief", "fixture://brief", { description: "Offline brief fixture", mimeType: "text/plain" }, async uri => ({ contents: [{ uri: uri.href, text: `fixture:${value}` }] }));
  server.registerPrompt("summarize", { description: "Create a brief prompt", argsSchema: { topic: z.string() } }, async ({ topic }) => ({ messages: [{ role: "user", content: { type: "text", text: `Summarize ${topic}` } }] }));
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: "agent-village-mcp-client", version: "3.1.0" }, { capabilities: {} });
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
