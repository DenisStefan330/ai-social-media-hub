import { readFileSync, writeFileSync } from "node:fs";
import { cases } from "./cases";
import { models } from "../lib/model";
import { validate, checkNumbers } from "../lib/ai";

type Run = {
  id: number;
  arm: string;
  error?: number;
  valid: boolean;
  ms: number;
  text: string;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
};
const anchors = [
  [/cluj|bristol/i, /mesaj|dm|message/i, /11|eleven/i, /opt|eight|8/i],
  [/iași|iasi|leeds/i, /maia|sourdough/i],
  [/copi|child|kid/i, /mai|may/i, /12/],
  [/luni|monday/i, /jurnal|log/i],
  [/plic/i, /csv/i, /beta/i],
  [/portofol|portfolio/i, /intervi/i],
  [/brașov|brasov|york/i, /mașin|masin|car\b|car-free/i],
  [/ovăz|ovaz|oat/i, /nord|north/i],
  [/excel/i, /joi|thursday/i, /gratuit|free/i],
  [/ninso|zăpa|nins|snow/i, /scuz|regret|rău|sorry|apologi/i],
  [/timiș|timis|dublin/i, /duminic|sunday/i],
  [/fermoar|zip/i, /april/i],
  [/apus|sunset/i, /expuner|exposure/i],
  [/noapt|night/i, /brutăr|baker/i],
  [/nuvel|short story/i, /lun|month/i],
  [/12|twelve/i, /7|șapte|seven/i, /4|patru|four/i],
];
function percentile(arr: number[], q: number) {
  if (!arr.length) return null;
  return [...arr].sort((a, b) => a - b)[Math.ceil(arr.length * q) - 1];
}
const runs: Run[] = readFileSync(
  process.argv[2] || "benchmark/results.jsonl",
  "utf8",
)
  .trim()
  .split("\n")
  .filter(Boolean)
  .map((s) => JSON.parse(s));
const csv = [
  "case,language,arm,http,elapsed_ms,input_tokens,output_tokens,total_tokens,valid_at_run,valid_normalized,anchors,distinct_openers,new_numbers",
];
const matched = cases
  .map((_, i) => i + 1)
  .filter((id) =>
    ["legacy", ...models].every((arm) =>
      runs.some((r) => r.arm === arm && r.id === id && r.text),
    ),
  );
for (const arm of ["legacy", ...models]) {
  const all = runs.filter((r) => r.arm === arm);
  const received = all.filter((r) => r.text);
  let usable = 0,
    allAnchors = 0,
    distinct = 0,
    accented = 0,
    noHashtag = 0,
    rendered = 0,
    ro = 0,
    lowEmoji = 0;

  let flagged = 0;
  for (const r of all.filter((s) => s.error))
    csv.push(
      [
        r.id,
        cases[r.id - 1].language,
        r.arm,
        r.error,
        "",
        "",
        "",
        "",
        0,
        0,
        "",
        "",
        "",
      ].join(","),
    );
  for (const r of received) {
    const b = cases[r.id - 1];
    try {
      const raw = JSON.parse(r.text);
      const p =
        arm === "legacy"
          ? { ...raw, x: raw.twitter, prompt: raw.img_prompt }
          : raw;
      let ok = 0;
      try {
        validate(p, b);
        ok = 1;
        usable++;
      } catch {}
      const posts = [p.instagram, p.linkedin, p.x];
      if (!posts.every((s) => typeof s === "string" && s.trim())) continue;
      rendered++;
      const has = posts.every((post) =>
        anchors[Math.floor((r.id - 1) / 2)].every((re) => re.test(post)),
      );
      if (has) allAnchors++;
      const opens = new Set(
        posts.map((s) =>
          s
            .toLowerCase()
            .replace(/[^\p{L}\d ]/gu, "")
            .trim()
            .split(/\s+/)
            .slice(0, 4)
            .join(" "),
        ),
      );
      if (opens.size === 3) distinct++;
      const review = checkNumbers(b, "", p);
      if (review) flagged++;
      csv.push(
        [
          r.id,
          b.language,
          r.arm,
          200,
          r.ms,
          r.usage.prompt_tokens,
          r.usage.completion_tokens,
          r.usage.total_tokens,
          +r.valid,
          ok,
          +has,
          opens.size,
          +review,
        ].join(","),
      );
      if (b.language === "Română") {
        ro++;
        if (posts.every((s) => /[ăâîșț]/i.test(s))) accented++;
      }
      if (
        posts.every(
          (s) => (s.match(/\p{Extended_Pictographic}/gu) || []).length <= 1,
        )
      )
        lowEmoji++;
      if ([29, 30].includes(r.id) && posts.every((s) => !s.includes("#")))
        noHashtag++;
    } catch {}
  }
  const subset = received.filter((r) => matched.includes(r.id));
  const med = (get: (r: Run) => number) => percentile(received.map(get), 0.5);
  console.log(
    JSON.stringify({
      arm,
      n: all.length,
      received: received.length,
      rendered,
      rawValid: all.filter((r) => r.valid).length,
      usable,
      allAnchors,
      distinct,
      accented,
      ro,
      noHashtag,
      lowEmoji,
      flagged,
      matched: subset.length,
      matchedMs: percentile(
        subset.map((r) => r.ms),
        0.5,
      ),
      matchedTokens: percentile(
        subset.map((r) => r.usage.total_tokens),
        0.5,
      ),
      medianMs: med((r) => r.ms),
      p95: percentile(
        received.map((r) => r.ms),
        0.95,
      ),
      prompt: med((r) => r.usage.prompt_tokens),
      completion: med((r) => r.usage.completion_tokens),
      tokens: med((r) => r.usage.total_tokens),
      total: received.reduce((n, r) => n + r.usage.total_tokens, 0),
    }),
  );
}
if (process.argv[3]) writeFileSync(process.argv[3], csv.join("\n") + "\n");
