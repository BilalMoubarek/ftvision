'use client';

import { useState } from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';

interface LoadMoreButtonProps<T> {
initialPage?: number;
totalPages: number;
fetchPage: (nextPage: number) => Promise<T[]>;
onLoaded: (newItems: T[], nextPage: number) => void;
label?: string;
loadingLabel?: string;
}

export default function LoadMoreButton<T>({
initialPage = 1,
totalPages,
fetchPage,
onLoaded,
label = 'عرض المزيد',
loadingLabel = 'جاري التحميل...',
}: LoadMoreButtonProps<T>) {
const [page, setPage] = useState(initialPage);
const [loading, setLoading] = useState(false);
const [error, setError] = useState<string | null>(null);

if (page >= totalPages) return null;

async function handleClick() {
if (loading || page >= totalPages) return;
setLoading(true);
setError(null);
const nextPage = page + 1;
try {
  const items = await fetchPage(nextPage);
  setPage(nextPage);
  onLoaded(items, nextPage);
} catch {
  setError('تعذر تحميل المزيد، حاول مرة أخرى.');
} finally {
  setLoading(false);
}
}

return (
<div className="mt-8 flex flex-col items-center gap-2">
  <button
    type="button"
    onClick={handleClick}
    disabled={loading}
    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 border border-slate-700 hover:border-orange-500 text-sm font-bold text-white disabled:opacity-60 transition cursor-pointer"
  >
    {loading ? (
      <>
        <Loader2 className="w-4 h-4 animate-spin text-orange-400" />
        <span>{loadingLabel}</span>
      </>
    ) : (
      <>
        <span>{label}</span>
        <ChevronDown className="w-4 h-4 text-orange-400" />
      </>
    )}
  </button>
  {error && <p className="text-xs text-red-400">{error}</p>}
</div>
);
}
