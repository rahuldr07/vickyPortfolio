import { statSync } from "node:fs";
import path from "node:path";
import type { MetadataRoute } from "next";
import { SITE_META } from "@/content/portfolio";
import work from "../../site-pages/work.json";
import lastmod from "../../site-pages/lastmod.json";

const abs = (p: string) => `${SITE_META.siteUrl}${encodeURI(p)}`;
// The date each page's HTML last changed, kept by scripts/lastmod.mjs. File times would not do: a
// deploy checks every file out afresh, so each page would claim to have changed on the deploy day.
const dates: Record<string, { hash: string; date: string } | undefined> = lastmod;
const modified = (file: string) =>
  dates[file] ? new Date(`${dates[file].date}T00:00:00Z`) : statSync(path.join(process.cwd(), "site-pages", file)).mtime;
// Next's sitemap serializer interpolates video text directly into XML.
const xmlText = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

type WorkItem = (typeof work)[number];
// Each video is described as work by a freelance video editor in Bangalore, and is listed on the
// homepage and the video landing pages as well as its own project page.
const videoEntry = (item: WorkItem) => ({
  title: xmlText(item.title),
  description: xmlText(`${item.description} Video by Geetha Krishna, freelance video editor and graphic designer in Bangalore.`),
  thumbnail_loc: abs(item.thumb),
  content_loc: abs(item.src),
  duration: item.duration,
  publication_date: item.uploaded,
});
const videos = work.filter((item) => item.type === "video").map(videoEntry);

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${SITE_META.siteUrl}/`,
      lastModified: modified("index.html"),
      changeFrequency: "monthly",
      priority: 1,
      images: [abs("/gk/og.jpg"), abs("/gk/work/geetha-portrait.webp")],
      videos,
    },
    {
      url: `${SITE_META.siteUrl}/work`,
      lastModified: modified("work.html"),
      changeFrequency: "monthly",
      priority: 0.9,
      images: work.map((item) => abs(item.thumb)),
    },
    ...work.map((item) => ({
      url: `${SITE_META.siteUrl}/work/${item.slug}`,
      lastModified: modified(`work/${item.slug}.html`),
      changeFrequency: "yearly" as const,
      priority: 0.7,
      images: [abs(item.type === "video" ? item.thumb : item.src)],
      videos: item.type === "video" ? [videoEntry(item)] : undefined,
    })),
    {
      url: `${SITE_META.siteUrl}/about`,
      lastModified: modified("about.html"),
      changeFrequency: "yearly",
      priority: 0.7,
    },
    // Landing pages for "freelance graphic designer / logo designer / video editor" searches (Bangalore and worldwide)
    ...[
      { slug: "freelance-graphic-designer-bangalore", cats: ["Brand Identity", "Posters & Campaigns", "Editorial & Print"] },
      { slug: "freelance-video-editor-bangalore", cats: ["Video & Motion"] },
      // Location-free "hire a freelancer" pages for clients anywhere
      { slug: "freelance-graphic-designer", cats: ["Brand Identity", "Posters & Campaigns", "Editorial & Print"] },
      { slug: "freelance-logo-designer", cats: ["Brand Identity"] },
      { slug: "freelance-video-editor", cats: ["Video & Motion"] },
      { slug: "ai-ugc-ads", cats: ["Video & Motion"] },
      { slug: "freelancer-bangalore", cats: ["Brand Identity", "Posters & Campaigns", "Video & Motion"] },
      { slug: "ui-designer-bangalore", cats: ["Digital & Outdoor"] },
      { slug: "remote-graphic-designer", cats: ["Brand Identity", "Posters & Campaigns", "Video & Motion"] },
      { slug: "freelance-motion-graphic-designer-bangalore", cats: ["Video & Motion"] },
      { slug: "senior-graphic-designer-bangalore", cats: ["Brand Identity", "Posters & Campaigns", "Editorial & Print"] },
    ].map(({ slug, cats }) => ({
      url: `${SITE_META.siteUrl}/${slug}`,
      lastModified: modified(`${slug}.html`),
      changeFrequency: "monthly" as const,
      priority: 0.9,
      images: work.filter((item) => cats.includes(item.category)).slice(0, 6).map((item) => abs(item.thumb)),
      videos: cats.includes("Video & Motion") ? videos : undefined,
    })),
  ];
}
