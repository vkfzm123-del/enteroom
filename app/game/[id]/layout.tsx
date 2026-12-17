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
    .select('title, description, genre, difficulty, author_name')
    .eq('id', id)
    .single();

  if (!data) {
    return {
      metadataBase: new URL('https://enteroom-kr.vercel.app'),
      title: 'ENTEROOM — 온라인 방탈출 & 인터랙티브 스토리',
      description: '직접 만들고 바로 플레이하는 웹 방탈출·스토리 스튜디오',
    };
  }

  const title = `${data.title} | ENTEROOM`;
  const desc =
    data.description?.trim() ||
    `${data.genre || '방탈출'} · 난이도 ${data.difficulty || '보통'} — 지금 바로 도전해 보세요!`;

  return {
    metadataBase: new URL('https://enteroom-kr.vercel.app'),
    title,
    description: desc,
    openGraph: {
      title,
      description: desc,
      type: 'website',
      siteName: 'ENTEROOM',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: desc,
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