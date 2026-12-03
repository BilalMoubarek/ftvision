'use client';

import { useState, type ReactNode } from 'react';
import LoadMoreButton from './LoadMoreButton';

interface CatalogWithLoadMoreProps<T extends { id: number | string }> {
initialItems: T[];
totalPages: number;
fetchPage: (nextPage: number) => Promise<T[]>;
renderGrid: (items: T[]) => ReactNode;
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
fetchPage,
renderGrid,
}: CatalogWithLoadMoreProps<T>) {
const [items, setItems] = useState<T[]>(initialItems);

return (
<div>
  {renderGrid(items)}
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
