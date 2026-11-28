import type { Metadata } from "next";
import { getConfig } from "@/config/loader";
import { RenderSections } from "@/components/sections/render-sections";

export function generateMetadata(): Metadata {
  const { pages } = getConfig();
  return { title: { absolute: pages.home.seo.title }, description: pages.home.seo.description, alternates: { canonical: "/" } };
}

export default function HomePage() {
  const config = getConfig();
  return <RenderSections sections={config.pages.home.sections} config={config} />;
}
