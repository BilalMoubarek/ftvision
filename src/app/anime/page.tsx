
export type ImportedTmdbItem = {
id: number;
type: "movie" | "tv";
title: string;
year?: string;
poster_path?: string;
};

export function loadImportedTmdb(filterType?: "movie" | "tv"): ImportedTmdbItem[] {
if (typeof window === "undefined") return [];
try {
const raw = localStorage.getItem("ftvision_tmdb_imported") || "[]";
const parsed = JSON.parse(raw);
if (!Array.isArray(parsed)) return [];
return parsed.filter((item) => item && item.id && (!filterType || item.type === filterType));
} catch {
return [];
}
}

import { tmdb } from '@/lib/tmdb';
import CatalogWithLoadMore from '@/components/CatalogWithLoadMore';
import { Sparkles } from 'lucide-react';

export default async function AnimePage() {
const initialAnime = await tmdb.getAnime(1);

async function loadMoreAnime(nextPage: number) {
'use server';
return await tmdb.getAnime(nextPage);
}

return (
<div className="space-y-6 pb-12">
  <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
    <Sparkles className="w-6 h-6 text-red-400" />
    <h1 className="text-2xl font-black text-white">الأنمي (Anime)</h1>
  </div>

  <CatalogWithLoadMore
    initialItems={initialAnime}
    totalPages={50}
    mediaType="tv"
    fetchPage={loadMoreAnime}
  />
</div>
);
}
