import type { Metadata } from "next";
import { PlaygroundLoader } from "@/components/playground-loader";
import { getVisibleEntry } from "@/lib/server/gallery";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const SITE = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3101";

// Shared links (?d=<id>) unfurl with the dashboard's own title, description and preview.
export const generateMetadata = async ({ searchParams }: Props): Promise<Metadata> => {
  const d = (await searchParams).d;
  const id = typeof d === "string" ? d : "";
  const entry = id ? await getVisibleEntry(id).catch(() => null) : null;
  const title = entry ? `${entry.spec.title} · Acme dashboards` : "Prompt-to-dashboard playground";
  const description = entry
    ? entry.spec.description || `Built from the prompt “${entry.prompt.slice(0, 140)}”.`
    : "Describe a dashboard, watch it being built widget by widget from a validated Plotly spec, and share it in the public gallery.";
  const image = { url: `/og${entry ? `?d=${entry.id}` : ""}`, width: 1200, height: 630, alt: title };
  return {
    metadataBase: new URL(SITE),
    title,
    description,
    openGraph: { type: "website", siteName: "Acme dashboards", title, description, url: entry ? `/?d=${entry.id}` : "/", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
};

const Page = () => <PlaygroundLoader />;

export default Page;
