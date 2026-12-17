import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { readFileSync } from "node:fs";
import { cfModels, neurons } from "../lib/vision";
import { limit, allocate } from "../lib/vision-budget";
import { cfBody, generateImage } from "../lib/cloudflare";
import { validate } from "../lib/ai";
import { sample, initial } from "../lib/model";

test("published neuron estimates, worst axis rounding and hard ceiling", () => {
  assert.deepEqual(
    cfModels.map((m) => neurons(m, [1024, 1024])),
    [58, 105, 3750, 2844, 2370],
  );
  assert.equal(neurons(cfModels[1], [1280, 720]), 157);
  process.env.CF_DAILY_NEURONS = "9000";
  assert.equal(limit(), 8000);
  process.env.CF_DAILY_NEURONS = "100";
  assert.equal(limit(), 100);
  process.env.CF_DAILY_NEURONS = "1.5";
  assert.equal(limit(), 0);
  delete process.env.CF_DAILY_NEURONS;
});
test("shared budget cannot spill and counters persist across clients", () => {
  let s = allocate(undefined, "1", "user1", 3750, 8000);
  s = allocate(s, "1", "user2", 3750, 8000);
  assert.throws(() => allocate(s, "1", "user3", 780, 10000), {
    code: "visionLimit",
  });
  s = allocate(s, "1", "user3", 500, 8000);
  assert.throws(() => allocate(s, "1", "user3", 1, 8000), {
    code: "visionLimit",
  });
  let next = allocate(s, "2", "user1", 58, 8000);
  next = allocate(next, "2", "user1", 58, 8000);
  next = allocate(next, "2", "user1", 58, 8000);
  assert.throws(() => allocate(next, "2", "user1", 58, 8000), {
    code: "visionUser",
  });
  assert.equal(next.used, 174);
});
test("an active provider pause cannot reserve or spend more compute", () => {
  const record = allocate(undefined, "1", "user1", 58, 8000);
  assert.throws(
    () =>
      allocate(
        { ...record, resumeAt: Date.now() + 60000 },
        "1",
        "user2",
        58,
        8000,
      ),
    { code: "rate" },
  );
  assert.equal(
    allocate({ ...record, resumeAt: Date.now() - 1 }, "1", "user2", 58, 8000)
      .used,
    116,
  );
});
test("provider transport matches each schema", () => {
  const requests = cfModels.map((m) => cfBody(m, "scene", [512, 512]));
  assert.deepEqual(JSON.parse(String(requests[0])), {
    prompt: "scene",
    steps: 4,
  });
  assert.equal((requests[1] as FormData).get("steps"), null);
  assert.equal((requests[2] as FormData).get("steps"), "25");
  assert.equal(JSON.parse(String(requests[3])).num_steps, 25);
  assert.equal(JSON.parse(String(requests[4])).width, 512);
});
test("image transport handles encoded and binary images, no demo on outage", async () => {
  process.env.CLOUDFLARE_API_TOKEN = "test-only";
  process.env.CLOUDFLARE_ACCOUNT_ID = "a".repeat(32);
  const jpg = readFileSync("public/coffee2.jpg");
  const original = global.fetch;
  let calls = 0;
  try {
    global.fetch = async (url, options) => {
      assert.match(String(url), /^https:\/\/api.cloudflare.com\//);
      assert.equal(
        new Headers(options?.headers).get("authorization"),
        "Bearer test-only",
      );
      calls++;
      if (calls === 1)
        return Response.json({
          success: true,
          result: { image: jpg.toString("base64") },
        });
      if (calls === 2)
        return new Response(jpg, { headers: { "Content-Type": "image/jpeg" } });
      return new Response(null, { status: 503 });
    };
    for (const m of cfModels.slice(0, 2)) {
      const data = await generateImage(
        m,
        "Product photo",
        [512, 640],
        "fixture",
      );
      const info = await sharp(
        Buffer.from(data.split(",")[1], "base64"),
      ).metadata();
      assert.equal(info.height, 640);
      assert.equal(info.width, 512);
    }
    await assert.rejects(
      generateImage(cfModels[1], "scene", [512, 512], "fixture"),
      { code: "photo" },
    );
    await assert.rejects(
      generateImage(cfModels[1], "scene", [512, 512], "fixture"),
      { code: "visionUser" },
    );
    assert.equal(calls, 3);
  } finally {
    global.fetch = original;
  }
});
test("repair escaped X separators without changing copy", () => {
  const p = { ...sample.posts, x: "A\\n\\nB\\n\\nC" };
  assert.equal(validate(p, initial).x, "A\n\nB\n\nC");
});
