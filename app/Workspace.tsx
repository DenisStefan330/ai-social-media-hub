"use client";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { get, set } from "idb-keyval";
import { motion, MotionConfig } from "motion/react";
import {
  House,
  PencilLine,
  Image as ImageIcon,
  Layers,
  History,
  Settings,
  PanelLeft,
  Menu,
  ChevronDown,
  Sun,
  Moon,
  Crown,
  ArrowRight,
  Plus,
  ChevronRight,
  Sparkles,
  Globe2,
  Link2,
  AudioLines,
  Download,
  Copy,
  RotateCcw,
  WandSparkles,
  Upload,
  Star,
  Trash2,
  X,
  List,
  Hash,
  WrapText,
  Undo2,
  Scan,
  Palette,
  Cpu,
  SlidersHorizontal,
  KeyRound,
  AlertCircle,
  LoaderCircle,
  FileText,
  Save,
} from "lucide-react";
import { Tool, Modal, Choice, Toggle, Social, Post, labels } from "./ui";
import { cfModels, isCF, neurons } from "@/lib/vision";
import { messages } from "./content";
import { Button } from "@/components/ui/button";
import {
  route,
  initial,
  sample,
  sodaPost,
  networks,
  models,
  modes,
  names,
  tones,
  languages,
  lengths,
  imageModels,
  styles,
  moods,
  ratios,
  exported,
  fitsThread,
  type Brief,
  type Campaign,
  type Platform,
  type Visual,
  type Posts,
} from "@/lib/model";
import { demo } from "@/lib/demo";
import { download, exportText, renderJpeg } from "@/lib/client";

const pages = [
  "overview",
  "content",
  "images",
  "brand",
  "history",
  "settings",
] as const;
type Page = (typeof pages)[number];
const icons = [House, PencilLine, ImageIcon, Layers, History, Settings];
const blank = { name: "", audience: "", persona: "", tone: initial.tone };
const photos = [0, 1, 2, 3].map((i) => "/coffee" + i + ".jpg");
const config: Visual = {
  prompt: sample.posts.prompt,
  style: "Photorealistic",
  mood: "Warm",
  ratio: "1:1",
  vision: imageModels[0],
};
const empty = (brief: Brief): Campaign => ({
  ...sample,
  id: "new",
  name: "Nexus Social AI",
  photo: undefined,
  brief,
  posts: { prompt: "" },
});
const uid = () => crypto.randomUUID();
const version = "nexus-v3";
type Result = {
  posts: Posts;
  photo?: string;
  model?: string;
  imageModel?: string;
  tokens?: number;
  warnings?: string[];
  remaining?: number;
};
function Field({
  label,
  value,
  onChange,
  placeholder = "",
  max = 180,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  max?: number;
}) {
  return (
    <label className="field">
      {label}
      <input
        maxLength={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}
export default function App() {
  const [page, setPage] = useState<Page>("overview"),
    [collapsed, collapse] = useState(false),
    [drawer, showDrawer] = useState(false);
  const [ro, setRo] = useState(false),
    [dark, setDark] = useState(true);
  const t = (a: string, b: string) => (ro ? a : b);
  const msg = messages(t);
  const [status, state] = useState({
      live: false,
      flux: false,
      remaining: 3,
      cloudflare: false,
      hf: false,
      imageRemaining: 0,
      neuronsLeft: 0,
    }),
    [manualDemo, forceDemo] = useState(false),
    [key, apiKey] = useState(""),
    [draftKey, typeKey] = useState("");
  const offline = manualDemo || !(status.live || key);
  const [brand, saveBrand] = useState(blank),
    [identity, editBrand] = useState(blank);
  const [b, brief] = useState<Brief>(initial),
    [c, campaign] = useState(sample),
    [p, platform] = useState<Platform>("instagram");
  const patch = (part: Partial<Brief>) =>
    brief((prev) => ({ ...prev, ...part }));
  const [editing, edit] = useState(false),
    [refining, refine] = useState(false),
    [instruction, instruct] = useState(""),
    [choose, select] = useState(false);
  const [library, history] = useState<Campaign[]>([]),
    [query, search] = useState(""),
    [favs, favorites] = useState(false),
    [deleting, confirm] = useState("");
  const [busy, working] = useState(""),
    [toast, notify] = useState(""),
    [error, fail] = useState(""),
    [info, note] = useState(""),
    [elapsed, time] = useState(0),
    [textWait, setTextWait] = useState(0),
    [visionWait, setVisionWait] = useState(0);
  const until = page === "images" ? visionWait : textWait;
  const [visual, vision] = useState(config),
    [gallery, images] = useState(photos),
    [sampleImages, samples] = useState(true),
    [zoom, expand] = useState(""),
    [attachment, attach] = useState("");
  const [galleryModel, setGalleryModel] = useState(""),
    [attachmentModel, identify] = useState("");
  const options = imageModels.filter((x) =>
    isCF(x) ? status.cloudflare : status.hf,
  );
  const choices = options.length ? options : [cfModels[0], cfModels[1]];
  const [undo, remember] = useState(""),
    [ready, readyState] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null),
    file = useRef<HTMLInputElement>(null);
  const retry = useRef<() => void>(() => {}),
    cached = useRef<{ request: string; result: Result; at: number } | null>(
      null,
    );
  const headings = [
    t("Prezentare", "Overview"),
    "Content Studio",
    "Image Studio",
    t("Vocea brandului", "Brand Voice"),
    t("Istoric", "Content History"),
    t("Setări", "Settings"),
  ];
  const toneNames = {
    casual: t("Prietenos", "Friendly & engaging"),
    professional: t("Profesional", "Professional"),
    bold: t("Provocator", "Bold"),
    educational: t("Educațional", "Educational"),
  };
  const saveLocal = (k: string, v: string) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      notify(msg.storage);
    }
  };
  useEffect(() => {
    setDark(document.documentElement.dataset.theme !== "light");
    try {
      setRo(localStorage.getItem("locale") === "ro");
      const saved = JSON.parse(localStorage.getItem("brand") || "null");
      if (saved) {
        saveBrand(saved);
        editBrand(saved);
        patch({
          persona: saved.persona,
          audience: saved.audience,
          tone: saved.tone,
        });
      }
      collapse(localStorage.getItem("collapsed") === "true");
    } catch {}
    get<Campaign[]>(version)
      .then((rows) => {
        if (rows) history(rows);
      })
      .catch(() => notify(msg.storage))
      .finally(() => readyState(true));
    const check = () =>
      fetch("/api/campaign", { cache: "no-store" })
        .then((r) => r.json())
        .then((data) => {
          state(data);
          if (data.visionWait) setVisionWait(data.visionWait);
          if (data.hf && !data.cloudflare) {
            brief((prev) =>
              isCF(prev.vision)
                ? { ...prev, vision: "black-forest-labs/FLUX.1-schnell" }
                : prev,
            );
            vision((prev) =>
              isCF(prev.vision)
                ? { ...prev, vision: "black-forest-labs/FLUX.1-schnell" }
                : prev,
            );
          }
          if (data.error) notify(msg.budget);
        })
        .catch(() => {});
    check();
    window.addEventListener("focus", check);
    return () => window.removeEventListener("focus", check);
  }, []);
  useEffect(() => {
    document.documentElement.lang = ro ? "ro" : "en";
  }, [ro]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => notify(""), 3400);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    if (!busy) return;
    const start = Date.now();
    time(0);
    const timer = setInterval(
      () => time(Math.floor((Date.now() - start) / 1000)),
      500,
    );
    return () => clearInterval(timer);
  }, [busy]);
  useEffect(() => {
    if (!textWait && !visionWait) return;
    const timer = setInterval(() => {
      setTextWait((v) => Math.max(0, v - 1));
      setVisionWait((v) => Math.max(0, v - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [!!textWait, !!visionWait]);
  function theme() {
    const next = dark ? "light" : "dark";
    setDark(!dark);
    document.documentElement.dataset.theme = next;
    saveLocal("theme", next);
  }
  function persist(items: Campaign[]) {
    history(items);
    set(version, items).catch(() => notify(msg.storage));
  }
  function commit(item: Campaign) {
    campaign(item);
    if (ready && item.mode !== "sample")
      persist([item, ...library.filter((r) => r.id !== item.id)]);
  }
  function saveChanges(changes: Partial<Campaign>) {
    const updated = { ...c, ...changes };
    if (c.mode === "sample") {
      updated.id = uid();
      updated.mode = "demo";
      updated.date = Date.now();
    }
    commit(updated);
  }
  function go(next: Page) {
    if (busy) return;
    showDrawer(false);
    fail("");
    note("");
    setPage(next);
    window.scrollTo(0, 0);
  }
  function studio(item: Campaign, editor = true) {
    campaign(item);
    brief({ ...item.brief, mode: b.mode, model: b.model, vision: b.vision });
    platform(item.brief.platforms[0]);
    edit(editor);
    remember("");
    attach("");
    go("content");
  }
  function fresh() {
    const next = {
      ...initial,
      topic: "",
      persona: brand.persona,
      tone: brand.tone,
      audience: brand.audience,
      language: b.language,
      mode: b.mode,
      model: b.model,
      vision: b.vision,
    };
    studio(empty(next), false);
  }
  function open(item: Campaign) {
    if (item.visual) {
      setGalleryModel(item.model || "");
      vision({
        ...item.visual,
        vision: choices.includes(item.visual.vision)
          ? item.visual.vision
          : choices[0],
      });
      images([item.photo!]);
      samples(item.mode === "demo");
      go("images");
    } else studio(item);
  }
  function storeBrand() {
    editBrand(identity);
    saveBrand(identity);
    saveLocal("brand", JSON.stringify(identity));
    patch({
      persona: identity.persona,
      audience: identity.audience,
      tone: identity.tone,
    });
    notify(t("Voce salvată", "Brand voice saved"));
  }
  async function request(
    payload: Brief | { visual: Visual },
    cache = false,
  ): Promise<Result> {
    const id = JSON.stringify(payload);
    if (
      cache &&
      cached.current?.request === id &&
      Date.now() - cached.current.at < 90000
    ) {
      notify(t("Rezultat reutilizat", "Reused recent result"));
      return { ...cached.current.result, tokens: undefined };
    }
    const res = await fetch("/api/campaign", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(key && !("visual" in payload) ? { "x-groq-key": key } : {}),
      },
      body: id,
      signal: AbortSignal.timeout(85000),
    });
    const data = await res.json();
    if (data.visionWait) setVisionWait(data.visionWait);
    if (typeof data.imageRemaining === "number")
      state((prev) => ({
        ...prev,
        imageRemaining: data.imageRemaining,
        neuronsLeft: data.neuronsLeft,
      }));
    if (!res.ok) {
      if (!key && typeof data.remaining === "number")
        state((prev) => ({ ...prev, remaining: data.remaining }));
      const wait = Number(res.headers.get("Retry-After"));
      if (wait) ("visual" in payload ? setVisionWait : setTextWait)(wait);
      if (data.error === "quota") state((prev) => ({ ...prev, remaining: 0 }));
      throw Error(msg[data.error] || msg.provider);
    }
    if (!key && typeof data.remaining === "number")
      state((prev) => ({ ...prev, remaining: data.remaining }));
    if (cache && !data.warnings?.length)
      cached.current = { request: id, result: data, at: Date.now() };
    return data;
  }
  async function run(label: string, fn: () => Promise<void>) {
    if (busy) return;
    retry.current = () => run(label, fn);
    fail("");
    note("");
    working(label);
    try {
      await fn();
    } catch (err) {
      fail(
        err instanceof Error && Object.values(msg).includes(err.message)
          ? err.message
          : page === "images"
            ? msg.photo
            : msg.provider,
      );
    } finally {
      working("");
    }
  }
  function generate(task?: "refine" | "regenerate") {
    const base: Brief = task
      ? {
          ...c.brief,
          persona: [c.name === "Nexus Social AI" ? "" : c.name, c.brief.persona]
            .filter(Boolean)
            .join(" · ")
            .slice(0, 400),
          mode: b.mode,
          model: b.model,
          source: c.posts[p] || "",
          instruction: task === "refine" ? instruction : "",
          task,
          platforms: [p],
          image: false,
          web: false,
        }
      : {
          ...b,
          topic: b.topic.trim(),
          persona: [brand.name, b.persona]
            .filter(Boolean)
            .join(" · ")
            .slice(0, 400),
          image: b.image && !attachment,
        };
    if (!base.topic || !base.platforms.length) {
      notify(msg.input);
      return;
    }
    if (
      (base.task === "url" || /^https?:\/\//i.test(base.topic)) &&
      !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(base.topic)
    ) {
      notify(msg.url);
      return;
    }
    refine(false);
    run(
      offline
        ? t("Se pregătește exemplul", "Preparing demo")
        : names[route(base)],
      async () => {
        let res: Result;
        if (offline) {
          res = demo(base);
          if (task) {
            let text = base.source;
            if (task === "regenerate") {
              const alternate = demo({
                ...base,
                tone: base.tone === "educational" ? "casual" : "educational",
              }).posts[p]!;
              text =
                alternate === text
                  ? demo({ ...base, tone: "professional" }).posts[p]!
                  : alternate;
            } else
              text = text
                .split("\n\n")
                .map((v) =>
                  v
                    .split(/(?<=[.!?]) /)[0]
                    .split(" ")
                    .slice(0, 12)
                    .join(" "),
                )
                .join("\n\n");
            res.posts[p] = text;
          }
        } else
          res = await request(
            base,
            !task &&
              !base.web &&
              !/^https?:/i.test(base.topic) &&
              base.task === "create",
          );
        const id = uid();
        const generated: Campaign = {
          brief: task ? c.brief : b,
          mode: offline ? "demo" : "live",
          date: Date.now(),
          id,
          star: false,
          name: task ? c.name : brand.name || "Nexus Social AI",
          posts: task ? { ...c.posts, [p]: res.posts[p] } : res.posts,
          photo: task ? c.photo : attachment || res.photo,
          model: res.model,
          tokens: res.tokens,
          imageModel: task
            ? c.imageModel
            : attachment
              ? attachmentModel
              : res.imageModel,
          byPlatform: task
            ? { ...c.byPlatform, [p]: res.model || "Demo" }
            : Object.fromEntries(
                base.platforms.map((x) => [x, res.model || "Demo"]),
              ),
        };
        commit(generated);
        if (!task) platform(base.platforms.includes(p) ? p : base.platforms[0]);
        edit(true);
        remember("");
        instruct("");
        note(offline ? "" : (res.warnings || []).map((s) => msg[s]).join(" "));
        window.scrollTo(0, 0);
      },
    );
  }
  function makeImage() {
    const demoMode = manualDemo || !status.flux;
    if (!visual.prompt.trim()) return;
    run(
      demoMode
        ? t("Se pregătesc exemplele", "Preparing samples")
        : names[visual.vision],
      async () => {
        const urls = demoMode
          ? await Promise.all(
              (/sola|citrus|orange/i.test(visual.prompt)
                ? ["/sola.jpg"]
                : photos
              ).map((src) => renderJpeg(src, visual)),
            )
          : [(await request({ visual })).photo!];
        setGalleryModel(demoMode ? "" : visual.vision);
        images(urls);
        samples(demoMode);
        const rows = urls.map((photo, i): Campaign => ({
          id: uid(),
          date: Date.now(),
          mode: demoMode ? "demo" : "live",
          visual,
          posts: { prompt: visual.prompt },
          photo,
          name: brand.name || "Nexus",
          brief: {
            ...b,
            topic: visual.prompt + (urls.length > 1 ? " · " + (i + 1) : ""),
          },
          star: false,
          model: demoMode ? undefined : visual.vision,
        }));
        persist([...rows, ...library]);
      },
    );
  }
  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (
      f.size > 8388608 ||
      !["image/png", "image/jpeg", "image/webp"].includes(f.type)
    ) {
      notify(msg.upload);
      return;
    }
    const src = URL.createObjectURL(f);
    try {
      usePhoto(await renderJpeg(src));
    } catch {
      notify(msg.upload);
    } finally {
      URL.revokeObjectURL(src);
    }
  }
  function usePhoto(photo: string, imageModel = "") {
    identify(imageModel);
    if (editing) saveChanges({ photo, imageModel });
    else {
      attach(photo);
      patch({ image: false });
    }
    expand("");
    go("content");
  }
  function changeText(value: string) {
    saveChanges({ posts: { ...c.posts, [p]: value } });
  }
  function format(what: string) {
    const el = area.current;
    if (!el) return;
    const { value, selectionStart: a, selectionEnd: z } = el;
    remember(value);
    const part = value.slice(a, z);
    const next =
      what === "list"
        ? (part || value)
            .split("\n")
            .map((v) => (v.startsWith("• ") ? v.slice(2) : "• " + v))
            .join("\n")
        : what === "tag"
          ? "#" + part.replace(/\s/g, "")
          : "\n\n" + part;
    changeText(
      !part && what === "list"
        ? next
        : value.slice(0, a) + next + value.slice(z),
    );
    el.focus();
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(c.posts[p] || "");
      notify(t("Copiat", "Copied"));
    } catch {
      area.current?.select();
      notify("Ctrl + C");
    }
  }

  const left = page === "images" ? status.imageRemaining : status.remaining;
  const quotaDemo = page === "images" ? manualDemo || !status.flux : offline;
  const personal = key && page !== "images";
  const side = (
    <>
      <button
        className="brand"
        onClick={() => go("overview")}
        aria-label="Nexus Social AI"
      >
        <img src="/mark.svg" alt="" />
        <span>
          Nexus
          <br />
          Social AI
        </span>
      </button>
      <nav>
        {pages.map((item, i) => {
          const Icon = icons[i];
          return (
            <button
              key={item}
              title={headings[i]}
              aria-current={page === item ? "page" : undefined}
              onClick={() => {
                if (page === "content" && item === "content") edit(false);
                go(item);
              }}
            >
              <Icon />
              <span>{headings[i]}</span>
            </button>
          );
        })}
      </nav>
      <div className="quota">
        <b className="flex items-center gap-2">
          <Crown />
          {quotaDemo
            ? t("Mod demo", "Demo mode")
            : personal
              ? t("Cheie personală", "Personal key")
              : t("Plan gratuit", "Free plan")}
        </b>
        {quotaDemo ? (
          <p>
            {t(
              "Exemple locale, fără consum API.",
              "Local samples. No API usage.",
            )}
          </p>
        ) : personal ? (
          <p>{t("Se aplică limitele Groq.", "Groq limits apply.")}</p>
        ) : (
          <>
            <p>
              {left}{" "}
              {page === "images"
                ? t("imagini rămase azi", "images left today")
                : t("cereri text rămase azi", "text requests left today")}
            </p>
            <progress
              aria-label={t("Cota zilnică", "Daily usage")}
              value={left}
              max={3}
            />
          </>
        )}
        <Button className="w-full" onClick={() => go("settings")}>
          {t("Setări AI", "AI settings")}
          <ArrowRight />
        </Button>
      </div>
    </>
  );
  const subtitle = [
    t(
      "Creează și adaptează conținut pentru rețelele sociale.",
      "Create, adapt and grow your social media presence with AI.",
    ),
    editing
      ? t(
          "Editează și exportă postările pentru fiecare platformă.",
          "Review, edit and export your posts across platforms.",
        )
      : t(
          "Creează postări adaptate fiecărei platforme.",
          "Create high-quality, platform-optimized social media content.",
        ),
    t(
      "Creează imagini în stilul brandului tău.",
      "Generate unique, on-brand visuals for your content.",
    ),
    t(
      "Stabilește cum sună brandul tău pe fiecare platformă.",
      "Keep your message consistent across platforms.",
    ),
    t(
      "Campanii și imagini salvate în acest browser.",
      "Campaigns and images saved in this browser.",
    ),
    t(
      "Personalizează spațiul de lucru și accesul la AI.",
      "Manage your workspace preferences and AI access.",
    ),
  ][pages.indexOf(page)];
  const tileText = [
    t(
      "Creează postări pentru fiecare platformă.",
      "Generate and adapt posts for any platform.",
    ),
    t("Creează imagini cu AI.", "Create unique visuals with AI."),
    t(
      "Păstrează un ton consecvent.",
      "Keep a consistent tone across all your content.",
    ),
  ];
  function rows(items: Campaign[], examples = false) {
    return items.map((item) => (
      <div key={item.id} className="row">
        <button
          onClick={() => open(item)}
          className="flex gap-4 text-left items-center min-w-0 flex-1"
        >
          {item.photo ? (
            <img alt="" src={item.photo} />
          ) : (
            <span className="tile-icon">
              <FileText />
            </span>
          )}
          <span className="min-w-0">
            <b className="block truncate">
              {examples
                ? item.id === "cafe"
                  ? t("Lansare cafenea în București", "New Coffee Shop Launch")
                  : t("Sola · Lansare de produs", "Sola · Blood Orange Launch")
                : item.brief.topic}
            </b>
            <small className="block truncate">
              {item.visual
                ? "Nexus Vision"
                : item.brief.platforms.map((p) => labels[p]).join(" · ")}
            </small>
          </span>
        </button>
        {!examples && (
          <time>
            {new Date(item.date).toLocaleDateString(ro ? "ro-RO" : "en-US", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </time>
        )}
        <span className={"badge " + (item.mode === "live" ? "done" : "")}>
          {examples
            ? t("Exemplu", "Sample")
            : item.mode === "demo"
              ? "Demo"
              : t("Finalizat", "Completed")}
        </span>
        {page === "history" ? (
          <>
            <Tool
              icon={Star}
              active={item.star}
              label={t("Favorit", "Favorite")}
              click={() =>
                persist(
                  library.map((x) =>
                    x.id === item.id ? { ...x, star: !x.star } : x,
                  ),
                )
              }
            />
            <Tool
              icon={Trash2}
              label={t("Șterge", "Delete")}
              click={() => confirm(item.id)}
            />
          </>
        ) : (
          <Tool
            icon={ChevronRight}
            label={t("Deschide", "Open")}
            click={() => open(item)}
          />
        )}
      </div>
    ));
  }
  const overview = (
    <div className="overview">
      <section className="hero">
        <div>
          <span className="tag">Nexus Social AI</span>
          <h2>
            {t("Dă viață ideilor tale.", "Turn ideas into")}
            <br />
            {t("Creează conținut.", "engaging content.")}
          </h2>
          <p>
            {t(
              "Pregătește postări, creează imagini și păstrează o voce consecventă în fiecare campanie.",
              "Generate platform-ready posts, create visuals and build consistent campaigns with AI.",
            )}
          </p>
          <Button
            size="lg"
            onClick={() => {
              edit(false);
              go("content");
            }}
          >
            <Plus />
            {t("Creează conținut", "Create Content")}
            <ArrowRight />
          </Button>
        </div>
        <img src="/studio.svg" alt="" />
      </section>
      <div className="tiles">
        {pages.slice(1, 4).map((item, i) => {
          const Icon = icons[i + 1];
          return (
            <button className="panel" key={item} onClick={() => go(item)}>
              <span className="tile-icon">
                <Icon />
              </span>
              <div>
                <h3>{headings[i + 1]}</h3>
                <p>{tileText[i]}</p>
              </div>
            </button>
          );
        })}
      </div>
      <section className="panel recent">
        <div className="between">
          <h2>
            {library.length
              ? t("Conținut recent", "Recent Content")
              : t("Campanii de exemplu", "Sample Campaigns")}
          </h2>
          {!!library.length && (
            <button className="link" onClick={() => go("history")}>
              {t("Vezi toate", "View All")}
              <ArrowRight />
            </button>
          )}
        </div>
        {library.length
          ? rows(library.slice(0, 3))
          : rows([sample, sodaPost], true)}
      </section>
    </div>
  );
  const modeChoice = (
    <Choice
      label={t("Mod de generare", "Generation mode")}
      icon={Sparkles}
      choices={modes}
      value={b.mode}
      change={(mode) => patch({ mode, model: "Auto" })}
    />
  );
  const modelChoice = (
    <Choice
      label={t("Model text", "Text model")}
      icon={Cpu}
      choices={["Auto", ...models] as const}
      names={{ ...names, Auto: t("Automat", "Automatic") }}
      value={b.model}
      change={(model) => patch({ model })}
    />
  );
  const predicted = route(
    editing ? { ...b, task: "regenerate", platforms: [p] } : b,
  );
  const power = (
    <small>
      {offline
        ? t("Demo · Model configurat · ", "Demo · Configured for ") +
          names[predicted]
        : t("Model ales · ", "Powered by ") + names[predicted]}
    </small>
  );
  const advanced = (
    <details>
      <summary>
        <ChevronRight />
        {t("Brand și opțiuni avansate", "Brand & advanced options")}
      </summary>
      <div className="stack pt-4">
        <Field
          label={t("Identitate și nișă", "Brand & niche")}
          value={b.persona}
          max={350}
          onChange={(persona) => patch({ persona })}
          placeholder={
            brand.name ||
            t("Voce, domeniu, restricții", "Voice, industry, constraints")
          }
        />
        <Field
          label={t("Obiectiv", "Campaign objective")}
          value={b.objective}
          onChange={(objective) => patch({ objective })}
          placeholder={t(
            "Ex. Înscrieri la atelier",
            "e.g. Drive workshop sign-ups",
          )}
        />
        <Field
          label={t("Strategie", "Marketing strategy")}
          value={b.strategy}
          onChange={(strategy) => patch({ strategy })}
          placeholder={t(
            "Ex. Exemplu și invitație",
            "e.g. A practical example and an invitation",
          )}
        />
        <div className="pair">
          <Choice
            label={t("Lungime", "Length")}
            icon={FileText}
            choices={lengths}
            names={
              ro
                ? { Short: "Scurt", Standard: "Standard", Detailed: "Detaliat" }
                : undefined
            }
            value={b.length}
            change={(length) => patch({ length })}
          />
          {modelChoice}
        </div>
        {b.task === "create" && !/^https?:/i.test(b.topic) && (
          <label className="between">
            DuckDuckGo · {t("Caută context web", "Search the web")}
            <Toggle
              label="DuckDuckGo"
              value={b.web}
              onChange={(web) => patch({ web })}
            />
          </label>
        )}
      </div>
    </details>
  );
  const actions = (
    <div className="flex gap-1">
      <Tool
        icon={Upload}
        label={t("Încarcă imagine", "Upload image")}
        click={() => file.current?.click()}
      />
      {(editing ? c.photo : attachment) && (
        <Tool
          icon={X}
          label={t("Elimină imaginea", "Remove image")}
          click={() =>
            editing ? saveChanges({ photo: undefined }) : attach("")
          }
        />
      )}
    </div>
  );
  const builder = (
    <section className="panel stack builder">
      <div className="segment">
        {(["create", "adapt", "url"] as const).map((task, i) => {
          const Icon = [PencilLine, Layers, Link2][i];
          return (
            <button
              key={task}
              aria-pressed={b.task === task}
              onClick={() => {
                if (task !== b.task) patch({ task, topic: "", web: false });
              }}
            >
              <Icon />
              {
                [
                  t("Postare", "Create Post"),
                  t("Adaptare", "Adapt Content"),
                  t("Din URL", "From URL"),
                ][i]
              }
            </button>
          );
        })}
      </div>
      <label className="field">
        <span>
          {b.task === "url"
            ? "URL"
            : b.task === "adapt"
              ? t("Text sursă", "Source text")
              : t("Subiect", "Topic / Subject")}{" "}
          <em>*</em>
        </span>
        <textarea
          required
          maxLength={1500}
          placeholder={
            b.task === "url"
              ? "https://…"
              : t(
                  "Despre ce vrei să scrii?",
                  "What would you like to write about?",
                )
          }
          rows={3}
          value={b.topic}
          onChange={(e) => patch({ topic: e.target.value })}
        />
      </label>
      {(b.task === "url" || /^https?:/i.test(b.topic) || b.web) && (
        <small>
          {offline
            ? t(
                "În demo se folosește doar textul introdus.",
                "Demo uses the supplied text only.",
              )
            : b.task === "url" || /^https?:/i.test(b.topic)
              ? "Jina Reader · public URL"
              : "DuckDuckGo · " +
                t("trimite subiectul la căutare", "shares your search topic")}
        </small>
      )}
      <div className="pair">
        <div className="field">
          <span>{t("Platforme", "Platforms")}</span>
          <button
            aria-label={
              "Platforms " + b.platforms.map((x) => labels[x]).join(" ")
            }
            className="choice"
            onClick={() => select(true)}
          >
            {b.platforms.map((x) => (
              <Social p={x} key={x} />
            ))}
            {b.platforms.length === 1 && labels[b.platforms[0]]}
            <ChevronDown />
          </button>
        </div>
        <Choice
          label={t("Limbă", "Language")}
          icon={Globe2}
          choices={languages}
          value={b.language}
          change={(language) => patch({ language })}
        />
        <Choice
          label={t("Ton", "Tone of Voice")}
          icon={AudioLines}
          choices={tones}
          value={b.tone}
          change={(tone) => patch({ tone })}
          names={toneNames}
        />
        <Field
          label={t("Public țintă", "Target Audience")}
          max={120}
          value={b.audience}
          onChange={(audience) => patch({ audience })}
          placeholder={t("Ex. Antreprenori", "e.g. Founders")}
        />
      </div>
      {advanced}
      <div className="pair engines">
        {modeChoice}
        <div className="field">
          <span>Nexus Vision</span>
          <div className="between h-11">
            <label className="flex items-center gap-2">
              <Toggle
                label="Nexus Vision"
                value={b.image}
                onChange={(image) => {
                  if (image) attach("");
                  patch({ image });
                }}
              />
              {attachment
                ? t("Atașat", "Attached")
                : !status.flux || offline
                  ? t("Prompt", "Prompt")
                  : names[b.vision]}
            </label>
            {actions}
          </div>
        </div>
      </div>
      <div className="mt-auto grid gap-2">
        {!offline && !key && left === 0 ? (
          <div className="between flex-wrap gap-2">
            <small>
              {t("Cota de azi e epuizată.", "Daily allowance used.")}
            </small>
            <button className="link" onClick={() => forceDemo(true)}>
              {t("Folosește demo", "Use demo")}
            </button>
          </div>
        ) : (
          power
        )}
        <Button
          size="lg"
          disabled={!offline && (!!until || (!key && left === 0))}
          onClick={() => generate()}
        >
          <Sparkles />
          {t("Generează conținut", "Generate Content")}
          {offline && <span aria-hidden="true" className="demo-in-button" />}
        </Button>
      </div>
    </section>
  );
  const text = c.posts[p] || "";
  const valid = !!text.trim() && (p !== "x" || fitsThread(text));
  const editor = (
    <section className="panel stack editor">
      <div className="between">
        <h2>{t("Textul postării", "Post Content")}</h2>
        <button
          className="link"
          onClick={() => {
            edit(false);
            note("");
            fail("");
          }}
        >
          <SlidersHorizontal />
          {t("Configurare", "Configure")}
        </button>
      </div>
      <div className="editbox">
        <div className="flex gap-1 items-center">
          <Tool
            icon={List}
            label={t("Listă", "Bullet list")}
            click={() => format("list")}
          />
          <Tool icon={Hash} label="Hashtag" click={() => format("tag")} />
          <Tool
            icon={WrapText}
            label={t("Paragraf", "Paragraph break")}
            click={() => format("line")}
          />
          <Tool
            icon={Undo2}
            disabled={!undo}
            label="Undo"
            click={() => {
              changeText(undo);
              remember("");
            }}
          />
          <small className="ml-auto">
            {[...text].length} · {labels[p]}
          </small>
        </div>
        <textarea
          ref={area}
          aria-label={labels[p]}
          maxLength={
            p === "x"
              ? 1500
              : p === "linkedin" || p === "facebook"
                ? 3000
                : 2200
          }
          value={text}
          onChange={(e) => {
            remember(text);
            changeText(e.target.value);
          }}
        />
      </div>
      {!valid && (
        <small className="warn">
          {p === "x"
            ? t(
                "Separă 3–5 postări de maximum 280 caractere prin linii goale.",
                "Separate 3–5 posts of up to 280 characters with blank lines.",
              )
            : msg.input}
        </small>
      )}
      <div className="tools">
        <Button variant="outline" disabled={!valid} onClick={copy}>
          <Copy />
          {t("Copiază", "Copy")}
        </Button>
        <Button
          variant="outline"
          disabled={!!until && !offline}
          onClick={() => generate("regenerate")}
        >
          <RotateCcw />
          {t("Regenerează", "Regenerate")}
        </Button>
        <Button
          variant="outline"
          disabled={!valid}
          onClick={() => refine(true)}
        >
          <WandSparkles />
          {t("Rafinează", "Refine")}
        </Button>
      </div>
      <div className="between flex-wrap gap-2">
        <small>
          {c.mode === "sample"
            ? t("Exemplu editabil", "Editable sample")
            : names[c.byPlatform?.[p] || ""]
              ? "Powered by " +
                names[c.byPlatform![p]!] +
                (c.tokens && c.model === c.byPlatform?.[p]
                  ? " · " +
                    c.tokens +
                    t(" tokenuri la ultima cerere", " tokens on last request")
                  : "")
              : "Demo"}
        </small>
        {actions}
      </div>
      <details>
        <summary>
          <ChevronRight />
          {t("Model și prompt vizual", "Model & visual prompt")}
        </summary>
        <div className="stack pt-4">
          <div className="pair">
            {modeChoice}
            {modelChoice}
          </div>
          {power}
          <p>{c.posts.prompt}</p>
          <Button
            variant="outline"
            onClick={() => {
              vision({
                ...visual,
                prompt: c.posts.prompt || b.topic.slice(0, 900),
              });
              go("images");
            }}
          >
            Image Studio
            <ArrowRight />
          </Button>
        </div>
      </details>
      <div className="flex flex-wrap gap-2 mt-auto">
        <Button variant="outline" onClick={() => exportText(exported(c))}>
          <Download />
          TXT
        </Button>
        {c.photo && (
          <Button
            variant="outline"
            onClick={() => download(c.photo!, "image.jpg")}
          >
            <Download />
            JPG
          </Button>
        )}
        <Button className="ml-auto" onClick={fresh}>
          <Plus />
          {t("Campanie nouă", "New campaign")}
        </Button>
      </div>
    </section>
  );

  const available = editing ? c.brief.platforms : b.platforms;
  const chosen = available.includes(p) ? p : available[0];
  const preview = editing
    ? c
    : {
        ...(c.brief.topic === b.topic ? c : empty(b)),
        photo: attachment || (c.brief.topic === b.topic ? c.photo : undefined),
        imageModel: attachment
          ? attachmentModel
          : c.brief.topic === b.topic
            ? c.imageModel
            : undefined,
        name: brand.name || c.name,
      };
  const imageChoice = (
    <Choice
      label={t("Model vizual", "Image model")}
      icon={ImageIcon}
      choices={choices}
      value={b.vision}
      names={names}
      change={(v) => {
        patch({ vision: v });
        vision({ ...visual, vision: v });
      }}
    />
  );
  const visionDemo = manualDemo || !status.flux;
  const estimate = isCF(visual.vision)
    ? neurons(visual.vision, ratios[visual.ratio])
    : 0;
  const imageStudio = (
    <div className="workspace imageStudio">
      <section className="panel stack">
        <label className="field">
          <span>
            Prompt <em>*</em>
          </span>
          <textarea
            rows={4}
            maxLength={900}
            value={visual.prompt}
            onChange={(e) => vision({ ...visual, prompt: e.target.value })}
          />
        </label>
        <div className="field">
          {t("Format", "Aspect Ratio")}
          <div className="ratios">
            {(Object.keys(ratios) as Visual["ratio"][]).map((ratio, i) => (
              <button
                key={ratio}
                aria-pressed={visual.ratio === ratio}
                onClick={() => vision({ ...visual, ratio })}
              >
                <i
                  style={{
                    aspectRatio: ratio.replace(":", "/"),
                    width: i < 2 ? 21 : i === 2 ? 28 : 15,
                  }}
                />
                {ratio}
                <small>{["Post", "Instagram", "Landscape", "Story"][i]}</small>
              </button>
            ))}
          </div>
        </div>
        <div className="pair">
          <Choice
            label={t("Stil", "Style")}
            choices={styles}
            value={visual.style}
            change={(style) => vision({ ...visual, style })}
            icon={Palette}
          />
          <Choice
            label={t("Atmosferă", "Mood")}
            choices={moods}
            value={visual.mood}
            change={(mood) => vision({ ...visual, mood })}
            icon={Sun}
          />
        </div>
        {status.cloudflare && !visionDemo && (
          <div className="segment">
            {[cfModels[0], cfModels[1]].map((model, index) => (
              <button
                key={model}
                aria-pressed={model === visual.vision}
                onClick={() => {
                  vision({ ...visual, vision: model });
                  patch({ vision: model });
                }}
              >
                {index ? "Quality" : "Fast"}
              </button>
            ))}
          </div>
        )}
        {!visionDemo && (
          <Choice
            label="Nexus Vision"
            choices={choices}
            names={names}
            value={visual.vision}
            change={(v) => {
              vision({ ...visual, vision: v });
              patch({ vision: v });
            }}
            icon={Scan}
          />
        )}
        <small>
          {visionDemo
            ? t(
                "Demo local. Formatele și filtrele se aplică pe fotografii de exemplu. Nu se generează imagini AI.",
                "Local demo. Formats and filters use sample photos. No AI image is generated.",
              )
            : "Powered by " +
              names[visual.vision] +
              (isCF(visual.vision)
                ? " · Cloudflare Workers AI"
                : " · Hugging Face")}
        </small>
        {!visionDemo && (
          <small role="status">
            {visionWait > 0 && (
              <span>
                {msg.rate} {visionWait}s ·{" "}
              </span>
            )}
            {status.imageRemaining}{" "}
            {t("imagini rămase azi", "images left today")}{" "}
            {estimate > 0 &&
              " · " +
                estimate +
                " / " +
                status.neuronsLeft +
                " " +
                t(
                  "neuroni necesari / disponibili",
                  "neurons needed / available",
                )}
            {estimate > status.neuronsLeft && <span> · {msg.visionLimit}</span>}
          </small>
        )}
        {!status.flux && (
          <small className="warn">
            {t(
              "Serviciul de generare nu este configurat.",
              "Live image generation is unavailable.",
            )}
          </small>
        )}
        <Button
          className="mt-auto"
          size="lg"
          disabled={
            !visual.prompt.trim() ||
            (!visionDemo &&
              (!!until ||
                status.imageRemaining === 0 ||
                estimate > status.neuronsLeft))
          }
          onClick={makeImage}
        >
          <Sparkles />
          {visionDemo
            ? t("Aplică pe exemple", "Preview on samples")
            : t("Generează imagine", "Generate Image")}
        </Button>
      </section>
      <section className="panel stack">
        <h2>
          {sampleImages
            ? t("Imagini de exemplu", "Sample Images")
            : t("Imagini generate", "Generated Images")}{" "}
          ({gallery.length})
        </h2>
        {galleryModel && !sampleImages && (
          <small>Powered by {names[galleryModel]}</small>
        )}
        <div className={"gallery " + (gallery.length === 1 ? "single" : "")}>
          {gallery.map((url, i) => (
            <div key={i}>
              <button
                onClick={() => expand(url)}
                aria-label={"Preview " + (i + 1)}
              >
                <img alt="" src={url} />
              </button>
              <div>
                <Tool
                  icon={Download}
                  label="Download JPG"
                  click={() => download(url, "visual-" + i + ".jpg")}
                />
                <Tool
                  icon={Plus}
                  label={t("Folosește în postare", "Use in post")}
                  click={() => usePhoto(url, galleryModel)}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
  const brandPage = (
    <section className="panel stack narrow">
      <h2>{headings[3]}</h2>
      <Field
        label={t("Nume", "Brand name")}
        placeholder="Nexus Social AI"
        max={42}
        value={identity.name}
        onChange={(name) => editBrand({ ...identity, name })}
      />
      <Field
        label={t("Public", "Core audience")}
        value={identity.audience}
        max={120}
        onChange={(audience) => editBrand({ ...identity, audience })}
      />
      <Choice
        label={t("Ton implicit", "Default tone")}
        choices={tones}
        value={identity.tone}
        change={(tone) => editBrand({ ...identity, tone })}
        icon={AudioLines}
        names={toneNames}
      />
      <label className="field">
        {t(
          "Voce, exemple și cuvinte de evitat",
          "Voice, examples and words to avoid",
        )}
        <textarea
          rows={5}
          maxLength={350}
          value={identity.persona}
          onChange={(e) => editBrand({ ...identity, persona: e.target.value })}
        />
      </label>
      <Button onClick={storeBrand}>
        <Save />
        {t("Salvează în browser", "Save on this device")}
      </Button>
    </section>
  );
  const settings = (
    <section className="panel stack narrow">
      <h2>{t("Preferințe", "Preferences")}</h2>
      <div className="pair">
        <Choice
          icon={Globe2}
          label={t("Limba interfeței", "Interface language")}
          choices={["Română", "English"]}
          value={ro ? "Română" : "English"}
          change={(locale) => {
            setRo(locale === "Română");
            saveLocal("locale", locale === "Română" ? "ro" : "en");
          }}
        />
        <label className="between">
          {t("Temă întunecată", "Dark mode")}
          <Toggle label="Dark mode" value={dark} onChange={theme} />
        </label>
      </div>
      <hr />
      <h2>Nexus AI</h2>
      <label className="between">
        {t("Folosește doar demo", "Use demo only")}
        <Toggle label="Demo" value={manualDemo} onChange={forceDemo} />
      </label>
      <small>
        Groq · {offline ? "Demo" : t("Configurat", "Configured")} /{" "}
        {status.cloudflare ? "Cloudflare Workers AI" : "Nexus Vision"}·{" "}
        {visionDemo ? "Demo" : t("Configurat", "Configured")}
      </small>
      <div className="pair">
        {modeChoice}
        {modelChoice}
      </div>
      {!visionDemo && imageChoice}
      {power}
      <label className="field">
        {t("Cheie Groq personală", "Personal Groq key")}
        <input
          type="password"
          autoComplete="off"
          placeholder="gsk_…"
          value={draftKey}
          onChange={(e) => typeKey(e.target.value)}
        />
      </label>
      <small>
        {t(
          "Opțional. Cheia rămâne doar în memoria filei și este trimisă serverului pentru cereri Groq. Limita de 3 generări pe zi se aplică accesului partajat. Istoricul se păstrează local.",
          "Optional. Kept in tab memory and sent to this server for Groq requests only. Shared access allows 3 generations per UTC day. History stays in this browser.",
        )}
      </small>
      <Button
        onClick={() => {
          if (draftKey && !/^gsk_[\w-]{12,160}$/.test(draftKey.trim())) {
            notify(msg.key);
            return;
          }
          apiKey(draftKey.trim());
          cached.current = null;
          if (draftKey) forceDemo(false);
          notify(t("Setări aplicate", "Settings applied"));
        }}
      >
        <KeyRound />
        {t("Aplică cheia", "Apply key")}
      </Button>
    </section>
  );
  const filtered = library.filter(
    (item) =>
      (!favs || item.star) &&
      item.brief.topic.toLowerCase().includes(query.toLowerCase()),
  );
  const historyPage = (
    <div className="panel stack">
      <div className="between gap-4">
        <input
          type="search"
          aria-label="Search"
          placeholder={t("Caută în istoric", "Search history")}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <Tool
          icon={Star}
          label={t("Favorite", "Favorites")}
          active={favs}
          click={() => favorites(!favs)}
        />
      </div>
      <div>{rows(filtered)}</div>
      {!filtered.length && (
        <div className="empty">
          <History />
          <h2>{t("Niciun rezultat", "No content found")}</h2>
          <Button variant="outline" onClick={fresh}>
            <Plus />
            {t("Campanie nouă", "New campaign")}
          </Button>
        </div>
      )}
    </div>
  );
  return (
    <MotionConfig reducedMotion="user">
      <div className={"app " + (collapsed ? "mini" : "")}>
        <aside className="sidebar">{side}</aside>
        <main>
          <header>
            <span className="desktop">
              <Tool
                icon={PanelLeft}
                label={t("Meniu lateral", "Toggle sidebar")}
                click={() => {
                  collapse(!collapsed);
                  saveLocal("collapsed", String(!collapsed));
                }}
              />
            </span>
            <span className="mobile">
              <Tool icon={Menu} label="Menu" click={() => showDrawer(true)} />
            </span>
            <div className="crumb">
              <Tool
                icon={House}
                label={headings[0]}
                click={() => go("overview")}
              />
              <i>/</i>
              {headings[pages.indexOf(page)]}
              {page === "content" && editing && (
                <>
                  <i>/</i>
                  {t("Conținut generat", "Generated Content")}
                </>
              )}
            </div>
            <button className="usage ml-auto" onClick={() => go("settings")}>
              <span />
              {(page === "images" ? visionDemo : offline)
                ? "Demo"
                : key && page !== "images"
                  ? "Groq"
                  : left + " / 3"}
            </button>
            <Tool
              icon={dark ? Sun : Moon}
              label={t("Schimbă tema", "Switch theme")}
              click={theme}
            />
            <button
              className="profile"
              onClick={() => go("settings")}
              title={headings[5]}
            >
              <b>
                {(brand.name || "Nexus Social")
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join("")
                  .toUpperCase()}
              </b>
              <ChevronDown />
            </button>
          </header>
          <motion.div
            className="body"
            key={page + editing}
            initial={{ opacity: 0.35, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
          >
            <div className="title">
              <div>
                <h1>
                  {page === "overview"
                    ? t("Bine ai venit!", "Welcome back!")
                    : page === "content" && editing
                      ? t("Conținut generat", "Generated Content")
                      : headings[pages.indexOf(page)]}
                  {page === "content" && editing && (
                    <span
                      className={"badge " + (c.mode === "live" ? "done" : "")}
                    >
                      {c.mode === "live"
                        ? t("Finalizat", "Completed")
                        : c.mode === "demo"
                          ? "Demo"
                          : t("Exemplu", "Sample")}
                    </span>
                  )}
                </h1>
                <p>{subtitle}</p>
              </div>
              {page === "content" && !editing && (
                <Tool
                  icon={Plus}
                  label={t("Campanie nouă", "New campaign")}
                  click={fresh}
                />
              )}
            </div>
            {error && (
              <div role="alert" className="notice">
                <AlertCircle />
                {error} {until > 0 && until + "s"}
                <button disabled={!!until} onClick={() => retry.current()}>
                  {t("Reîncearcă", "Retry")}
                </button>
                <button
                  onClick={() => {
                    forceDemo(true);
                    fail("");
                  }}
                >
                  Demo
                </button>
              </div>
            )}
            {info && (
              <div role="status" className="notice">
                {info}
                <Tool label="Close" icon={X} click={() => note("")} />
              </div>
            )}
            {busy ? (
              <section className="panel stack" aria-busy="true">
                <div className="flex items-center gap-3" role="status">
                  <LoaderCircle className="animate-spin" />
                  {busy} · {elapsed}s
                </div>
                <progress aria-label={busy} />
                <div className="skeleton" />
                <div className="skeleton w-3/4" />
                <div className="skeleton w-1/2" />
              </section>
            ) : page === "overview" ? (
              overview
            ) : page === "content" ? (
              <div className="workspace">
                {editing ? editor : builder}
                <section className="panel live">
                  <h2>
                    {editing
                      ? t("Previzualizare", "Platform Preview")
                      : t("Previzualizare", "Live Preview")}
                  </h2>
                  {!editing && (
                    <p>
                      {c.mode === "sample"
                        ? t(
                            "Exemplu de postare pe fiecare platformă.",
                            "See a sample post on each platform.",
                          )
                        : t(
                            "Vezi cum va arăta postarea.",
                            "See how your post will look.",
                          )}
                    </p>
                  )}
                  <div className="tabs">
                    {available.map((x) => (
                      <button
                        key={x}
                        title={labels[x]}
                        aria-label={labels[x] + " preview"}
                        aria-pressed={x === chosen}
                        onClick={() => {
                          platform(x);
                          remember("");
                        }}
                      >
                        <Social p={x} />
                      </button>
                    ))}
                  </div>
                  {preview.photo && preview.imageModel && (
                    <small className="mb-3">
                      Powered by {names[preview.imageModel]}
                    </small>
                  )}
                  <Post
                    key={chosen}
                    c={
                      preview.posts[chosen] || editing
                        ? preview
                        : {
                            ...preview,
                            posts: {
                              ...preview.posts,
                              [chosen]:
                                b.topic ||
                                t(
                                  "Scrie un subiect pentru a începe.",
                                  "Add a topic to get started.",
                                ),
                            },
                          }
                    }
                    p={chosen}
                    t={t}
                  />
                </section>
              </div>
            ) : page === "images" ? (
              imageStudio
            ) : page === "brand" ? (
              brandPage
            ) : page === "history" ? (
              historyPage
            ) : (
              settings
            )}
          </motion.div>
        </main>
        <input
          type="file"
          ref={file}
          hidden
          accept="image/png,image/jpeg,image/webp"
          onChange={upload}
        />
        {drawer && (
          <Modal title="Nexus Social AI" drawer close={() => showDrawer(false)}>
            {side}
          </Modal>
        )}
        {choose && (
          <Modal
            title={t("Platforme", "Platforms")}
            close={() => select(false)}
          >
            <div className="stack">
              {networks.map((x) => (
                <label key={x} className="flex gap-3 items-center">
                  <Social p={x} />
                  {labels[x]}
                  <input
                    className="ml-auto"
                    type="checkbox"
                    checked={available.includes(x)}
                    disabled={available.length === 1 && available[0] === x}
                    onChange={() =>
                      patch({
                        platforms: networks.filter((y) =>
                          x === y
                            ? !available.includes(x)
                            : available.includes(y),
                        ),
                      })
                    }
                  />
                </label>
              ))}
              <Button onClick={() => select(false)}>{t("Gata", "Done")}</Button>
            </div>
          </Modal>
        )}
        {refining && (
          <Modal
            title={t("Rafinează textul", "Refine post")}
            close={() => refine(false)}
          >
            <div className="stack">
              {offline ? (
                <p>
                  {t(
                    "Demo poate doar scurta textul.",
                    "Demo can only shorten text.",
                  )}
                </p>
              ) : (
                <textarea
                  rows={4}
                  maxLength={300}
                  value={instruction}
                  placeholder={t("Ce ai schimba?", "What would you change?")}
                  onChange={(e) => instruct(e.target.value)}
                />
              )}
              <Button
                disabled={
                  (!offline && !instruction.trim()) || (!offline && !!until)
                }
                onClick={() => generate("refine")}
              >
                {offline ? t("Scurtează", "Shorten") : t("Aplică", "Apply")}
              </Button>
            </div>
          </Modal>
        )}
        {zoom && (
          <Modal title="Nexus Vision" close={() => expand("")}>
            <img
              className="max-h-[60vh] mx-auto rounded-lg"
              alt=""
              src={zoom}
            />
            <Button
              className="mt-4 w-full"
              onClick={() => usePhoto(zoom, galleryModel)}
            >
              {t("Folosește în postare", "Use in post")}
            </Button>
          </Modal>
        )}
        {deleting && (
          <Modal
            title={t("Ștergi această versiune?", "Delete this version?")}
            close={() => confirm("")}
          >
            <Button
              onClick={() => {
                persist(library.filter((item) => item.id !== deleting));
                confirm("");
              }}
            >
              {t("Șterge", "Delete")}
            </Button>
          </Modal>
        )}
        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
