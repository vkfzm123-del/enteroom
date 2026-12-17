import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = 'ENTEROOM — 온라인 방탈출 & 인터랙티브 스토리 스튜디오';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

async function loadKoreanFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@700&text=${encodeURIComponent(
      text
    )}`;
    const cssRes = await fetch(cssUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1',
      },
    });
    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const match = css.match(/src:\s*url\(([^)]+)\)/);
    if (!match?.[1]) return null;
    const fontRes = await fetch(match[1]);
    if (!fontRes.ok) return null;
    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

export default async function Image() {
  const headline = '직접 만들고 바로 플레이하는';
  const sub = '웹 방탈출 · 추리 · 인터랙티브 스토리 스튜디오';
  const fontData = await loadKoreanFont(
    `ENTEROOM ${headline} ${sub} 노코드 에디터 · 무료 플레이 · enteroom-kr.vercel.app`
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background:
            'linear-gradient(135deg, #020617 0%, #0f172a 50%, #1e1b4b 100%)',
          color: '#ffffff',
          padding: '60px 68px',
          fontFamily: fontData ? '"NotoSansKR", sans-serif' : 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              padding: '10px 22px',
              borderRadius: '999px',
              backgroundColor: '#0ea5e9',
              color: '#020617',
              fontSize: '24px',
              fontWeight: 700,
            }}
          >
            ENTEROOM
          </div>
          <div style={{ display: 'flex', fontSize: '22px', color: '#94a3b8' }}>
            enteroom-kr.vercel.app
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ display: 'flex', fontSize: '58px', fontWeight: 700, lineHeight: 1.2 }}>
            {headline}
          </div>
          <div style={{ display: 'flex', fontSize: '32px', color: '#38bdf8', fontWeight: 700 }}>
            {sub}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            borderTop: '1px solid rgba(148, 163, 184, 0.25)',
            paddingTop: '24px',
            fontSize: '22px',
            color: '#cbd5e1',
          }}
        >
          <div style={{ display: 'flex' }}>노코드 에디터</div>
          <div style={{ display: 'flex', color: '#475569' }}>·</div>
          <div style={{ display: 'flex' }}>설치 없이 바로 플레이</div>
          <div style={{ display: 'flex', color: '#475569' }}>·</div>
          <div style={{ display: 'flex' }}>100% 무료</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: fontData
        ? [
            {
              name: 'NotoSansKR',
              data: fontData,
              style: 'normal',
              weight: 700,
            },
          ]
        : undefined,
    }
  );
}