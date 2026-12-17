# Bilingual quality evaluation

The suite defines 16 paired briefs in Romanian and English, 32 scenarios in all. Each goes to four arms. The historical arm imports the actual system prompt from app.py and the original first-choice GPT-OSS 20B configuration. The other arms test the new prompt on GPT-OSS 20B, GPT-OSS 120B and Qwen 3.8 27B. Use the same three common channels, image prompt and fixed source facts in all arms. No live search or image generation is used.

Run `npm run benchmark` for a dry run. With a free Groq key in .env.local, `npm run benchmark -- --live` performs up to 128 metered requests, one at a time, pausing nine seconds between requests. A non-success response stops the run. Honor the provider's retry time and rerun to resume. Results, tokens, latency and schema validity go to the ignored results.jsonl. Keep these records private.

## Scoring

Shuffle within each case and hide model identity. Have two bilingual reviewers independently score naturalness, originality, creativity, relevance, Romanian idiom and diacritics (Romanian only), factual accuracy, adherence and platform fit from 1 to 5. A 1 is unusable, a 3 needs editing and a 5 is publication-ready. Verify all numbers against the scenario. An invented claim or invalid format disqualifies a draft. Record disagreements and review any difference of two points or more.

Compare matched valid cases by language. Report valid count, hallucinations, median reviewer scores per metric, p50 and p95 elapsed milliseconds and input, output and total tokens. Prefer the least resource-intensive model within the same quality range, retaining a more expensive route only for a consistent measured advantage.

## Evidence status

Prompt construction and validation are tested locally. No live quality ranking is claimed here. A dry run and fixture tests cannot measure naturalness, factual reliability, throughput or token consumption.
