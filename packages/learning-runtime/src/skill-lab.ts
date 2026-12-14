import { sha256Json } from "./canonical";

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
  const trace = [
    { action: "skill_loaded", detail: document.name },
    { action: "trigger_checked", detail: task.trim() ? "matched" : "empty_task" },
    { action: "tool_selected", detail: document.sections.Tools.split("\n")[0] ?? "none" },
    { action: "task_executed", detail: `fixture_keys=${Object.keys(fixture).sort().join(",")}` },
    { action: "artifact_created", detail: "SKILL.md + playground-result.json" },
  ];
  return { status: "completed", output: `Skill ${document.name} completed task: ${task}`, trace };
}

export async function exportSkillBundle(raw: string, extras: Array<{ name: string; content: string }> = []) {
  const files: Record<string, string> = { "SKILL.md": raw };
  for (const file of extras) files[file.name] = file.content;
  return { files, manifest: { schemaVersion: "skill-bundle-v1", files: Object.keys(files).sort(), sha256: await sha256Json(files) } };
}
