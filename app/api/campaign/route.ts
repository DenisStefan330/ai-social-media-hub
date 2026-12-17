import { admit, ready } from "@/lib/budget";
import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { briefSchema, visualSchema, ratios } from "@/lib/model";
import { flux, Issue, research, writePosts } from "@/lib/ai";
export const maxDuration = 90;
export const runtime = "nodejs";
const buckets = new Map<string, { count: number; until: number }>();
const config = () => ({
  live: ready() && Boolean(process.env.GROQ_API_KEY),
  flux:
    ready() &&
    Boolean(
      process.env.HUGGINGFACE_API_KEY && process.env.ENABLE_FLUX === "true",
    ),
});
const day = () => new Date().toISOString().slice(0, 10);
function sign(s: string) {
  return createHmac(
    "sha256",
    process.env.GROQ_API_KEY || process.env.HUGGINGFACE_API_KEY || "demo",
  )
    .update("nexus-v1:" + s)
    .digest("base64url");
}
function usage(req: NextRequest) {
  const [date, n, sig] = req.cookies.get("nexus_usage")?.value.split(".") || [];
  return date === day() && sig === sign(date + "." + n) ? Number(n) : 0;
}
function json(data: object, status = 200, wait = 0) {
  const r = NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
  if (wait) r.headers.set("Retry-After", String(wait));
  return r;
}
function bucket(id: string, until: number) {
  const now = Date.now();
  if (buckets.size > 5000)
    for (const [k, v] of buckets) if (v.until <= now) buckets.delete(k);
  let b = buckets.get(id);
  if (!b || b.until <= now) {
    if (buckets.size > 10000) throw new Issue("rate", 429, 60);
    b = { count: 0, until };
    buckets.set(id, b);
  }
  return b;
}
function visitor(req: NextRequest) {
  return sign(
    day() +
      ":" +
      (process.env.VERCEL
        ? req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown"
        : "local"),
  );
}
export function GET(req: NextRequest) {
  return json({
    ...config(),
    remaining: Math.max(
      0,
      3 - Math.max(usage(req), buckets.get("day" + visitor(req))?.count || 0),
    ),
  });
}

export async function POST(req: NextRequest) {
  let remaining: number | undefined;
  try {
    const origin = req.headers.get("origin");
    if (
      (origin && new URL(origin).host !== req.headers.get("host")) ||
      !req.headers.get("content-type")?.startsWith("application/json")
    )
      return json({ error: "input" }, 400);
    if (Number(req.headers.get("content-length")) > 12000 || !req.body)
      return json({ error: "input" }, 413);
    const stream = req.body.getReader();
    let size = 0,
      raw = "";
    const decoder = new TextDecoder();
    while (true) {
      const chunk = await stream.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 12000) {
        await stream.cancel();
        return json({ error: "input" }, 413);
      }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    const body = JSON.parse(raw + decoder.decode());
    const ip = visitor(req);
    const burst = bucket("burst" + ip, Date.now() + 60000);
    if (++burst.count > 8)
      throw new Issue(
        "rate",
        429,
        Math.ceil((burst.until - Date.now()) / 1000),
      );
    if (body?.visual) {
      const v = visualSchema.safeParse(body.visual);
      if (!v.success) throw new Issue("input", 400);
      if (!config().flux) throw new Issue("disabled", 503);
      const used = usage(req);
      const daily = bucket("day" + ip, Date.parse(day()) + 86400000);
      if (Math.max(used, daily.count) >= 3) throw new Issue("quota", 429);
      daily.count = Math.max(used + 1, await admit(ip));
      const { prompt, style, mood, ratio } = v.data;
      let photo: string;
      try {
        photo = await flux(
          prompt + ". " + style + ", " + mood + " atmosphere.",
          process.env.HUGGINGFACE_API_KEY!,
          ratios[ratio],
          v.data.vision,
        );
      } catch {
        throw new Issue("photo");
      }
      const data = day() + "." + daily.count;
      const r = json({ photo, remaining: 3 - daily.count });
      r.cookies.set("nexus_usage", data + "." + sign(data), {
        httpOnly: true,
        sameSite: "strict",
        secure: req.nextUrl.protocol === "https:",
        maxAge: 86400,
        path: "/api/campaign",
      });
      return r;
    }
    const parsed = briefSchema.safeParse(body);
    if (!parsed.success) throw new Issue("input", 400);
    const b = parsed.data;
    const custom = req.headers.get("x-groq-key")?.trim();
    const key = custom || process.env.GROQ_API_KEY;
    if (!key) throw new Issue("missing", 503);
    if (!/^gsk_[\w-]{12,160}$/.test(key)) throw new Issue("key", 401);
    const used = usage(req);
    const shared = !custom || (b.image && config().flux);
    remaining = 3 - used;
    if (shared) {
      const daily = bucket("day" + ip, Date.parse(day()) + 86400000);
      if (Math.max(used, daily.count) >= 3) throw new Issue("quota", 429);
      daily.count = Math.max(used + 1, await admit(ip));
      remaining = 3 - daily.count;
    }
    const source = await research(b);
    const result = await writePosts(b, source.context, key);

    let photo: string | undefined;
    const warnings: string[] = [];
    if (source.notice) warnings.push(source.notice);
    if (b.image) {
      if (config().flux) {
        try {
          photo = await flux(
            result.posts.prompt,
            process.env.HUGGINGFACE_API_KEY!,
            ratios["1:1"],
            b.vision,
          );
        } catch {
          warnings.push("photo");
        }
      } else warnings.push("disabled");
    }
    const r = json({ ...result, photo, warnings, remaining });
    if (shared) {
      const data = day() + "." + (3 - remaining);
      r.cookies.set("nexus_usage", data + "." + sign(data), {
        httpOnly: true,
        sameSite: "strict",
        secure: req.nextUrl.protocol === "https:",
        maxAge: 86400,
        path: "/api/campaign",
      });
    }
    return r;
  } catch (e) {
    const issue =
      e instanceof Issue
        ? e
        : e instanceof SyntaxError
          ? new Issue("input", 400)
          : new Issue("provider");
    return json({ error: issue.code, remaining }, issue.status, issue.wait);
  }
}
