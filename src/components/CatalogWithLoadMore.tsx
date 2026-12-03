'use client';

import { useState } from 'react';
import LoadMoreButton from './LoadMoreButton';
import MovieCard from './MovieCard';

interface CatalogWithLoadMoreProps<T extends { id: number | string }> {
initialItems: T[];
totalPages: number;
mediaType: 'movie' | 'tv';
fetchPage: (nextPage: number) => Promise<T[]>;
}

function mergeUniqueById<T extends { id: number | string }>(prev: T[], next: T[]): T[] {
const seen = new Set(prev.map((item) => String(item.id)));
const merged = [...prev];
for (const item of next) {
const key = String(item.id);
if (!seen.has(key)) {
  seen.add(key);
  merged.push(item);
}
}
return merged;
}

export default function CatalogWithLoadMore<T extends { id: number | string }>({
initialItems,
totalPages,
mediaType,
fetchPage,
}: CatalogWithLoadMoreProps<T>) {
const [items, setItems] = useState<T[]>(initialItems);

return (
<div>
  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
    {items.map((item: any) => (
      <MovieCard key={item.id} item={item} type={item.media_type || mediaType} />
    ))}
  </div>
  <LoadMoreButton
    initialPage={1}
    totalPages={totalPages}
    fetchPage={fetchPage}
    onLoaded={(newItems) => {
      setItems((prev) => mergeUniqueById(prev, newItems));
    }}
  />
</div>
);
}
