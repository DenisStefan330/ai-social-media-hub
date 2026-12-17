import { admit, ready, available } from "@/lib/budget";
import { NextRequest, NextResponse } from "next/server";
import { createHmac } from "node:crypto";
import { briefSchema, visualSchema, ratios } from "@/lib/model";
import { generateImage, connected, hfEnabled } from "@/lib/cloudflare";
import { visionUsage } from "@/lib/vision-budget";
import { Issue, research, writePosts, checkNumbers } from "@/lib/ai";
export const maxDuration = 90;
export const runtime = "nodejs";
const buckets = new Map<string, { count: number; until: number }>();
const config = () => ({
  live: ready() && Boolean(process.env.GROQ_API_KEY),
  flux: ready() && (connected() || hfEnabled()),
  cloudflare: ready() && connected(),
  hf: ready() && hfEnabled(),
});
const day = () => new Date().toISOString().slice(0, 10);
function sign(s: string) {
  return createHmac(
    "sha256",
    process.env.GROQ_API_KEY ||
      process.env.CLOUDFLARE_API_TOKEN ||
      process.env.HUGGINGFACE_API_KEY ||
      "demo",
  )
    .update("nexus-v1:" + s)
    .digest("base64url");
}
function usage(req: NextRequest, name = "nexus_usage") {
  const [date, n, sig] = req.cookies.get(name)?.value.split(".") || [];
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
async function info(req: NextRequest) {
  if (!config().flux) return { imageRemaining: 0, neuronsLeft: 0 };
  try {
    const counts = await visionUsage(visitor(req));
    return {
      ...counts,
      imageRemaining: Math.min(
        counts.imageRemaining,
        3 - usage(req, "nexus_images"),
      ),
    };
  } catch {
    return { imageRemaining: 0, neuronsLeft: 0, error: "budget" };
  }
}
function imageCookie(r: NextResponse, req: NextRequest) {
  const data = day() + "." + (usage(req, "nexus_images") + 1);
  r.cookies.set("nexus_images", data + "." + sign(data), {
    httpOnly: true,
    sameSite: "strict",
    secure: req.nextUrl.protocol === "https:",
    maxAge: 86400,
    path: "/api/campaign",
  });
}
export async function GET(req: NextRequest) {
  const cfg = config();
  let left = 3;
  let budgetError = false;
  try {
    if (cfg.live || cfg.flux) left = await available(visitor(req));
  } catch {
    left = 0;
    budgetError = true;
  }
  return json({
    ...cfg,
    ...(await info(req)),
    ...(budgetError ? { error: "budget" } : {}),
    remaining: Math.min(
      left,
      Math.max(
        0,
        3 - Math.max(usage(req), buckets.get("day" + visitor(req))?.count || 0),
      ),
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
      if (usage(req, "nexus_images") >= 3) throw new Issue("visionUser", 429);
      const { vision, prompt, style, mood, ratio } = v.data;
      try {
        const photo = await generateImage(
          vision,
          prompt + ". " + style + ", " + mood + " atmosphere.",
          ratios[ratio],
          ip,
        );
        const r = json({ photo, imageModel: vision, ...(await info(req)) });
        imageCookie(r, req);
        return r;
      } catch (e) {
        if (e instanceof Issue) throw e;
        throw new Issue("photo");
      }
    }
    const parsed = briefSchema.safeParse(body);
    if (!parsed.success) throw new Issue("input", 400);
    const b = parsed.data;
    const custom = req.headers.get("x-groq-key")?.trim();
    const key = custom || process.env.GROQ_API_KEY;
    if (!key) throw new Issue("missing", 503);
    if (!/^gsk_[\w-]{12,160}$/.test(key)) throw new Issue("key", 401);
    const used = usage(req);
    const shared = !custom;
    remaining = shared ? 3 - used : undefined;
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
    if (checkNumbers(b, source.context, result.posts)) warnings.push("numbers");
    if (b.image) {
      if (config().flux) {
        try {
          if (usage(req, "nexus_images") >= 3)
            throw new Issue("visionUser", 429);
          photo = await generateImage(
            b.vision,
            result.posts.prompt,
            ratios["1:1"],
            ip,
          );
        } catch (e) {
          warnings.push(
            e instanceof Issue && e.code !== "rate" ? e.code : "photo",
          );
        }
      } else warnings.push("disabled");
    }
    const r = json({
      ...result,
      photo,
      imageModel: photo ? b.vision : undefined,
      warnings,
      remaining,
      ...(await info(req)),
    });
    if (photo) imageCookie(r, req);
    if (shared) {
      const data = day() + "." + (3 - remaining!);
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
    if (issue.code === "global" || issue.code === "quota") remaining = 0;
    return json(
      {
        error: issue.code,
        remaining,
        ...(issue.code.startsWith("vision") ||
        issue.code === "photo" ||
        issue.code === "rate"
          ? await info(req)
          : {}),
      },
      issue.status,
      issue.wait,
    );
  }
}
