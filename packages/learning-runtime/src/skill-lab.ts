import { sha256Json } from "./canonical";
import { ToolRegistry, toolErrorMessage } from "./tool-registry";
import type { LabArgs } from "./agent-types";

export interface SkillDocument {
  raw: string;
  name: string;
  description: string;
  frontmatter: Record<string, string>;
  sections: Record<string, string>;
}

export interface SkillValidation { valid: boolean; errors: string[] }

const requiredSections = ["Trigger", "Instructions", "Inputs", "Outputs", "Tools", "Safety", "Example"] as const;

export function parseSkill(raw: string): SkillDocument {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/u);
  const frontmatter: Record<string, string> = {};
  const body = match?.[2] ?? raw;
  for (const line of (match?.[1] ?? "").split("\n")) {
    const separator = line.indexOf(":");
    if (separator > 0) frontmatter[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
  }
  const sections: Record<string, string> = {};
  const sectionMatches = [...body.matchAll(/^#\s+(.+)\n([\s\S]*?)(?=^#\s+|$)/gmu)];
  for (const section of sectionMatches) sections[section[1].trim()] = section[2].trim();
  return { raw, name: frontmatter.name ?? "", description: frontmatter.description ?? "", frontmatter, sections };
}

export function validateSkill(document: SkillDocument): SkillValidation {
  const errors: string[] = [];
  if (!document.frontmatter.name) errors.push("FRONTMATTER_MISSING");
  else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(document.name)) errors.push("NAME_FORMAT_INVALID");
  if (!document.description || document.description.length < 20) errors.push("DESCRIPTION_MISSING");
  if (!document.raw.trim().includes("---")) errors.push("FRONTMATTER_MISSING");
  for (const section of requiredSections) if (!document.sections[section]?.trim()) errors.push(`SECTION_${section.toUpperCase()}_MISSING`);
  if (document.raw.trim().split("\n").length < 8) errors.push("SKILL_TOO_SHORT");
  return { valid: errors.length === 0, errors };
}

export interface SkillRun { status: "completed" | "failed"; output: string; trace: Array<{ action: string; detail: string }> }

export async function runSkillPlayground(raw: string, task: string, fixture: Record<string, unknown>): Promise<SkillRun> {
  const document = parseSkill(raw);
  const validation = validateSkill(document);
  if (!validation.valid) return { status: "failed", output: "", trace: [{ action: "validation_failed", detail: validation.errors.join(",") }] };
  const toolId = document.sections.Tools.split("\n").map(line => line.replace(/^[-*]\s*/u, "").trim()).find(Boolean) ?? "";
  const fixtureId = String(fixture.fixture ?? "lantern");
  const registry = new ToolRegistry({ [fixtureId]: `local-fixture:${fixtureId}` });
  const trace = [
    { action: "skill_loaded", detail: document.name },
    { action: "trigger_checked", detail: task.trim() ? "matched" : "empty_task" },
    { action: "tool_selected", detail: toolId || "none" },
  ];
  if (!toolId || !registry.get(toolId)) return { status: "failed", output: "", trace: [...trace, { action: "validation_failed", detail: "tool_not_registered" }] };
  try {
    const toolInput: LabArgs = toolId === "read_fixture"
      ? { fixture: fixtureId }
      : { value: String(fixture.value ?? task) };
    const result = await registry.execute(toolId, toolInput, { allowedTools: [toolId] });
    trace.push({ action: "tool_call", detail: `${toolId}:${JSON.stringify(toolInput)}` });
    trace.push({ action: "tool_result", detail: JSON.stringify(result) });
    trace.push({ action: "task_executed", detail: `fixture_keys=${Object.keys(fixture).sort().join(",")}` });
    trace.push({ action: "artifact_created", detail: "SKILL.md + playground-result.json" });
    return { status: "completed", output: JSON.stringify({ skill: document.name, task, toolId, result }), trace };
  } catch (error) {
    trace.push({ action: "tool_error", detail: toolErrorMessage(error) });
    return { status: "failed", output: "", trace };
  }
}

export async function exportSkillBundle(raw: string, extras: Array<{ name: string; content: string }> = []) {
  const files: Record<string, string> = { "SKILL.md": raw };
  for (const file of extras) files[file.name] = file.content;
  return { files, manifest: { schemaVersion: "skill-bundle-v1", files: Object.keys(files).sort(), sha256: await sha256Json(files) } };
}
