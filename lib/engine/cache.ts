import { createHash } from "node:crypto";

export function inputHash(input: unknown): string {
  return createHash("sha256").update(JSON.stringify(input)).digest("hex");
}

export function createCache<T>(ttlMs: number, capacity = 100) {
  const entries = new Map<string, { expiresAt: number; value: Promise<T> }>();

  return (key: string, load: () => Promise<T>, retain: (value: T) => boolean = () => true) => {
    const now = Date.now();
    const hit = entries.get(key);
    if (hit && hit.expiresAt > now) return hit.value;
    for (const [id, entry] of entries) {
      if (entry.expiresAt <= now) entries.delete(id);
    }
    if (entries.size >= capacity) entries.delete(entries.keys().next().value!);

    const discard = () => {
      if (entries.get(key)?.value === value) entries.delete(key);
    };
    const value = load().then((result) => {
      if (!retain(result)) discard();
      return result;
    }, (error: unknown) => {
      discard();
      throw error;
    });
    entries.set(key, { expiresAt: now + ttlMs, value });
    return value;
  };
}
