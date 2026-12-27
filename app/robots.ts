import type {MetadataRoute} from 'next';
import {profile} from '@/lib/profile';
import {OWNER_STUDIO_PATH} from '@/lib/owner';
export default function robots(): MetadataRoute.Robots {return {rules: {userAgent: '*', allow: '/', disallow: ['/api/', OWNER_STUDIO_PATH]}, sitemap: `${profile.site}/sitemap.xml`};}
