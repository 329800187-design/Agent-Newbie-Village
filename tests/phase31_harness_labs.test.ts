import { MemoryRepository } from "../packages/learning-runtime/src/indexeddb-storage";
import { ContextBuilder } from "../packages/learning-runtime/src/context-builder";
import { ScopedMemoryStore } from "../packages/learning-runtime/src/memory-store";
import { HarnessRuntime } from "../packages/learning-runtime/src/harness";
import { validateSkill, parseSkill, runSkillPlayground, exportSkillBundle } from "../packages/learning-runtime/src/skill-lab";
import { runMcpLab } from "../packages/learning-runtime/src/mcp-lab";

describe("Phase 3.1 context and harness", () => {
  it("builds an inspectable context with source accounting and length", async () => {
    const context = new ContextBuilder()
      .add("system", "system-1", "You are a verifier.")
      .add("user", "user-1", "Summarize the brief.")
      .add("retrieval", "fixture-1", "source text")
      .add("memory", "memory-1", "confirmed goal", { confirmed: true });
    const result = await context.build();
    expect(result.parts.map(part => part.kind)).toEqual(["system", "user", "retrieval", "memory"]);
    expect(result.text).toContain("source text");
    expect(result.characterCount).toBeGreaterThan(0);
    expect(result.tokenEstimate).toBeGreaterThan(0);
    expect(result.contentHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("keeps session, task and project memory separate and requires confirmation metadata", async () => {
    const store = new ScopedMemoryStore(new MemoryRepository());
    await store.remember("session", "goal", "draft", { source: "user", confirmed: false });
    await store.remember("project", "goal", "confirmed", { source: "user", confirmed: true });
    expect(await store.recall("session", "goal")).toMatchObject({ value: "draft", confirmed: false });
    expect(await store.recall("project", "goal")).toMatchObject({ value: "confirmed", confirmed: true });
    expect(await store.list("task")).toEqual([]);
  });

  it("saves a checkpoint, interrupts, and resumes without replaying completed steps", async () => {
    const runtime = new HarnessRuntime(new MemoryRepository());
    const plan = [
      { stepId: "load", run: async (input: number) => input + 1 },
      { stepId: "verify", run: async (input: number) => input * 2 },
      { stepId: "finish", run: async (input: number) => input + 3 },
    ];
    const paused = await runtime.run("harness-1", plan, 1, { interruptAfter: 1 });
    expect(paused.status).toBe("interrupted");
    expect(paused.checkpoint?.nextIndex).toBe(1);
    const done = await runtime.resume("harness-1", plan, paused.checkpoint!);
    expect(done.status).toBe("completed");
    expect(done.output).toBe(7);
    expect(done.trace.map(event => event.stepId)).toEqual(["load", "verify", "finish"]);
  });
});

const validSkill = `---\nname: brief-organizer\ndescription: Organize fictional work资料 into a verified brief.\n---\n\n# Trigger\nWhen the task asks for a structured brief.\n\n# Instructions\nRead sources, preserve citations, validate required fields.\n\n# Inputs\n- sources\n\n# Outputs\n- brief.md\n\n# Tools\n- read_fixture\n\n# Safety\nDo not send data externally.\n\n# Example\nInput: a weekly brief\n`;

describe("Phase 3.1 Skill Lab", () => {
  it("parses and validates a structured SKILL.md", () => {
    const parsed = parseSkill(validSkill);
    expect(validateSkill(parsed)).toEqual({ valid: true, errors: [] });
    expect(parsed.name).toBe("brief-organizer");
  });

  it("reports missing frontmatter and safety sections without accepting a one-line prompt", () => {
    const result = validateSkill(parseSkill("# Just a prompt\nDo the task."));
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(expect.arrayContaining(["FRONTMATTER_MISSING", "SECTION_SAFETY_MISSING"]));
  });

  it("runs a visible local playground and exports hashed files", async () => {
    const run = await runSkillPlayground(validSkill, "整理 brief", { fixture: "weekly_updates" });
    expect(run.status).toBe("completed");
    expect(run.trace).toEqual(expect.arrayContaining([expect.objectContaining({ action: "skill_loaded" }), expect.objectContaining({ action: "tool_selected" })]));
    const bundle = await exportSkillBundle(validSkill, [{ name: "example.txt", content: "fixture" }]);
    expect(bundle.files["SKILL.md"]).toBe(validSkill);
    expect(bundle.manifest.sha256).toMatch(/^[a-f0-9]{64}$/);
  });
});

describe("Phase 3.1 MCP Lab", () => {
  it("performs an actual official SDK in-memory client/server protocol run", async () => {
    const result = await runMcpLab("brief");
    expect(result.transport).toBe("IN_MEMORY_MCP");
    expect(result.capabilities).toContain("tools");
    expect(result.tools).toContain("echo");
    expect(result.toolResult).toBe("brief");
    expect(result.resourceText).toContain("brief");
    expect(result.promptText).toContain("brief");
    expect(result.trace.map(item => item.action)).toEqual(expect.arrayContaining(["initialize", "list_tools", "call_tool", "read_resource", "get_prompt"]));
  }, 30_000);
});
