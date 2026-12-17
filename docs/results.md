# Model evaluation · 17 December 2026

[Case definitions](../benchmark/cases.ts) · [Per-case data](../benchmark/metrics.csv) · [Method](../benchmark/README.md)

## Groq

The server-side evaluation used 16 Romanian and 16 English briefs, including a product beta, a delivery delay, a book club, a local event and an article with a small sample. Each requested Instagram, LinkedIn, an X thread and an English visual prompt. Each configuration received the same source facts. The baseline uses the original Streamlit system prompt and first-choice model. It excludes the old fallback cascade. We disabled model substitution in every arm. One run per case measures the whole prompt and model configuration together.

| Configuration   | Replies / attempted | Valid at capture | Valid after newline repair | Median ms | P95 ms | Median input | Median output | Median total |
| --------------- | ------------------- | ---------------- | -------------------------- | --------- | ------ | ------------ | ------------- | ------------ |
| Streamlit · 20B | 19/32               | 13               | 13                         | 1440      | 2764   | 590          | 1160          | 1753         |
| Nexus · 20B     | 32/32               | 23               | 24                         | 565       | 828    | 510          | 335           | 886          |
| Nexus · 120B    | 32/32               | 32               | 32                         | 1303      | 1819   | 510          | 489           | 1020         |
| Nexus · Qwen    | 32/32               | 29               | 29                         | 1722      | 3177   | 408          | 380           | 802          |

Thirteen baseline requests returned HTTP 400. We counted them as failures without assigning a cause or imputing latency or token counts. A format pass requires all three posts, the prompt and a valid X thread. The old interface could still show loosely formatted text. Time is wall-clock for a successful model call, including transfer and excluding cooldowns. Percentiles use nearest ranks. Token medians use Groq usage and are calculated separately. Totals can include internal reasoning. A rate-limited Qwen run was paused and resumed with slower pacing.

On the 19 matched briefs with a reply from all four arms, median tokens were 1753, 889, 1035, 804 and median response times were 1440, 598, 1316, 1722 ms, respectively, in table order.

### Writing checks

| Configuration   | All topic markers | Three different openings | At most one pictograph per channel | New numeric details to review | Romanian diacritics on all channels |
| --------------- | ----------------- | ------------------------ | ---------------------------------- | ----------------------------- | ----------------------------------- |
| Streamlit · 20B | 14/19             | 16/19                    | 7/19                               | 19/19                         | 11/11                               |
| Nexus · 20B     | 28/32             | 25/32                    | 31/32                              | 8/32                          | 16/16                               |
| Nexus · 120B    | 25/32             | 32/32                    | 30/32                              | 13/32                         | 16/16                               |
| Nexus · Qwen    | 24/32             | 31/32                    | 32/32                              | 7/32                          | 16/16                               |

These counts use returned drafts before any cleanup. Topic markers are short expressions chosen per scenario. The opening check compares the first four normalized words. Distinct wording only measures variation within a campaign. The number check flags new digits, including possible numbering artifacts. It misses claims written in words. Diacritics alone cannot establish grammatical correctness.

### Editorial review

This is a qualitative review of selected outputs by the coding assistant. There were no independent reviewers or numerical ratings. The first four comparisons used shuffled versions with hidden labels. Later checks examined the original output by model.

- **Naturalness and Romanian usage.** In case 1 the baseline invented a duration, coffee and an instructor. The new 20B draft switched between formal and informal address. The 120B tactile opening had an awkward repetition about hands and fingers. Qwen made the logistics and call to action easy to follow but produced a gender agreement error in case 9.
- **Originality, creativity and relevance.** On the English pottery brief (2) the legacy draft leaned on generic magic and screen directions. All three newer systems used physical details, sometimes inventing equipment. On the shared log (7–8), Qwen used three short actions as a hook and preserved uncertainty. The 120B version had a vivid notebook scene but implied a smaller backlog without evidence.
- **Instruction following and platform fit.** Qwen expressed the oat milk offer clearly in case 15. The 120B caption repeated a writing instruction. In case 20 the baseline invented a tracking dashboard and Qwen stated a refund policy the brief never supplied. The 20B draft omitted the apology. The 120B draft included one but inferred a delivery date. The legacy Instagram format often included production notes. The new 120B setup delivered the most consistent X structure in this comparison.
- **Source fidelity.** The 120B outputs in 31–32 introduced working hours missing from the source. The 20B model speculated about the companies' industries. In case 31 Qwen characterized the other five companies as failures even though ending a trial does not establish failure. It also used a plural verb with a singular subject. Format validation does not establish truth.
- **Post-test changes.** In cases 29–30 the original 120B output failed both no-hashtag requests. The release adds deterministic hashtag cleanup for explicit English and Romanian exclusions, a warning about unfamiliar numbers and stricter instructions about omissions and evidence. Regression tests exercise cleanup and warnings. These changes have not been rebenchmarked on live models.

### Routing decision

Use 120B for complex requests, articles, three or more platforms and X threads because the measured structured output was reliable. Use 20B for simple work because its median response was the quickest. The single-channel use case is an extrapolation from this multi-channel suite. Qwen remains available for creative work with a manual override. Its short hooks and token use are promising, while its throttling and occasional language mistakes warrant review. All modes require editorial oversight.

## Cloudflare Workers AI

We sent [one fixed prompt](../benchmark/images.ts) to each model. It called for a teal cup with white rosetta latte art, one yellow origami crane to its left, rain on glass and warm blurred lights outdoors. All five returned a usable JPEG. Timings include the quota reservation, inference, network transfer and JPEG processing. The Neuron figures are conservative reservations based on [published rates](https://developers.cloudflare.com/workers-ai/platform/pricing/). Actual account metering is available in Cloudflare.

| Model                 | Elapsed ms | Test reservation | 1024 square reservation | Visual review                                                                                                               |
| --------------------- | ---------- | ---------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| FLUX.1 Schnell        | 2430       | 58               | 58                      | Convincing ceramic and street view, but two overlapping paper forms.                                                        |
| FLUX.2 Klein 4B       | 1837       | 27               | 105                     | One clean yellow fold, distinct rain droplets, natural side light and strong separation. The latte pattern was approximate. |
| FLUX.2 Dev            | 7350       | 938              | 3750                    | Detailed wood grain and rich contrast. Less convincing handle and an intricate foam pattern.                                |
| Leonardo Lucid Origin | 2214       | 936              | 2844                    | A clear folded bird and restrained focus. The paper was orange.                                                             |
| Leonardo Phoenix 1.0  | 3142       | 780              | 2370                    | Strong cup color and rosetta. The wet sill was distracting and the bird shape less distinct.                                |

**Fast** keeps Schnell for efficient native-square generation. **Quality** uses Klein 4B for its composition, detail, prompt adherence and modest compute at normal studio sizes. Klein finished first in this single trial. The other three models stay available manually. The results describe one scene per model without a controlled seed. They cannot establish a universal speed or quality ranking. The test exported at 512 × 512. Schnell generated its native square first. Other ratios use model dimensions where supported and a final center crop. The five tests reserved 2,739 Neurons in total.
