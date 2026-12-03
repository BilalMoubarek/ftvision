import Link from 'next/link';
import { Star, Play, Compass, Film } from 'lucide-react';
import { tmdb, type TmdbMedia } from '@/lib/tmdb';

interface SearchPageProps {
searchParams: Promise<{ q?: string; type?: string }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
const resolvedParams = await searchParams;
const query = resolvedParams.q?.trim() || '';

const rawResults = query
? await tmdb.search(query)
: await tmdb.getTrending('all');

const results: TmdbMedia[] = Array.isArray(rawResults) ? rawResults : [];

return (
<main className="max-w-[1500px] mx-auto px-4 py-8 space-y-8 text-white" dir="rtl">
  <div className="border-b border-slate-800 pb-5 flex items-center justify-between gap-4">
    <div className="flex items-center gap-3">
      <Compass className="w-6 h-6 text-orange-500" />
      <h1 className="text-xl font-black">
        {query ? `نتائج البحث عن: "${query}"` : 'استكشاف العروض والتريند الحالي'}
      </h1>
    </div>
  </div>

  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
    {results.map((item) => {
      const title = item.title || item.name || item.original_title || item.original_name || 'بدون عنوان';
      const imagePath = item.poster_path || item.backdrop_path || '';
      const poster = imagePath ? `https://image.tmdb.org/t/p/w500${imagePath}` : '';
      const mediaType = item.media_type === 'tv' ? 'tv' : 'movie';

      return (
        <Link
          key={`${mediaType}-${item.id}`}
          href={`/watch/${mediaType}/${item.id}`}
          className="group relative bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-orange-500/60 transition shadow-lg block"
        >
          <div className="relative aspect-[2/3] w-full overflow-hidden bg-gradient-to-b from-slate-800/80 to-slate-950">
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
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center text-slate-400">
                <Film className="w-7 h-7 text-orange-400/70" />
                <span className="text-xs font-bold line-clamp-2">{title}</span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent opacity-95" />
            <div className="absolute bottom-2.5 right-2.5 left-2.5 flex items-center justify-between gap-2">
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
