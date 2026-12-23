import type { Metadata } from "next";
import { NewsView } from "@/components/news/NewsView";

export const metadata: Metadata = {
  title: "News",
  description: "Indian market headlines by topic, newest first, with a search across the news.",
};

export default function NewsPage() {
  return <NewsView />;
}
