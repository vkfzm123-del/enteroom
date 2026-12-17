import type { Metadata } from 'next';
import { supabase } from '@/lib/supabase';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  const { data } = await supabase
    .from('games')
    .select('title, description, genre, difficulty, author_name, thumbnail_url, scenes')
    .eq('id', id)
    .single();

  if (!data) {
    return {
      metadataBase: new URL('https://enteroom-kr.vercel.app'),
      title: 'ENTEROOM — 누구나 만드는 웹 방탈출 · 스토리 게임',
      description: '코딩 없이 방탈출, 추리, 선택지 스토리 게임을 만들고 바로 플레이해 보세요.',
    };
  }

  const title = `${data.title} | ENTEROOM`;
  const desc =
    data.description?.trim() ||
    `${data.genre || '방탈출'} · 난이도 ${data.difficulty || '보통'} — 지금 바로 도전해 보세요!`;

  const scenes = Array.isArray(data.scenes)
    ? (data.scenes as Array<{ backgroundUrl?: string }>)
    : [];
  const rawThumb = data.thumbnail_url || scenes[0]?.backgroundUrl || '';
  const thumbUrl =
    rawThumb.startsWith('http://') || rawThumb.startsWith('https://')
      ? rawThumb
      : '';

  return {
    metadataBase: new URL('https://enteroom-kr.vercel.app'),
    title,
    description: desc,
    openGraph: {
      title,
      description: desc,
      type: 'website',
      siteName: 'ENTEROOM',
      ...(thumbUrl ? { images: [{ url: thumbUrl, alt: data.title }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: desc,
      ...(thumbUrl ? { images: [thumbUrl] } : {}),
    },
  };
}

export default function GameDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}