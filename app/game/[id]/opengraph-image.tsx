import { ImageResponse } from 'next/og';
import { supabase } from '@/lib/supabase';

export const runtime = 'nodejs';
export const alt = 'ENTEROOM 방탈출 공유 카드';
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

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const { data } = await supabase
    .from('games')
    .select('title, description, genre, difficulty, author_name, thumbnail_url, scenes')
    .eq('id', id)
    .single();

  const title = data?.title?.trim() || 'ENTEROOM 방탈출';
  const description =
    data?.description?.trim() || '웹에서 바로 즐기는 인터랙티브 방탈출 & 스토리';
  const genre = data?.genre || '방탈출';
  const difficulty = data?.difficulty || '보통';
  const author = data?.author_name?.trim() || '크리에이터';

  const scenes = Array.isArray(data?.scenes)
    ? (data.scenes as Array<{ backgroundUrl?: string; sceneType?: string }>)
    : [];
  const rawBg = data?.thumbnail_url || scenes[0]?.backgroundUrl || '';
  const isSupportedBg =
    (rawBg.startsWith('http://') || rawBg.startsWith('https://')) &&
    !rawBg.toLowerCase().includes('.webp');
  const bgUrl = isSupportedBg ? rawBg : '';

  const isStoryOnly =
    scenes.length > 0 && scenes.every((s) => s.sceneType === 'story');
  const modeLabel = isStoryOnly ? '스토리 모드' : '방탈출';

  const textForFont = `ENTEROOM ${title} ${description} ${genre} 난이도 ${difficulty} ${modeLabel} 제작 ${author} 지금 바로 도전하기 →`;
  const fontData = await loadKoreanFont(textForFont);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          background:
            'linear-gradient(135deg, #020617 0%, #0f172a 50%, #1e1b4b 100%)',
          color: '#f8fafc',
          padding: '52px 60px',
          fontFamily: fontData ? '"NotoSansKR", sans-serif' : 'sans-serif',
        }}
      >
        {bgUrl && (
          <img
            src={bgUrl}
            alt=""
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '1200px',
              height: '630px',
              objectFit: 'cover',
              opacity: 0.35,
            }}
          />
        )}

        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: 'flex',
            background:
              'linear-gradient(135deg, rgba(2,6,23,0.9) 0%, rgba(15,23,42,0.72) 55%, rgba(2,6,23,0.92) 100%)',
          }}
        />

        {/* Top Badges */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                display: 'flex',
                padding: '8px 18px',
                borderRadius: '999px',
                backgroundColor: '#0ea5e9',
                color: '#020617',
                fontSize: '20px',
                fontWeight: 700,
              }}
            >
              ENTEROOM
            </div>
            <div
              style={{
                display: 'flex',
                padding: '8px 18px',
                borderRadius: '999px',
                backgroundColor: 'rgba(15, 23, 42, 0.85)',
                border: '1px solid rgba(148, 163, 184, 0.35)',
                color: '#e2e8f0',
                fontSize: '20px',
                fontWeight: 700,
              }}
            >
              {genre}
            </div>
            <div
              style={{
                display: 'flex',
                padding: '8px 18px',
                borderRadius: '999px',
                backgroundColor: 'rgba(245, 158, 11, 0.18)',
                border: '1px solid rgba(251, 191, 36, 0.45)',
                color: '#fde68a',
                fontSize: '20px',
                fontWeight: 700,
              }}
            >
              난이도 {difficulty}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              padding: '8px 18px',
              borderRadius: '999px',
              backgroundColor: 'rgba(217, 70, 239, 0.2)',
              border: '1px solid rgba(232, 121, 249, 0.45)',
              color: '#f5d0fe',
              fontSize: '20px',
              fontWeight: 700,
            }}
          >
            {modeLabel}
          </div>
        </div>

        {/* Center Title & Description */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            position: 'relative',
            maxWidth: '1040px',
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: title.length > 20 ? '54px' : '64px',
              fontWeight: 700,
              lineHeight: 1.2,
              color: '#ffffff',
            }}
          >
            {title.length > 36 ? `${title.slice(0, 36)}...` : title}
          </div>
          <div
            style={{
              display: 'flex',
              fontSize: '26px',
              lineHeight: 1.45,
              color: '#cbd5e1',
            }}
          >
            {description.length > 72 ? `${description.slice(0, 72)}...` : description}
          </div>
        </div>

        {/* Bottom Footer */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            position: 'relative',
            borderTop: '1px solid rgba(148, 163, 184, 0.25)',
            paddingTop: '24px',
          }}
        >
          <div style={{ display: 'flex', fontSize: '22px', color: '#94a3b8' }}>
            제작 · {author}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 24px',
              borderRadius: '14px',
              backgroundColor: '#f59e0b',
              color: '#020617',
              fontSize: '22px',
              fontWeight: 700,
            }}
          >
            지금 바로 도전하기 →
          </div>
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