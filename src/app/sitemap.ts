import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
const baseUrl = 'https://ftvision-cinema.vercel.app';
const routes = ['', '/terms', '/privacy', '/cookies', '/dmca'];
const now = new Date();

return routes.map((route) => ({
url: `${baseUrl}${route}`,
lastModified: now,
changeFrequency: route === '' ? 'daily' : 'monthly',
priority: route === '' ? 1 : 0.5,
}));
}
