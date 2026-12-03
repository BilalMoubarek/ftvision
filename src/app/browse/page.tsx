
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

import Link from 'next/link';
import { Star, Play, LayoutGrid } from 'lucide-react';
import { tmdb } from '@/lib/tmdb';

interface BrowsePageProps {
searchParams: Promise<{ type?: string; genre?: string }>;
}

interface MediaItem {
id: number;
title?: string;
name?: string;
poster_path?: string | null;
vote_average?: number;
media_type?: string;
}

export default async function BrowsePage({ searchParams }: BrowsePageProps) {
const resolvedParams = await searchParams;
const mediaType = resolvedParams.type === 'tv' ? 'tv' : 'movie';

const rawItems =
mediaType === 'tv'
  ? await tmdb.getTrending('tv')
  : await tmdb.getMovies();

const items: MediaItem[] = Array.isArray(rawItems) ? rawItems : [];

return (
<main className="max-w-[1500px] mx-auto px-4 py-8 space-y-8 text-white" dir="rtl">
  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
    <div className="flex items-center gap-3">
      <LayoutGrid className="w-6 h-6 text-orange-500" />
      <h1 className="text-xl font-black">
        {mediaType === 'tv' ? 'تصفح المسلسلات والبرامج' : 'تصفح الأفلام والتصنيفات'}
      </h1>
    </div>

    <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800">
      <Link
        href="/browse?type=movie"
        className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
          mediaType === 'movie'
            ? 'bg-orange-500 text-slate-950 font-black'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        أفلام
      </Link>
      <Link
        href="/browse?type=tv"
        className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
          mediaType === 'tv'
            ? 'bg-orange-500 text-slate-950 font-black'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        مسلسلات
      </Link>
    </div>
  </div>

  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
    {items.map((item) => {
      const title = item.title || item.name || 'بدون عنوان';
      const poster = item.poster_path
        ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
        : '';
      const resolvedType = item.media_type === 'tv' ? 'tv' : mediaType;
      return (
        <Link
          key={item.id}
          href={`/watch/${resolvedType}/${item.id}`}
          className="group relative bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-orange-500/60 transition shadow-lg block"
        >
          <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-950">
            {typeof item.vote_average === 'number' && item.vote_average > 0 && (
              <span className="absolute top-2 left-2 z-10 bg-black/80 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {item.vote_average.toFixed(1)}
              </span>
            )}
            {poster ? (
              <img
                src={poster}
                alt={title}
                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
                لا توجد صورة
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-90" />
            <div className="absolute bottom-2 right-2 left-2 flex items-center justify-between gap-2">
              <span className="text-xs font-black text-white line-clamp-1">{title}</span>
              <Play className="w-4 h-4 text-orange-500 shrink-0" />
            </div>
          </div>
        </Link>
      );
    })}
  </div>
</main>
);
}
