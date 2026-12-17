import type { Metadata } from "next";
export const root =
  process.env.SITE_URL ||
  "https://" +
    (process.env.VERCEL_PROJECT_PRODUCTION_URL || "nexus-social-ai.vercel.app");
export const details = {
  about: {
    name: "About Nexus Social AI",
    intro:
      "A portfolio project for people who write and design social campaigns.",
    items: [
      [
        "From brief to draft",
        "Nexus turns one topic, draft or public article into editable posts. Preview each channel, change a sentence, regenerate one version or export the whole campaign.",
      ],
      [
        "Built for review",
        "The workspace includes a brand voice profile, an AI caption generator and an image studio. You decide what to publish. Nexus has no connection to your social accounts.",
      ],
      [
        "Who builds the models?",
        "Nexus provides the interface, platform instructions, routing, validation and editing workflow. Independent providers develop and host the AI models.",
      ],
    ],
  },
  privacy: {
    name: "Privacy Policy",
    intro: "What happens to your content when you use this website.",
    items: [
      [
        "In this browser",
        "The studio saves generated drafts, edits and images in IndexedDB. It stores your brand profile, interface language and appearance in local storage. Delete versions in Content History or clear site data to remove everything. Anyone with access to this browser profile may see it.",
      ],
      [
        "When you generate",
        "Live requests send the brief, selected settings and relevant source text to this server and Groq. Article links go to Jina Reader. Optional search sends up to 240 characters of the topic to DuckDuckGo. Enabled image generation sends the visual prompt to Cloudflare Workers AI or, when explicitly enabled, Hugging Face and its inference provider. Uploaded images stay in your browser. Avoid private information and URLs containing secrets.",
      ],
      [
        "Credentials and hosting",
        "An optional personal Groq key stays in tab memory until cleared or reloaded. Requests send it over HTTPS to the backend for Groq use. It is not saved with campaigns. Vercel processes network metadata such as IP addresses and browser details to serve and protect the site. Providers may process or retain information under their own policies. Vercel’s Hobby terms allow certain content to be used for model training. Use public or fictional material.",
      ],
      [
        "Limits and logs",
        "Each signed, HTTP-only usage cookie lasts up to 24 hours. Shared AI requests use a daily keyed digest of the network address for abuse prevention. A private Vercel Blob stores counts and digests, replaced on the next active UTC day. No prompts are written to this counter. The app has no advertising trackers. Demo generation runs in your browser.",
      ],
    ],
  },
  terms: {
    name: "Terms of Use",
    intro: "This is a personal, non-commercial portfolio demonstration.",
    items: [
      [
        "Permitted use",
        "Use the service for lawful evaluation and personal experimentation. Only provide material you are entitled to use. Respect provider terms and third-party rights.",
      ],
      [
        "Responsible access",
        "Do not submit secrets in prompts, impersonate others, automate abusive traffic or attempt to evade quotas. Only use your own authorized API credentials. Your provider plan governs usage of your key.",
      ],
      [
        "Before sharing",
        "Review drafts for accuracy, safety, attribution and rights before publishing. Generated content can be inaccurate or similar to existing work. You control what you save and share.",
      ],
      [
        "Availability",
        "Generation depends on external providers, quotas and configuration. Results and continuous availability are not guaranteed. Export anything you need to keep.",
      ],
    ],
  },
  models: {
    name: "Models & providers",
    intro:
      "Nexus modes are routing presets. The underlying models are made by third parties.",
    items: [
      [
        "Text via Groq",
        "Nexus Fast selects OpenAI GPT-OSS 20B. Quality selects GPT-OSS 120B. Creative selects Alibaba Qwen 3.8 27B, a preview model. Auto considers task, language and complexity. A manual selection pins the model. The model returned with each generation is shown in the editor. Outputs can contain errors even when the format is valid.",
      ],
      [
        "Nexus Vision",
        "Cloudflare Workers AI can run FLUX.1 Schnell, FLUX.2 and Leonardo models depending on account availability. The optional Hugging Face integration supports Black Forest Labs FLUX.1 Schnell and Alibaba Qwen Image. It is off unless configured by the operator. Local previews use pre-made photos and filters. They cannot render a custom scene from a prompt.",
      ],
      [
        "Sources and previews",
        "Article extraction uses Jina Reader. Optional DuckDuckGo search can add public snippets. Check source facts yourself. Platform previews are illustrative and are independent of Instagram, Facebook, LinkedIn, TikTok and X.",
      ],
    ],
  },
  limits: {
    name: "Usage limits",
    intro:
      "The demo works without AI credentials. Live access depends on provider availability.",
    items: [
      [
        "Shared generation",
        "When enabled, the shared server allows up to three text requests per browser or network and 20 in total per UTC day. Images have a separate three-request allowance per browser or network, a 40-request global backstop and a budget of at most 8,000 estimated Cloudflare neurons per UTC day. Image costs vary by model and dimensions. Attempts may count even when the provider fails. The usage display reflects known browser and server limits. Provider quotas can run out sooner.",
      ],
      [
        "Personal access",
        "A personal Groq key uses its own provider allowance for text. Rate limits still apply. The service never upgrades your provider plan. Use a free account with billing disabled if you want to avoid costs.",
      ],
      [
        "Demo mode",
        "Examples, local text templates, editing, uploads and exports use no model tokens. Demo cannot read URLs, perform research or generate original images. A live error gives you the option to try demo mode.",
      ],
      [
        "Storage",
        "Versions live in this browser only. History does not synchronize between devices and can disappear if storage is cleared or evicted.",
      ],
    ],
  },
};
export function meta(
  path: string,
  title: string,
  description: string,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: root + path },
    openGraph: {
      type: "website",
      siteName: "Nexus Social AI",
      title,
      description,
      url: root + path,
      images: [
        {
          url: root + "/share.jpg",
          width: 1200,
          height: 630,
          alt: "Nexus Social AI content studio",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [root + "/share.jpg"],
    },
  };
}
