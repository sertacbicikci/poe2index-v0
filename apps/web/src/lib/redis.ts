import "server-only";
const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const token =
  process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
export const remote = Boolean(url && token);
export const writable = remote || (!url && !token && !process.env.VERCEL);
const key = "poe2index:community:v1";
async function command(...args: string[]) {
  if (!url?.startsWith("https://") || !token)
    throw Error("Invalid community storage configuration");
  const res = await fetch(url, {
    method: "POST",
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw Error("Community storage unavailable");
  const data = await res.json();
  if (data.error) throw Error("Community storage error");
  return data.result;
}
export async function loadRemote(): Promise<string | null> {
  return command("GET", key);
}
// Compare and set across concurrent serverless instances.
export async function saveRemote(previous: string | null, next: string) {
  return (
    (await command(
      "EVAL",
      "if (redis.call('GET', KEYS[1]) or '') ~= ARGV[1] then return 0 end redis.call('SET', KEYS[1], ARGV[2]) return 1",
      "1",
      key,
      previous ?? "",
      next,
    )) === 1
  );
}
