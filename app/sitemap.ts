import type { MetadataRoute } from 'next';
import { profile } from '@/lib/profile';
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: profile.site, changeFrequency: 'weekly', priority: 1 },
    { url: profile.site + '/play', changeFrequency: 'monthly', priority: 0.8 },
  ];
}
