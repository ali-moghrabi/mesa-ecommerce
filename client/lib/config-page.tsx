import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getConfig } from "@/config/loader";
import type { SiteConfig } from "@/config/schema";
import { RenderSections } from "@/components/sections/render-sections";

type PageKey = Exclude<keyof SiteConfig["pages"], "home">;

/** A page defined entirely by config (about, contact, faq, shop…): 404 when missing or disabled. */
export function configPage(key: PageKey) {
  const page = () => getConfig().pages[key];

  function generateMetadata(): Metadata {
    const p = page();
    return p?.enabled ? { title: p.seo.title, description: p.seo.description, alternates: { canonical: `/${key}` } } : {};
  }

  function Page() {
    const p = page();
    if (!p?.enabled) notFound();
    return <RenderSections sections={p.sections} config={getConfig()} />;
  }

  return { generateMetadata, Page };
}
