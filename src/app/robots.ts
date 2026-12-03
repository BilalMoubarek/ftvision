import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
const baseUrl = 'https://ftvision-cinema.vercel.app';
return {
rules: {
  userAgent: '*',
  allow: '/',
},
sitemap: `${baseUrl}/sitemap.xml`,
};
}
