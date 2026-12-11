import type { MetadataRoute } from "next";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://ftvision.cv";
  const now = new Date();

  const staticRoutes = [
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
    changeFrequency: "daily" as const,
    priority: route === "" ? 1.0 : route === "/series" || route === "/anime" ? 0.8 : 0.5,
  }));

  const apiKey = (
    process.env.TMDB_API_KEY ||
    process.env.NEXT_PUBLIC_TMDB_API_KEY ||
    ""
  ).trim();

  if (!apiKey) {
    return staticRoutes;
  }

  try {
    const [moviesRes, tvRes] = await Promise.all([
      fetch(`https://api.themoviedb.org/3/trending/movie/week?api_key=${encodeURIComponent(apiKey)}`, {
        next: { revalidate: 3600 },
      }),
      fetch(`https://api.themoviedb.org/3/trending/tv/week?api_key=${encodeURIComponent(apiKey)}`, {
        next: { revalidate: 3600 },
      }),
    ]);

    const dynamicEntries: MetadataRoute.Sitemap = [];

    if (moviesRes.ok) {
      const moviesData = await moviesRes.json();
      for (const m of Array.isArray(moviesData?.results) ? moviesData.results.slice(0, 40) : []) {
        if (m?.id) {
          dynamicEntries.push({
            url: `${baseUrl}/watch/movie/${m.id}`,
            lastModified: now,
            changeFrequency: "daily",
            priority: 0.7,
          });
        }
      }
    }

    if (tvRes.ok) {
      const tvData = await tvRes.json();
      for (const t of Array.isArray(tvData?.results) ? tvData.results.slice(0, 40) : []) {
        if (t?.id) {
          dynamicEntries.push({
            url: `${baseUrl}/watch/tv/${t.id}`,
            lastModified: now,
            changeFrequency: "daily",
            priority: 0.7,
          });
        }
      }
    }

    return [...staticRoutes, ...dynamicEntries];
  } catch {
    return staticRoutes;
  }
}
