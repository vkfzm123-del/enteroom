import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/mypage'],
    },
    sitemap: 'https://enteroom-kr.vercel.app/sitemap.xml',
  };
}