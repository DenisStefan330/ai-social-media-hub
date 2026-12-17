import { ArrowUpRight } from "lucide-react";
import { details } from "./site";
export default function Public({ children }: { children: React.ReactNode }) {
  return (
    <div className="public">
      <header>
        <a href="/" className="brand">
          <img src="/mark.svg" alt="" />
          Nexus Social AI
        </a>
        <a href="/about">About</a>
        <a href="/models">Models</a>
        <a
          href="/studio"
          className="btn outline-btn inline-flex items-center gap-2 h-10 px-4"
        >
          Open Studio <ArrowUpRight />
        </a>
      </header>
      <main>{children}</main>
      <footer>
        <b>Nexus Social AI</b>
        {Object.entries(details).map(([slug, detail]) => (
          <a href={"/" + slug} key={slug}>
            {slug === "about" ? "About" : detail.name}
          </a>
        ))}
        <a href="https://github.com/DenisStefan330/ai-social-media-hub/tree/feature/nexus-web">
          GitHub
        </a>
      </footer>
    </div>
  );
}
