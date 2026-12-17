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
export async function admit(client: string) {
  const day = new Date().toISOString().slice(0, 10);
  if (!process.env.VERCEL) {
    local = reserve(local, day, client);
    return local.hits[client];
  }
  if (!ready()) throw new Issue("budget", 503);
  // Single private object with a compare-and-swap write. Fail closed on races and storage errors.
  const path = "nexus/budget.json";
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
    return next.hits[client];
  } catch (e) {
    if (e instanceof Issue) throw e;
    throw new Issue("budget", 503);
  }
}
