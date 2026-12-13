import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ENTEROOM — 누구나 만드는 웹 방탈출 스튜디오',
  description: '코딩 없이 나만의 방탈출을 만들고 링크 하나로 친구들과 공유해 보세요.',
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
  openGraph: {
    title: 'ENTEROOM — 누구나 만드는 웹 방탈출 스튜디오',
    description: '코딩 없이 나만의 방탈출을 만들고 링크 하나로 바로 플레이해 보세요!',
    images: ['/logo.png'],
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
      </body>
    </html>
  );
}