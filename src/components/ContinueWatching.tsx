'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Play, Trash2, Film } from 'lucide-react';

interface HistoryItem {
  id: number | string;
  type?: 'movie' | 'tv';
  mediaType?: 'movie' | 'tv';
  title?: string;
  name?: string;
  poster_path?: string | null;
  posterPath?: string | null;
  poster?: string | null;
  backdrop_path?: string | null;
  season?: number;
  episode?: number;
}


export function saveWatchHistory(entry: HistoryItem) {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem("ftvision_history") || "[]";
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [];
    const filtered = list.filter((x: HistoryItem) => String(x.id) !== String(entry.id) || (x.mediaType || x.type) !== (entry.mediaType || entry.type));
    window.localStorage.setItem("ftvision_history", JSON.stringify([entry, ...filtered].slice(0, 24)));
    window.dispatchEvent(new Event("FTVision-history-updated"));
  } catch {}
}

export default function ContinueWatching() {
  const [items, setItems] = useState<HistoryItem[]>([]);

  const loadHistory = () => {
    try {
      const raw = localStorage.getItem('ftvision_history') || '[]';
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        setItems(parsed);
      }
    } catch {
      setItems([]);
    }
  };

  useEffect(() => {
    loadHistory();
    window.addEventListener('storage', loadHistory);
    window.addEventListener('FTVision-history-updated', loadHistory);
    return () => {
      window.removeEventListener('storage', loadHistory);
      window.removeEventListener('FTVision-history-updated', loadHistory);
    };
  }, []);

  const clearHistory = () => {
    localStorage.removeItem('ftvision_history');
    setItems([]);
  };

  if (items.length === 0) return null;

  return (
    <section className="space-y-4 my-8" dir="rtl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Play className="w-5 h-5 text-orange-500 fill-orange-500" />
          <h2 className="text-lg sm:text-xl font-black text-white">متابعة المشاهدة</h2>
        </div>
        <button
          onClick={clearHistory}
          className="text-xs text-slate-400 hover:text-red-400 flex items-center gap-1 transition"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>مسح السجل</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {items.map((item, idx) => {
          const mediaType = item.mediaType || item.type || 'movie';
          const title = item.title || item.name || 'عرض';
          
          const rawPath = item.poster_path || item.posterPath || item.poster || item.backdrop_path || '';
          let imageSrc = '';
          if (rawPath) {
            imageSrc = rawPath.startsWith('http') ? rawPath : `https://image.tmdb.org/t/p/w500${rawPath}`;
          }

          return (
            <Link
              key={`${item.id}-${idx}`}
              href={`/watch/${mediaType}/${item.id}`}
              className="group relative bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-orange-500/60 transition shadow-lg block"
            >
              <div className="relative aspect-[2/3] w-full bg-slate-950 overflow-hidden">
                {imageSrc ? (
                  <img
                    src={imageSrc}
                    alt={title}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center text-slate-500 bg-slate-900">
                    <Film className="w-8 h-8 text-orange-500/50 mb-2" />
                    <span className="text-[11px] font-bold text-slate-300 line-clamp-2">{title}</span>
                  </div>
                )}

                {item.type === "tv" && (
                  <span className="absolute top-2 left-2 z-10 bg-orange-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-md">
                    S{String(item.season || 1).padStart(2, "0")}E{String(item.episode || 1).padStart(2, "0")}
                  </span>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent opacity-90" />
                
                <div className="absolute bottom-2.5 right-2.5 left-2.5 flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-white truncate">{title}</span>
                  <Play className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
