import { get, put } from "@vercel/blob";
import { Issue } from "./ai";
// Admission is charged before external work. A lost response must not reopen a paid call.
type Ledger = { day: string; hits: Record<string, number>; count: number };
let local: Ledger | undefined;
export function reserve(
  previous: Ledger | undefined,
  day: string,
  client: string,
) {
  const ledger = previous?.day === day ? previous : { day, count: 0, hits: {} };
  if (ledger.count >= 20) throw new Issue("global", 429);
  if ((ledger.hits[client] || 0) >= 3) throw new Issue("quota", 429);
  return {
    day,
    count: ledger.count + 1,
    hits: { ...ledger.hits, [client]: (ledger.hits[client] || 0) + 1 },
  };
}
export function ready() {
  return (
    !process.env.VERCEL ||
    !!(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN)
  );
}
const path = "nexus/budget.json";
let snapshot: { at: number; data?: Ledger } | undefined;
export async function available(client: string) {
  const today = new Date().toISOString().slice(0, 10);
  if (
    process.env.VERCEL &&
    ready() &&
    (!snapshot || Date.now() - snapshot.at > 45000)
  ) {
    const current = await get(path, {
      storeId: process.env.BLOB_STORE_ID,
      access: "private",
      useCache: false,
      abortSignal: AbortSignal.timeout(3000),
    });
    if (current && current.statusCode !== 200) throw Error();
    snapshot = {
      at: Date.now(),
      data: current ? await new Response(current.stream).json() : undefined,
    };
  }
  const record = process.env.VERCEL ? snapshot?.data : local;
  if (!record || record.day !== today) return 3;
  return Math.max(
    0,
    Math.min(20 - record.count, 3 - (record.hits[client] || 0)),
  );
}
export async function admit(client: string) {
  const day = new Date().toISOString().slice(0, 10);
  if (!process.env.VERCEL) {
    local = reserve(local, day, client);
    return local.hits[client];
  }
  if (!ready()) throw new Issue("budget", 503);
  // Single private object with a compare-and-swap write. Fail closed on races and storage errors.

  const options = {
    storeId: process.env.BLOB_STORE_ID,
    access: "private" as const,
    abortSignal: AbortSignal.timeout(6000),
  };
  try {
    const current = await get(path, { ...options, useCache: false });
    if (current && current.statusCode !== 200) throw Error();
    const ledger = current
      ? await new Response(current.stream).json()
      : undefined;
    const next = reserve(ledger, day, client);
    await put(path, JSON.stringify(next), {
      ...options,
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: !!current,
      ifMatch: current?.blob.etag,
    });
    snapshot = { at: Date.now(), data: next };
    return next.hits[client];
  } catch (e) {
    if (e instanceof Issue) throw e;
    throw new Issue("budget", 503);
  }
}
