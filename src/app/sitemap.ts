import { MetadataRoute } from 'next';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
const baseUrl = 'https://ftvision-cinema.vercel.app';

const routes = ['', '/privacy', '/terms', '/cookies', '/dmca'].map((route) => ({
url: `${baseUrl}${route}`,
lastModified: new Date(),
changeFrequency: 'daily' as const,
priority: route === '' ? 1.0 : 0.5,
}));

return routes;
}
