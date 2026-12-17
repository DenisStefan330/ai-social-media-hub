import { readFileSync, appendFileSync, existsSync } from "node:fs";
import { cases } from "./cases";
import { completion, validate } from "../lib/ai";
import { models, type Brief } from "../lib/model";
import { setTimeout as pause } from "node:timers/promises";
const original = readFileSync("app.py", "utf8")
  .replaceAll("\r", "")
  .split("system_prompt = (")[1]
  .split("\n    )")[0]
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line.trim()))
  .join("");
function baseline(b: Brief) {
  const tone = {
    casual: "Casual & Prietenos",
    professional: "Profesional & Analitic",
    bold: "Provocator",
    educational: "Educațional",
  }[b.tone];
  const content =
    "TARGET SUBJECT / CONTEXT / NEWS:\nSUBIECT: " +
    b.topic +
    "\nCONTEXT WEB ACTUAL (TRENDS & NEWS):\nNiciun rezultat extern.\n\nLANGUAGE FOR CONTENT: " +
    b.language +
    "\nTONE: " +
    tone +
    "\nNICHE / BRAND PERSONA DETAILS: " +
    b.persona +
    "\n";
  return {
    model: models[0],
    messages: [
      { role: "system", content: original },
      { role: "user", content },
    ],
    temperature: 0.75,
    response_format: { type: "json_object" },
    max_completion_tokens: 1500,
  };
}
async function run() {
  const file = "benchmark/results.jsonl";
  const rows = existsSync(file)
    ? readFileSync(file, "utf8")
        .trim()
        .split("\n")
        .filter(Boolean)
        .map((s) => JSON.parse(s))
    : [];
  const jobs = cases.flatMap((b, i) =>
    ["legacy", ...models].map((arm) => ({
      id: i + 1,
      arm,
      b,
      body: arm === "legacy" ? baseline(b) : completion(b, "", arm),
    })),
  );
  console.log(
    cases.length,
    "scenarios,",
    jobs.length,
    "requests planned. Legacy prompt length:",
    original.length,
  );
  if (!process.argv.includes("--live")) return;
  const key = process.env.GROQ_API_KEY;
  if (!key) throw Error("GROQ_API_KEY missing");
  for (const { id, arm, b, body } of jobs) {
    if (rows.some((r) => r.id === id && r.arm === arm)) continue;
    const start = Date.now();
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(45000),
      redirect: "error",
    });
    if (r.status === 400) {
      appendFileSync(file, JSON.stringify({ id, arm, error: r.status }) + "\n");
      console.log(id, arm, "request rejected", r.status);
      await pause(10000);
      continue;
    }
    if (!r.ok) {
      console.error(
        "Paused",
        id,
        arm,
        r.status,
        "retry-after",
        r.headers.get("retry-after"),
      );
      process.exitCode = 1;
      return;
    }
    const data = await r.json();
    const ms = Date.now() - start;
    const text = data.choices[0].message.content;
    let valid = false;
    try {
      const p = JSON.parse(text);
      validate(
        arm === "legacy" ? { ...p, x: p.twitter, prompt: p.img_prompt } : p,
        b,
      );
      valid = true;
    } catch {}
    appendFileSync(
      file,
      JSON.stringify({
        id,
        arm,
        model: data.model,
        ms,
        valid,
        usage: data.usage,
        text,
      }) + "\n",
    );
    console.log(id, arm, ms, valid, data.usage?.total_tokens);
    await pause(Math.max(16000, data.usage.total_tokens * 8));
  }
}
run().catch(() => {
  console.error("Run interrupted. Check credentials, network and quotas.");
  process.exitCode = 1;
});
