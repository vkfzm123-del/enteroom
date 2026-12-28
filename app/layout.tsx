import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://enteroom-kr.vercel.app'),
  title: 'ENTEROOM - 누구나 만드는 웹 방탈출·스토리 게임',
  description:
    '코딩 없이 방탈출, 추리, 선택지 스토리 게임을 만들고 링크 하나로 친구들과 바로 플레이해 보세요.',
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
  openGraph: {
    title: 'ENTEROOM - 누구나 만드는 웹 방탈출 · 스토리 게임',
    description:
      '코딩 없이 방탈출, 추리, 선택지 스토리 게임을 만들고 링크 하나로 바로 플레이해 보세요!',
    type: 'website',
    siteName: 'ENTEROOM',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ENTEROOM - 누구나 만드는 웹 방탈출 · 스토리 게임',
    description:
      '코딩 없이 방탈출, 추리, 선택지 스토리 게임을 만들고 링크 하나로 바로 플레이해 보세요!',
  },
  verification: {
    google: 'fW5za33V3Y_zKhi6zhb32O8vwDQC6W1ur1e3FD9QJiA',
    other: {
      'naver-site-verification': 'e10247eb969ffe159fee7597139031030e6c08ac',
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="bg-slate-950 text-slate-100 antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}