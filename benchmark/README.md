# Bilingual quality evaluation

[Recorded results](../docs/results.md) · [Per-case measurements](metrics.csv)

## Text

The suite defines 16 paired briefs in Romanian and English, 32 scenarios in all. Each goes to four configurations. The historical arm imports the actual system prompt from app.py and the original first-choice GPT-OSS 20B settings. The other arms test the new prompt on GPT-OSS 20B, GPT-OSS 120B and Qwen 3.8 27B. All receive the same three common channels, image prompt requirement and fixed source facts. Web search and image generation are off.

Run `npm run benchmark` for a dry run. A local operator can use a separate authorized Groq key in .env.local with `npm run benchmark -- --live`. Budget for up to 128 requests across models and check the organization’s remaining quotas first. The runner sends one request at a time, waiting at least 16 seconds after successful requests. It records HTTP 400 as a rejected case and pauses for other non-success responses. Respect Retry-After before resuming. Never copy production secrets into a local file.

The normal run appends timings, provider usage, raw text and validity to the ignored benchmark/results.jsonl and skips completed pairs. Keep that file private. Use `npm run score -- benchmark/results.jsonl` for summary statistics. An optional second path such as `benchmark/metrics.csv` writes a sanitized per-case export. A new run uses the **current** production prompt and validator. Prompt updates, sampling, provider load and service revisions can all change the results.

## Indicators

A valid response must contain each requested platform, a bounded image prompt and a three-to-five-part X thread within the per-post limit. The current validator normalizes escaped newline characters. The scorer excludes the later hashtag cleanup from the historical comparison. It also checks for distinct opening words across platforms, Romanian diacritics, obvious new numbers and a few topic-specific expressions in every post. These are review aids. A number may be a list marker and an accurate paraphrase can fail a keyword check. Always review the source text before assessing factual accuracy.

For an independent editorial study, shuffle versions within each case and hide model identity. Ask two bilingual reviewers to score naturalness, originality, creativity, relevance, Romanian idiom and diacritics, factual accuracy, adherence and platform fit from 1 to 5. A 1 is unusable, a 3 needs editing and a 5 is publication-ready. Disqualify invented claims. Resolve differences of two points or more. No such panel score is included in this release.

## Images

The separate server-only `images.ts` harness sends one identical composition to each configured Cloudflare model. It uses a 512 × 512 export and the same adapter, timeout, global counter and compute reservation as the website. The operator allowance is five calls for this opt-in evaluation only. The public website uses three. It stops on a throttle, budget failure or credential error and saves images in a private store for inspection. No public API exposes the runner.

The normal build never evaluates images. Run this only as a one-off unpromoted Vercel build with the benchmark folder included, the existing production environment and the build-only flag `NEXUS_IMAGE_EVALUATION=one-time`. Run `npx tsx benchmark/images.ts` before the normal build. Confirm adequate free quota first. Never persist the flag as a project setting.
