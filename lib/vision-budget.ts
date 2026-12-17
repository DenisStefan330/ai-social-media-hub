import { get, put } from "@vercel/blob";
import { Issue } from "./ai";
import { ready } from "./budget";
export function limit() {
  const requested = Number(process.env.CF_DAILY_NEURONS ?? 8000);
  return Number.isSafeInteger(requested) && requested >= 0
    ? Math.min(requested, 8000)
    : 0;
}
type State = {
  day: string;
  hits: Record<string, number>;
  used: number;
  resumeAt?: number;
  count: number;
};
let local: State | undefined;
let snapshot: { at: number; data?: State } | undefined;
const today = () => new Date().toISOString().slice(0, 10);
const path = "nexus/vision.json";
const options = () => ({
  storeId: process.env.BLOB_STORE_ID,
  access: "private" as const,
  abortSignal: AbortSignal.timeout(6000),
});
function fresh(day: string): State {
  return { day, hits: {}, used: 0, count: 0 };
}
export function allocate(
  prev: State | undefined,
  day: string,
  client: string,
  cost: number,
  cap: number,
) {
  if (prev?.resumeAt && prev.resumeAt > Date.now())
    throw new Issue(
      "rate",
      429,
      Math.max(1, Math.ceil((prev.resumeAt - Date.now()) / 1000)),
    );
  const s = prev?.day === day ? prev : fresh(day);
  if (
    !Number.isSafeInteger(cost) ||
    cost < 1 ||
    !Number.isSafeInteger(s.used) ||
    s.used < 0 ||
    !Number.isSafeInteger(cap) ||
    s.used + cost > Math.min(cap, 8000) ||
    s.count >= 40
  )
    throw new Issue("visionLimit", 429);
  const n = s.hits[client] || 0;
  const max =
    client === "operator-evaluation" &&
    process.env.NEXUS_IMAGE_EVALUATION === "one-time"
      ? 5
      : 3;
  if (n >= max) throw new Issue("visionUser", 429);
  return {
    day,
    count: s.count + 1,
    hits: { ...s.hits, [client]: n + 1 },
    used: s.used + cost,
  };
}
async function readState() {
  if (!process.env.VERCEL) return { data: local, etag: undefined };
  if (!ready()) throw new Issue("budget", 503);
  const obj = await get(path, { ...options(), useCache: false });
  if (!obj) return { data: undefined, etag: undefined };
  if (obj.statusCode !== 200 || !obj.blob.etag) throw new Issue("budget", 503);
  const data: State = await new Response(obj.stream).json();
  if (
    typeof data.day !== "string" ||
    !Number.isSafeInteger(data.count) ||
    !data.hits
  )
    throw new Issue("budget", 503);
  return { data, etag: obj.blob.etag };
}
export async function visionUsage(ip: string) {
  if (!snapshot || Date.now() - snapshot.at > 45000)
    snapshot = { at: Date.now(), data: (await readState()).data };
  const s = snapshot.data?.day === today() ? snapshot.data : fresh(today());
  return {
    visionWait: Math.max(
      0,
      Math.ceil(((snapshot.data?.resumeAt || 0) - Date.now()) / 1000),
    ),
    imageRemaining: Math.max(0, Math.min(40 - s.count, 3 - (s.hits[ip] || 0))),
    neuronsLeft: Math.max(0, limit() - s.used),
  };
}
// Propagate a provider cooldown to other instances without changing any reservations.
export async function pauseVision(seconds: number) {
  const resumeAt = Date.now() + seconds * 1000;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { data, etag } = await readState();
      if (!data || (data.resumeAt || 0) >= resumeAt) return;
      const next = { ...data, resumeAt };
      if (process.env.VERCEL)
        await put(path, JSON.stringify(next), {
          ...options(),
          contentType: "application/json",
          addRandomSuffix: false,
          allowOverwrite: true,
          ifMatch: etag,
        });
      else local = next;
      snapshot = { at: Date.now(), data: next };
      return;
    } catch {
      /* An ETag conflict means a newer reservation must be preserved. */
    }
  }
}
export async function reserveVision(ip: string, cost: number) {
  // A failed request may have incurred inference. Never refund a reservation on timeout.
  try {
    const { data, etag } = await readState();
    const next = allocate(data, today(), ip, cost, limit());
    if (process.env.VERCEL) {
      await put(path, JSON.stringify(next), {
        ...options(),
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: !!etag,
        ifMatch: etag,
      });
    } else local = next;
    snapshot = { at: Date.now(), data: next };
    return next.hits[ip];
  } catch (e) {
    if (e instanceof Issue) throw e;
    throw new Issue("budget", 503);
  }
}
