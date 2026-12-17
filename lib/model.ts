import { cfModels, displayNames } from "./vision";
import { z } from "zod";
export const networks = [
  "instagram",
  "facebook",
  "linkedin",
  "tiktok",
  "x",
] as const;
export const languages = [
  "Română",
  "English",
  "Français",
  "Deutsch",
  "Español",
] as const;
export const tones = ["casual", "professional", "bold", "educational"] as const;
export type Platform = (typeof networks)[number];
export const models = [
  "openai/gpt-oss-20b",
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
] as const;
export const modes = [
  "Nexus Auto",
  "Nexus Quality",
  "Nexus Creative",
  "Nexus Fast",
] as const;
export const names: Record<string, string> = {
  ...displayNames,
  "openai/gpt-oss-20b": "GPT-OSS 20B",
  "openai/gpt-oss-120b": "GPT-OSS 120B",
  "qwen/qwen3.8-27b": "Qwen 3.8 27B",
  "black-forest-labs/FLUX.1-schnell": "FLUX.1 Schnell",
  "Qwen/Qwen-Image": "Qwen Image",
};
export const imageModels = [
  ...cfModels,
  "black-forest-labs/FLUX.1-schnell",
  "Qwen/Qwen-Image",
] as const;
export const lengths = ["Short", "Standard", "Detailed"] as const;
export const defaults = {
  mode: modes[0],
  model: "Auto" as const,
  objective: "",
  strategy: "",
  length: lengths[1],
  vision: imageModels[0],
};
export const briefSchema = z
  .object({
    mode: z.enum(modes).default(defaults.mode),
    model: z.enum(["Auto", ...models]).default("Auto"),
    objective: z.string().max(180).default(""),
    strategy: z.string().max(180).default(""),
    length: z.enum(lengths).default("Standard"),
    vision: z.enum(imageModels).default(imageModels[0]),
    topic: z.string().trim().min(1).max(1500),
    language: z.enum(languages),
    tone: z.enum(tones),
    persona: z.string().trim().max(400),
    platforms: z
      .array(z.enum(networks))
      .min(1)
      .max(networks.length)
      .refine((a) => new Set(a).size === a.length),
    audience: z.string().trim().max(120).default(""),
    task: z
      .enum(["create", "adapt", "url", "refine", "regenerate"])
      .default("create"),
    instruction: z.string().trim().max(300).default(""),
    source: z.string().trim().max(3000).default(""),
    web: z.boolean(),
    image: z.boolean(),
  })
  .strict();
export type Brief = z.infer<typeof briefSchema>;
export type Model = (typeof models)[number];
export function route(b: Brief): Model {
  if (b.model !== "Auto") return b.model;
  if (b.mode === "Nexus Fast") return models[0];
  if (b.mode === "Nexus Quality") return models[1];
  if (b.mode === "Nexus Creative") return models[2];
  if (b.platforms.includes("x")) return models[1];
  if (b.task === "refine" && b.source.length < 600) return models[0];
  if (
    b.task === "url" ||
    b.platforms.length > 2 ||
    b.length === "Detailed" ||
    b.topic.length > 700 ||
    b.web
  )
    return models[1];
  if (b.language === "Română" && b.tone === "bold") return models[1];
  return models[0];
}
export type Posts = Partial<Record<Platform, string>> & { prompt: string };
export type Campaign = {
  brief: Brief;
  posts: Posts;
  photo?: string;
  id: string;
  date: number;
  star: boolean;
  mode: "demo" | "live" | "sample";
  name: string;
  notice?: string;
  model?: string;
  tokens?: number;
  byPlatform?: Partial<Record<Platform, string>>;
  visual?: Visual;
  imageModel?: string;
};
export const soda: Brief = {
  ...defaults,
  task: "create",
  instruction: "",
  source: "",
  audience: "",
  topic:
    "Lansăm Sola Blood Orange, o băutură carbogazoasă cu portocale roșii, fără zahăr adăugat. Gustul verii, într-o doză.",
  language: "Română",
  tone: "casual",
  persona: "",
  platforms: [...networks],
  image: true,
  web: false,
};
export const sodaPost: Campaign = {
  brief: soda,
  mode: "sample",
  date: 0,
  id: "sample",
  star: false,
  name: "Sola",
  photo: "/sola.jpg",
  posts: {
    facebook:
      "Cine aduce gheața? Noi venim cu Sola Blood Orange. Am pus gustul portocalelor roșii într-o doză, fără zahăr adăugat. Cu cine ai împărți-o?",
    tiktok:
      "Ascultă cum sună vara. Sola Blood Orange, direct de la rece. #Sola #BloodOrange",
    instagram:
      "Vara asta se aude pssst. 🍊\nSola Blood Orange a sosit. Portocale roșii, bule fine și zero zahăr adăugat.\n\n#Sola #BloodOrange #GustulVerii",
    linkedin:
      "Ce rămâne dintr-o băutură de vară dacă scoți zahărul adăugat?\n\nPentru Sola Blood Orange am mizat pe contrastul dintre gustul intens de portocală roșie și bulele fine.\n\nAstăzi o lansăm. Dacă ai pune pe masă o doză rece de Sola, cu ce ai servi-o?",
    x: "Se aude un pssst. Tocmai am deschis prima doză de Sola Blood Orange.\n\nÎnăuntru? Gust intens de portocale roșii, bule fine și zero zahăr adăugat.\n\nNoi o bem cu gheață și o felie de portocală. Tu cum ai încerca-o?",
    prompt:
      "A cold tangerine Sola soda can suspended among blood orange slices and a splash of water, warm summer sunlight, peach background, macro product photography.",
  },
};
export const initial: Brief = {
  ...soda,
  topic: "Launch of a new coffee shop in Bucharest",
  audience: "Young adults (18–35)",
};
export const sample: Campaign = {
  ...sodaPost,
  id: "cafe",
  brief: initial,
  name: "Nexus Social AI",
  photo: "/coffee1.jpg",
  posts: {
    instagram:
      "Un nou colț de cafea în inima Bucureștiului!\n\nVino să descoperi aromele noastre speciale, de la espresso intens la latte cremos. Pe tine ce te scoate din casă dimineața?\n\n#BucharestCoffee #CafeaDeSpecialitate",
    facebook:
      "Dacă treci prin centrul Bucureștiului, avem o veste bună. Tocmai am deschis ușile cafenelei noastre. Cu cine ai împărți o masă la fereastră?",
    linkedin:
      "Ce face o cafenea să devină locul în care te întorci?\n\nAstăzi deschidem o cafenea în București și ne punem întrebarea asta înainte de primul espresso. Pe lângă gust, contează ritmul fiecărei vizite. Unii oameni au două minute. Alții vor să rămână o oră.\n\nCe te face să revii într-un loc nou?",
    tiktok:
      "Prima cafea în noul nostru colț din București. Tu cum o bei? #București #Cafea",
    x: "București, am pus cafeaua la făcut. Azi deschidem.\n\nPentru drum, un espresso scurt. Pentru o dimineață fără grabă, un latte la fereastră.\n\nCare e prima cafea pe care ai comanda-o la noi?",
    prompt:
      "Modern coffee shop interior, warm lighting, minimal design, cozy atmosphere, detailed latte art on an oak table.",
  },
};
export const ratios = {
  "1:1": [1024, 1024],
  "4:5": [832, 1040],
  "16:9": [1280, 720],
  "9:16": [720, 1280],
} as const;
export const styles = [
  "Photorealistic",
  "Editorial",
  "Illustration",
  "Minimalist",
  "3D render",
] as const;
export const moods = ["Warm", "Cool", "Dramatic", "Serene", "Playful"] as const;
export const visualSchema = z
  .object({
    vision: z.enum(imageModels).default(imageModels[0]),
    prompt: z.string().trim().min(1).max(900),
    ratio: z.enum(["1:1", "4:5", "16:9", "9:16"]),
    style: z.enum(styles),
    mood: z.enum(moods),
  })
  .strict();
export type Visual = z.infer<typeof visualSchema>;
export function exported(c: Campaign) {
  return (
    c.brief.platforms
      .map((p) => "=== " + p.toUpperCase() + " ===\n" + c.posts[p])
      .join("\n\n") +
    (c.posts.prompt ? "\n\n=== FLUX ===\n" + c.posts.prompt : "")
  );
}
export const splitThread = (value: string) =>
  value
    .trim()
    .split(/\n\s*\n/)
    .map((s) => s.trim());
export const fitsThread = (value: string) => {
  const a = splitThread(value);
  return (
    a.length >= 3 &&
    a.length <= 5 &&
    a.every((s) => s.length > 0 && [...s].length <= 280)
  );
};
