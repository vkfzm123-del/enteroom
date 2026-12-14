import type { MetadataRoute } from 'next';
import { supabase } from '@/lib/supabase';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://enteroom-kr.vercel.app';

  const { data: games } = await supabase
    .from('games')
    .select('id, created_at')
    .eq('status', 'published')
    .eq('is_public', true);

  const gameEntries: MetadataRoute.Sitemap = (games || []).map((g) => ({
    url: `${baseUrl}/game/${g.id}`,
    lastModified: new Date(g.created_at),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    ...gameEntries,
  ];
}