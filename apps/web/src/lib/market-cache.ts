import { unstable_cache } from "next/cache";
import { gzipSync, gunzipSync } from "node:zlib";

// Only cache public JSON. Runtime Cache writes are metered in 8 KB units.
// Keep the key independent of closures and share concurrent cold loads.
export function marketCache<Args extends string[], T>(
  namespace: string,
  load: (...args: Args) => Promise<T>,
) {
  const pending = new Map<string, Promise<string>>();
  const read = unstable_cache(
    async (...args: Args) => {
      const key = JSON.stringify(args);
      const existing = pending.get(key);
      if (existing) return existing;
      const task = load(...args).then(value =>
        gzipSync(JSON.stringify(value), { level: 3 }).toString("base64"),
      );
      pending.set(key, task);
      try {
        return await task;
      } finally {
        pending.delete(key);
      }
    },
    ["market-gzip-v1", namespace],
    { revalidate: 300 },
  );

  return async (...args: Args): Promise<T> => {
    const data = await read(...args);
    return JSON.parse(gunzipSync(Buffer.from(data, "base64")).toString("utf8"));
  };
}
