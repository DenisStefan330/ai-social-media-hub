import { notFound } from "next/navigation";
import Public from "../Public";
import { details, meta } from "../site";
type Props = { params: Promise<{ slug: keyof typeof details }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(details).map((slug) => ({ slug }));
}
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const d = details[slug];
  if (!d) notFound();
  return meta("/" + slug, d.name + " | Nexus Social AI", d.intro);
}
export default async function Info({ params }: Props) {
  const { slug } = await params;
  const d = details[slug];
  if (!d) notFound();
  return (
    <Public>
      <article className="info">
        <h1>{d.name}</h1>
        <p>{d.intro}</p>
        {d.items.map(([head, body]) => (
          <section key={head}>
            <h2>{head}</h2>
            <p>{body}</p>
          </section>
        ))}
        <a href="/studio" className="link">
          Open Studio →
        </a>
      </article>
    </Public>
  );
}
