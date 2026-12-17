# Nexus Social AI

A multilingual workspace for drafting social campaigns, editing platform-specific posts and creating visual assets. Built as a personal portfolio project.

[Website](https://nexus-social-ai.vercel.app) · [Open the studio](https://nexus-social-ai.vercel.app/studio) · [Original Streamlit app](https://aisocialmedia.streamlit.app/) · [Measured results](docs/results.md) · [Evaluation protocol](benchmark/README.md)

![Nexus Social AI campaign example](public/share.jpg)

## What you can do

- Turn an idea, existing draft or public article into separate Instagram, Facebook, LinkedIn, TikTok and X posts. Choose only the channels you need.
- Define brand voice, audience, tone, objective and strategy. Write in Romanian, English, French, German or Spanish with an English or Romanian interface.
- Edit drafts alongside the platform previews. Regenerate one channel, refine a passage, copy text and download TXT or JPEG files. Publishing stays in your hands.
- Compose a visual prompt, choose an aspect ratio and mood, upload a local photo or explore the bundled example photos. A disabled provider never silently bills a different one.
- Revisit versions and favorites on the current device. Browser data is not synchronized to an account.

## Run locally

Use Node.js 24 or 26 and npm. The interface and demo work without service credentials.

```sh
git clone --branch feature/nexus-web https://github.com/DenisStefan330/ai-social-media-hub.git
cd ai-social-media-hub
npm ci
npm run dev
```

Open [localhost:3000/studio](http://localhost:3000/studio). Copy `.env.example` to `.env.local` for optional live access and restart the server. Never put tokens in a browser bundle, public environment variable or commit.

| Server setting                         | Use                                                                                                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GROQ_API_KEY                           | Existing Groq key for shared text generation. Leave empty for the local demo or a session-only personal key.                                                  |
| CLOUDFLARE_ACCOUNT_ID                  | Cloudflare account identifier for Workers AI. Keep it on the server.                                                                                          |
| CLOUDFLARE_API_TOKEN                   | Workers AI token scoped to one account. Configure only in Vercel Production as Sensitive.                                                                     |
| CF_DAILY_NEURONS                       | Integer from 0 to 8,000. Defaults to 8,000. Zero disables new image reservations.                                                                             |
| HUGGINGFACE_API_KEY                    | Existing Hugging Face inference credential. A token alone does not enable image requests.                                                                     |
| ENABLE_FLUX                            | Defaults to false. Only use true if inference is authorized and available within your approved budget. Gates the two Hugging Face options.                    |
| BLOB_READ_WRITE_TOKEN or BLOB_STORE_ID | Private Vercel Blob connection for cross-instance budgets. Vercel can supply this automatically. A shared key is disabled on Vercel without the budget store. |
| SITE_URL                               | Optional HTTPS production origin without a trailing slash. Defaults to the Vercel production URL.                                                             |
| GOOGLE_SITE_VERIFICATION               | Optional content of the Search Console HTML verification tag. Redeploy after setting it.                                                                      |

## Architecture

Next.js App Router serves static public pages and a React workspace. TypeScript, Tailwind CSS, an adapted shadcn/ui button, Radix primitives, Motion, Inter and Lucide provide the UI. The studio persists content in IndexedDB and preferences in local storage. Demo processing uses templates and local image transformations, without an AI service.

`POST /api/campaign` validates a bounded request with Zod. A public URL is sent to Jina Reader. Optional topic research uses DuckDuckGo snippets. Search failure is disclosed. Unreadable articles stop generation. The source is bounded, treated as untrusted text and separated from model instructions. Do not submit confidential briefs or URLs.

The Groq adapter requests a single JSON object with only the requested fields. The server validates required fields, length and thread structure. Manual overrides are pinned. In automatic selection, a transient server error, invalid output, absent model or explicitly model-scoped throttle permits one alternative. An ambiguous or organization-wide 429 stops generation and passes Retry-After to the UI. A 90-second browser-memory cache covers identical plain briefs. Explicit rewrites bypass this cache.

| Preset         | Selection policy                                                                                              |
| -------------- | ------------------------------------------------------------------------------------------------------------- |
| Nexus Auto     | Complexity, input size, channel count, language and task type                                                 |
| Nexus Fast     | OpenAI GPT-OSS 20B on Groq                                                                                    |
| Nexus Quality  | OpenAI GPT-OSS 120B on Groq                                                                                   |
| Nexus Creative | Alibaba Qwen 3.8 27B on Groq, currently preview                                                               |
| Nexus Vision   | Cloudflare Workers AI with Fast, Quality and a manual model selector. Hugging Face stays disabled by default. |

These are workflow presets. The UI shows the model returned by Groq. The Auto preset routes X threads and complex work to GPT-OSS 120B based on [format reliability](docs/results.md). Fast uses the lowest measured median latency. Review facts, quantities and claims before sharing. See [provider notes](docs/providers.md).

## Deployment and limits

The Vercel Hobby project tracks `feature/nexus-web`. The original `main` branch, Streamlit entry point and configuration remain available. No database or local inference process is required on a developer machine. Public routes are pre-rendered. The API runs on Vercel with a 90-second function limit.

- Keep this deployment personal and non-commercial under the [Hobby terms](https://vercel.com/legal/terms). Use only unbilled free-tier accounts. No payment or quota upgrade is automated.
- Requests using shared keys reserve a daily admission before provider work, including failed attempts. Text has a limit of three per browser or network and 20 across the deployment per UTC day. Images use an independent allowance of three per browser or network and at most 40 site-wide per UTC day. An image must also fit the remaining estimated compute budget. A campaign with a visual can use both allowances. A separate burst check limits requests per warm instance. A signed HttpOnly cookie supplements network accounting.
- Each private budget object stores daily keyed address digests and counters. Conditional writes prevent simultaneous requests from spending the same allowance. On storage failure, shared requests fail closed. Local development uses a single-process counter. Personal text keys are subject to their own provider limits.
- Avoid enabling paid inference for an unrestricted public site. The service cannot determine billing settings from a token. Free plan availability and limits can change.
- Configure production secrets in Vercel, never in the repository. Push reviewed changes to the deployment branch. Check the build and smoke-test the public pages before sharing. To recover the previous web version, promote a prior successful deployment in Vercel.
- For Search Console, create a URL-prefix property for the public origin, set the verification value above, redeploy, verify ownership and submit `/sitemap.xml`. The workspace and API are excluded from the sitemap. Indexing is controlled by search engines.

## Image deployment

1. Use Workers Free with no billing upgrade. In Cloudflare, open Workers AI → REST API → Create a Workers AI API Token. Keep the two Workers AI permissions in the official template and restrict **Account Resources** to the intended account. No DNS, account administration or Workers Scripts permissions are required.
2. In Vercel, connect a private Blob store. Save the two Cloudflare settings as Sensitive production values. Redeploy. Leave Hugging Face off. Rotate any credentials that have appeared in chat, logs or source control.
3. Check `GET /api/campaign` for availability and remaining local reservations. Make one request in Image Studio and verify the JPEG and attribution. A successful response verifies access for that model. The server never upgrades a plan or purchases credits. Keep the account on Free and monitor the Cloudflare dashboard for other workloads.
4. To pause images, set `CF_DAILY_NEURONS=0` and redeploy. Remove the Cloudflare token and redeploy to return to a sample-only gallery.

## Verification

```sh
npm run check
npm test
npm run build
npm run benchmark
```

For browser checks start a server on port 3210 with `npm run dev -- -p 3210` and run `npm run e2e` with Chrome installed. Set TEST_URL to check another deployment. Browser tests exercise the demo, responsive navigation and an automated axe scan. Node tests use provider fixtures and real validation, rate and image conversion code. Neither suite establishes real model quality.

The legacy Python app is preserved for recovery and benchmark comparison. Its README referenced Gemini, but the code at `f8d9395` used Groq and Hugging Face. The web version replaces session-only quotas and unused history with persistent controls. It retains the original four tones and adds two platforms.
