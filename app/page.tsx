import {
  ArrowRight,
  PencilLine,
  Image as ImageIcon,
  Layers,
} from "lucide-react";
import Public from "./Public";
import { meta, root } from "./site";
export const metadata = meta(
  "/",
  "Nexus Social AI | AI Social Media Content Generator",
  "Draft captions, adapt articles and preview posts for five social platforms. Explore the content and image studios with free local examples.",
);
export default function Home() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Nexus Social AI",
    url: root,
    applicationCategory: "DesignApplication",
    operatingSystem: "Web browser",
    description: metadata.description,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
  return (
    <Public>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <section className="landing">
        <div>
          <div className="eyebrow">AI SOCIAL MEDIA CONTENT GENERATOR</div>
          <h1>
            One idea.
            <br />
            <span>Five social posts.</span>
          </h1>
          <p>
            Turn a rough brief into an Instagram caption, a LinkedIn post or a
            thread for X. Edit every draft and see it in context before you
            share.
          </p>
          <a
            href="/studio"
            className="btn primary inline-flex items-center gap-3 px-6 h-12"
          >
            Create a campaign <ArrowRight />
          </a>
          <small>Explore the free demo without signing in.</small>
        </div>
        <div className="showcase">
          <img className="back" src="/coffee0.jpg" alt="" />
          <div>
            <div className="author">
              <img src="/mark.svg" alt="" /> nexus_social_ai
            </div>
            <img
              src="/coffee1.jpg"
              alt="Sample campaign showing morning light on a cappuccino in a new coffee shop"
            />
            <p>
              Our first morning in Bucharest. There’s a seat by the window with
              your name on it.
            </p>
          </div>
          <img className="corner" src="/coffee3.jpg" alt="" />
        </div>
      </section>
      <section className="tiles">
        {[
          [
            PencilLine,
            "Content Studio",
            "Choose a goal, language and audience. Adapt captions for Instagram, Facebook, LinkedIn, TikTok and X.",
          ],
          [
            ImageIcon,
            "Image Studio",
            "Explore layouts with sample photos, upload your own or use the AI image generator when available.",
          ],
          [
            Layers,
            "Brand Voice",
            "Save your tone and vocabulary in this browser. Reuse them across campaigns and refine individual posts.",
          ],
        ].map(([Icon, title, desc]) => (
          <div className="panel" key={String(title)}>
            <span className="tile-icon">
              <Icon />
            </span>
            <h2>{String(title)}</h2>
            <p>{String(desc)}</p>
          </div>
        ))}
      </section>
      <section className="faq">
        <h2>Before you start</h2>
        <details>
          <summary>What can I do in the free demo?</summary>
          <p>
            Edit sample campaigns, apply local templates, preview images and
            download your work. The demo uses no AI tokens. Live generation
            requires available provider access.
          </p>
        </details>
        <details>
          <summary>How does the AI caption generator work?</summary>
          <p>
            Nexus combines your brief and brand voice with channel-specific
            writing instructions. Groq runs the selected model. Review the
            output and check all factual claims before posting.
          </p>
        </details>
        <details>
          <summary>Does Nexus publish to my accounts?</summary>
          <p>
            No. Your workspace is a drafting and preview tool. Copy a caption or
            export your files to publish yourself.
          </p>
        </details>
      </section>
    </Public>
  );
}
