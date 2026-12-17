import { reserve } from "../lib/budget";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { GET, POST } from "../app/api/campaign/route";
import {
  initial,
  route,
  models,
  modes,
  fitsThread,
  sample,
  briefSchema,
  visualSchema,
  exported,
  networks,
} from "../lib/model";
import {
  research,
  checkNumbers,
  articleLink,
  writePosts,
  completion,
  validate,
  Issue,
  jpeg,
} from "../lib/ai";
import { demo } from "../lib/demo";
import { cases } from "../benchmark/cases";

test("explicit hashtag exclusions survive both languages and formatting", () => {
  for (const b of [cases[28], cases[29]]) {
    const original = {
      instagram: "A story. #nu #hashtaguri",
      linkedin: "Join us\n# (no hashtags required)",
      x: "One.\n\nTwo.\n\nThree. #Story",
      prompt: "Paper",
    };
    const out = validate(original, b, true);
    assert.equal(out.instagram, "A story.");
    assert.equal(out.linkedin, "Join us");
    assert.equal(out.x, "One.\n\nTwo.\n\nThree.");
    assert.equal(
      validate(original, cases[0], true).instagram,
      original.instagram,
    );
  }
});
test("warn on new numbers in captions but skip visual prompts", () => {
  assert.equal(
    checkNumbers(cases[30], "", {
      instagram: "12 firme. 7 au continuat.",
      prompt: "50 mm",
    }),
    false,
  );
  assert.equal(
    checkNumbers(cases[30], "", {
      instagram: "Program până la 14:00.",
      prompt: "",
    }),
    true,
  );
  assert.equal(
    checkNumbers(cases[30], "Până la 14:00", {
      instagram: "Program până la 14:00.",
      prompt: "",
    }),
    false,
  );
});
const fake = "gsk_000000000000000000000000";
const groq = () =>
  Response.json({
    model: models[1],
    usage: { total_tokens: 402 },
    choices: [{ message: { content: JSON.stringify(sample.posts) } }],
  });
async function mock(fn: typeof fetch, run: () => Promise<void>) {
  const prev = global.fetch;
  try {
    global.fetch = fn;
    await run();
  } finally {
    global.fetch = prev;
  }
}
test("global and per-visitor caps reset at UTC day boundary", () => {
  let ledger = reserve(undefined, "day1", "a");
  ledger = reserve(ledger, "day1", "a");
  ledger = reserve(ledger, "day1", "a");
  assert.throws(() => reserve(ledger, "day1", "a"), { code: "quota" });
  for (let n = 0; n < 17; n++) ledger = reserve(ledger, "day1", "user" + n);
  assert.throws(() => reserve(ledger, "day1", "new"), { code: "global" });
  assert.equal(reserve(ledger, "day2", "a").count, 1);
});
test("routing and pinning", () => {
  assert.equal(route(initial), models[1]);
  assert.equal(route({ ...initial, platforms: ["instagram"] }), models[0]);
  assert.equal(route({ ...initial, mode: modes[2] }), models[2]);
  assert.equal(route({ ...initial, mode: modes[3] }), models[0]);
  assert.equal(route({ ...initial, model: models[2] }), models[2]);
});
test("32 realistic paired briefs validate across three candidate requests", () => {
  assert.equal(cases.length, 32);
  for (const b of cases)
    for (const model of models) {
      assert.ok(briefSchema.safeParse(b).success);
      const cfg = completion(b, "", model);
      assert.ok(cfg.messages[0].content.includes(b.language));
      assert.equal(cfg.model, model);
      assert.equal(cfg.response_format.json_schema.strict, model !== models[2]);
    }
});
test("only requested channels, no unused visual tokens", () => {
  const brief = {
    ...initial,
    platforms: initial.platforms.slice(0, 1),
    image: false,
  };
  const small = completion(brief, "", models[0]);
  assert.deepEqual(small.response_format.json_schema.schema.required, [
    "instagram",
  ]);
  assert.ok(
    small.max_completion_tokens <
      completion(initial, "", models[0]).max_completion_tokens,
  );
});
test("reject malformed inputs", () => {
  for (const delta of [
    { topic: " " },
    { topic: "a".repeat(1501) },
    { model: "rogue" },
    { platforms: [] },
    { platforms: ["x", "x"] },
    { extra: true },
  ])
    assert.equal(
      briefSchema.safeParse({ ...initial, ...delta }).success,
      false,
    );
  assert.equal(
    visualSchema.safeParse({
      prompt: "hi",
      style: "Photorealistic",
      ratio: "2:1",
      mood: "Warm",
    }).success,
    false,
  );
});
test("thread and schema checks", () => {
  assert.equal(fitsThread("one\n\ntwo"), false);
  assert.equal(fitsThread("one\n\ntwo\n\n" + "x".repeat(281)), false);
  assert.throws(() => validate({ instagram: "Hi" }, initial));
  assert.deepEqual(validate(sample.posts, initial), sample.posts);
});
test("offline and TXT cover all platforms", () => {
  assert.deepEqual(demo(initial).posts, sample.posts);
  for (const p of networks)
    assert.ok(exported(sample).includes(sample.posts[p]!));
  assert.equal(demo({ ...initial, image: false }).photo, undefined);
});
test("public URLs only, fixed reader host, bounded source", async () => {
  for (const url of [
    "https://localhost",
    "file:///tmp",
    "https://127.0.0.1",
    "http://[::1]",
    "http://u:p@domain.com",
  ])
    assert.throws(() => articleLink(url));
  await mock(
    async (url) => {
      assert.equal(url, "https://r.jina.ai/https://example.com/");
      return new Response("abc".repeat(4000));
    },
    async () =>
      assert.equal(
        (await research({ ...initial, topic: "https://example.com" })).context
          .length,
        4200,
      ),
  );
});
test("search is optional, articles fail closed", async () => {
  await mock(
    async () => new Response("", { status: 403 }),
    async () => {
      assert.equal(
        (await research({ ...initial, web: true })).notice,
        "search",
      );
      await assert.rejects(
        research({ ...initial, topic: "https://example.com" }),
        { code: "article" },
      );
    },
  );
  await mock(
    async () =>
      new Response('<a class="result__snippet">hello <b>world</b></a>'),
    async () =>
      assert.equal(
        (await research({ ...initial, web: true })).context,
        "hello world",
      ),
  );
});
test("auth and organization limits never trigger retries", async () => {
  for (const status of [401, 429]) {
    let calls = 0;
    await mock(
      async () => {
        calls++;
        return new Response("private", {
          status,
          headers: { "retry-after": "77" },
        });
      },
      async () => {
        await assert.rejects(
          writePosts(initial, "", fake),
          (e: Issue) =>
            e.status === status && (status !== 429 || e.wait === 77),
        );
        assert.equal(calls, 1);
      },
    );
  }
});
test("model-local throttling and transient failures can switch once", async () => {
  for (const status of [429, 503]) {
    let calls = 0;
    await mock(
      async () =>
        ++calls === 1
          ? Response.json({ error: { scope: "model" } }, { status })
          : groq(),
      async () => {
        const r = await writePosts(initial, "", fake);
        assert.equal(calls, 2);
        assert.equal(r.tokens, 402);
      },
    );
  }
});
test("invalid draft can be recovered once and the returned model is attributed", async () => {
  const attempted: string[] = [];
  await mock(
    async (_, init) => {
      const { model } = JSON.parse(String(init?.body));
      attempted.push(model);
      return Response.json({
        model,
        usage: { total_tokens: 500 },
        choices: [
          {
            message: {
              content:
                attempted.length === 1 ? "{}" : JSON.stringify(sample.posts),
            },
          },
        ],
      });
    },
    async () => {
      const result = await writePosts(initial, "", fake);
      assert.deepEqual(attempted, [models[1], models[0]]);
      assert.equal(result.model, models[0]);
    },
  );
});
test("pinned models are never silently substituted", async () => {
  let count = 0;
  await mock(
    async () => {
      count++;
      return new Response("", { status: 503 });
    },
    async () => {
      await assert.rejects(
        writePosts({ ...initial, model: models[2] }, "", fake),
      );
      assert.equal(count, 1);
    },
  );
});
test("real JPEG processing and bad mime", async () => {
  assert.match(
    await jpeg(
      new Blob([new Uint8Array(readFileSync("public/coffee1.jpg"))], {
        type: "image/jpeg",
      }),
    ),
    /^data:image\/jpeg;base64,/,
  );
  await assert.rejects(jpeg(new Blob(["error"], { type: "text/html" })));
});
test("route quota, cookie, secret boundary and BYOK", async () => {
  process.env.GROQ_API_KEY = fake;
  process.env.ENABLE_FLUX = "false";
  const req = (data: unknown, headers: Record<string, string> = {}) =>
    new NextRequest("http://localhost/api/campaign", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(data),
    });
  assert.equal(
    (await POST(req(initial, { origin: "http://other.example" }))).status,
    400,
  );
  assert.equal((await POST(req({}))).status, 400);
  await mock(
    async () => groq(),
    async () => {
      for (let i = 1; i <= 3; i++) {
        const response = await POST(req(initial));
        const json = await response.json();
        assert.ok(!JSON.stringify(json).includes(fake));
        assert.equal(json.remaining, 3 - i);
        assert.deepEqual(json.warnings, ["disabled"]);
        const cookie = response.headers.get("set-cookie")!;
        assert.match(cookie, /HttpOnly/);
        assert.equal(
          (await (await GET(req(initial, { cookie }))).json()).remaining,
          3 - i,
        );
      }
      assert.equal((await POST(req(initial))).status, 429);
      assert.equal(
        (await POST(req(initial, { "x-groq-key": fake }))).status,
        200,
      );
    },
  );
});
