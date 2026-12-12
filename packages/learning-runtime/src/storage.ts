import type { StorageLike } from "./types";

export class MemoryStorage implements StorageLike {
  private readonly values = new Map<string, string>();
  failWrites = false;

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.failWrites) throw new Error("storage write failed");
    this.values.set(key, value);
  }
}

export function browserStorage(): StorageLike | undefined {
  return typeof window !== "undefined" && window.localStorage ? window.localStorage : undefined;
}
