import type { MetadataRoute } from "next";

export const revalidate = 3600;

async function fetchTmdbIds(url: string): Promise<number[]> {
  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.results)
      ? data.results.map((item: any) => Number(item?.id)).filter((id: number) => Number.isFinite(id) && id > 0)
      : [];
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://ftvision.cv";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/series",
    "/anime",
    "/explore",
    "/browse",
    "/privacy",
    "/terms",
    "/cookies",
    "/dmca",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: route === "" ? 1.0 : route === "/series" || route === "/anime" ? 0.85 : 0.5,
  }));

  const apiKey = (
    process.env.TMDB_API_KEY ||
    process.env.NEXT_PUBLIC_TMDB_API_KEY ||
    ""
  ).trim();

  if (!apiKey) return staticRoutes;

  const pages = Array.from({ length: 15 }, (_, i) => i + 1);
  const requests: Promise<number[]>[] = [];

  for (const page of pages) {
    requests.push(
      fetchTmdbIds(`https://api.themoviedb.org/3/movie/popular?api_key=${encodeURIComponent(apiKey)}&page=${page}`),
      fetchTmdbIds(`https://api.themoviedb.org/3/movie/top_rated?api_key=${encodeURIComponent(apiKey)}&page=${page}`),
      fetchTmdbIds(`https://api.themoviedb.org/3/tv/popular?api_key=${encodeURIComponent(apiKey)}&page=${page}`),
      fetchTmdbIds(`https://api.themoviedb.org/3/discover/tv?api_key=${encodeURIComponent(apiKey)}&with_genres=16&sort_by=popularity.desc&page=${page}`)
    );
  }

  const results = await Promise.all(requests);
  const movieIds = new Set<number>();
  const tvIds = new Set<number>();

  results.forEach((ids, idx) => {
    const isMovie = idx % 4 === 0 || idx % 4 === 1;
    for (const id of ids) {
      if (isMovie) movieIds.add(id);
      else tvIds.add(id);
    }
  });

  const dynamicRoutes: MetadataRoute.Sitemap = [
    ...Array.from(movieIds).map((id) => ({
      url: `${baseUrl}/watch/movie/${id}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...Array.from(tvIds).map((id) => ({
      url: `${baseUrl}/watch/tv/${id}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];

  return [...staticRoutes, ...dynamicRoutes];
}
