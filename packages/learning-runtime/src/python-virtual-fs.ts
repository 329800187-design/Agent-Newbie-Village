export type VirtualFiles = Record<string, string>;

function normalize(path: string): string {
  const value = path.startsWith("/") ? path : `/workspace/${path}`;
  const segments = value.split("/").filter(Boolean);
  const clean: string[] = [];
  for (const segment of segments) {
    if (segment === ".") continue;
    if (segment === "..") {
      if (clean.length <= 1) throw new Error("VIRTUAL_PATH_ESCAPE");
      clean.pop();
      continue;
    }
    clean.push(segment);
  }
  const result = `/${clean.join("/")}`;
  if (result !== "/workspace" && !result.startsWith("/workspace/")) throw new Error("VIRTUAL_PATH_OUTSIDE_WORKSPACE");
  return result;
}

export class InMemoryVirtualFileSystem {
  private readonly files = new Map<string, string>();

  constructor(initial: VirtualFiles = {}) {
    for (const [path, content] of Object.entries(initial)) this.writeFile(path, content);
  }

  mkdir(path: string): void {
    normalize(path);
  }

  writeFile(path: string, content: string): void {
    const normalized = normalize(path);
    if (normalized === "/workspace") throw new Error("VIRTUAL_PATH_IS_DIRECTORY");
    this.files.set(normalized, String(content));
  }

  readFile(path: string): string {
    const value = this.files.get(normalize(path));
    if (value === undefined) throw new Error("VIRTUAL_FILE_NOT_FOUND");
    return value;
  }

  listDir(path = "/workspace"): string[] {
    const normalized = normalize(path).replace(/\/$/u, "");
    const prefix = `${normalized}/`;
    const children = new Set<string>();
    for (const file of this.files.keys()) {
      if (!file.startsWith(prefix)) continue;
      const rest = file.slice(prefix.length);
      children.add(rest.split("/")[0]);
    }
    return [...children].sort();
  }

  remove(path: string): void {
    const normalized = normalize(path);
    for (const file of [...this.files.keys()]) {
      if (file === normalized || file.startsWith(`${normalized}/`)) this.files.delete(file);
    }
  }

  snapshot(): VirtualFiles {
    return Object.fromEntries([...this.files.entries()].sort(([left], [right]) => left.localeCompare(right)));
  }
}

export function validateVirtualFiles(files: VirtualFiles): void {
  for (const [path, content] of Object.entries(files)) {
    normalize(path);
    if (typeof content !== "string") throw new Error("VIRTUAL_FILE_CONTENT_INVALID");
  }
}

export function normalizeVirtualPath(path: string): string { return normalize(path); }
