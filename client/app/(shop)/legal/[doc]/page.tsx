import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getConfig } from "@/config/loader";

const DOCS = ["privacy", "terms", "returns", "shipping"] as const;
type Doc = (typeof DOCS)[number];

const findDoc = (doc: string) => {
  const legal = getConfig().legal;
  return (DOCS as readonly string[]).includes(doc) ? legal[doc as Doc] : undefined;
};

export function generateStaticParams() {
  const legal = getConfig().legal;
  return DOCS.filter((d) => legal[d]).map((doc) => ({ doc }));
}

export async function generateMetadata({ params }: PageProps<"/legal/[doc]">): Promise<Metadata> {
  const { doc } = await params;
  const d = findDoc(doc);
  return d ? { title: d.title, alternates: { canonical: `/legal/${doc}` } } : {};
}

export default async function LegalPage({ params }: PageProps<"/legal/[doc]">) {
  const { doc } = await params;
  const d = findDoc(doc);
  if (!d) notFound();

  const updated = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${d.updated}T00:00:00Z`));

  return (
    <article className="container-page max-w-3xl py-14 md:py-24">
      <h1 className="text-headline">{d.title}</h1>
      <p className="mt-4 text-sm text-muted-foreground">Last updated {updated}</p>
      <div className="mt-10 grid gap-5 text-lg leading-relaxed">
        {d.body.map((para) => (
          <p key={para}>{para}</p>
        ))}
      </div>
    </article>
  );
}
