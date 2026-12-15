'use client';

import React, { useState } from 'react';
import Link from 'next/link';

const PROMPT_MAIN = `나는 'ENTEROOM'이라는 웹 방탈출 제작 툴로 나만의 방탈출 게임을 만들려고 해.
아래 조건에 맞춰서 스토리, 배경 이미지 생성용 영어 프롬프트, 핀 배치, 퍼즐 정답, 힌트까지 한 번에 설계해 줘.

[내가 원하는 설정]
- 테마/분위기: (예: 학교 괴담 / 편의점 알바 / 마법사의 탑 / 회사 탈출)
- 씬(장면) 개수: (예: 3개)
- 난이도: (쉬움 / 보통 / 어려움)
- 추가하고 싶은 요소: (예: 시계 단서, 친구 이름 000 등장 등)

[반드시 지켜야 할 ENTEROOM 제작 규격]
1. 각 씬마다 배경 이미지 생성용 **영어 프롬프트**를 써줘. (세로형 4:5 비율, 단서로 쓸 사물들이 그림에 명확히 보이도록 묘사, 글자/워터마크 제외)
2. 각 씬에 들어갈 핀을 3종류로 나눠서 위치(예: 책상 왼쪽, 벽 오른쪽)와 내용을 적어줘.
   - 🔍 단서 핀: 이름, 플레이어에게 보여줄 설명
   - 🔒 자물쇠 핀: 이름, 퀴즈 질문, **정확한 정답(숫자 또는 짧은 단어)**, 문제 힌트, 해제 메시지
   - 🚪 이동 핀: 이름, 이동할 씬 번호
3. 마지막 탈출 자물쇠 1개에는 반드시 **[최종 탈출 엔딩]**이라고 표시해 줘.
4. 각 씬마다 플레이어에게 제공할 **💡 씬 힌트 1줄**도 같이 써줘.
5. 추천 BGM 장르(추리·미스터리 / 공포·스릴러 / 유머·일상 / 판타지·SF / 긴박감)도 골라줘.`;

const PROMPT_GIFT = `친구나 연인에게 카카오톡으로 링크를 보내서 플레이하게 할 깜짝 이벤트 방탈출을 만들고 싶어.
아래 정보를 바탕으로 가볍고 재미있는 2씬짜리 방탈출을 짜줘!

[주인공 정보]
- 대상/관계: (예: 10년 지기 친구 민수 / 남자친구와의 1주년)
- 꼭 넣고 싶은 추억이나 TMI: (예: 우리가 처음 만난 날 0914, 같이 자주 가는 떡볶이집 이름)
- 분위기: (감동 편지형 / 유머·골탕 먹이기형)

[출력 형식]
- 게임 제목 & 한 줄 소개글
- 씬 1, 씬 2 각각의 배경 이미지 생성용 영어 프롬프트 (4:5 비율)
- 각 씬의 🔍 단서 핀 내용, 🚪 이동 핀 위치, 🔒 최종 자물쇠 질문·정답·해제 축하 메시지(편지)`;

export default function GuidePage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2200);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="text-sm font-semibold text-slate-300 hover:text-white">
            ← ENTEROOM 홈
          </Link>
          <Link
            href="/editor"
            className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
          >
            + 지금 바로 만들기
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-10">
        {/* Notice Banner */}
        <section className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/50 via-slate-900 to-slate-900 p-6 sm:p-8 space-y-4">
          <span className="inline-block rounded-full border border-indigo-400/40 bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-300">
            📢 ENTEROOM 공지 &amp; 이용 안내
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
            누구나 5분 만에 방탈출을 만들고 공유하는 공간
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            ENTEROOM은 코딩이나 복잡한 프로그램 없이 배경 이미지 위에 단서·자물쇠·이동 핀만 올려
            나만의 웹 방탈출을 만들 수 있는 무료 스튜디오입니다. 완성된 방은 링크 하나로 친구에게 바로 공유하거나
            커뮤니티에 공개해 다른 사람들의 후기를 받아볼 수 있어요.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
              <div className="font-bold text-sky-300">💻 제작은 PC · 플레이는 어디서나</div>
              <p className="text-slate-400 leading-relaxed">
                에디터는 PC 화면에 최적화되어 있으며, 완성된 게임은 스마트폰·PC 모두 100% 무료로 플레이할 수 있습니다.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
              <div className="font-bold text-amber-300">🔒 지인 전용 비공개 공유</div>
              <p className="text-slate-400 leading-relaxed">
                생일 편지, 친구 골탕, 팬덤 테스트처럼 지인끼리만 풀고 싶다면 배포 시 [링크 있는 사람만 플레이]를 체크하세요.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
              <div className="font-bold text-rose-300">🛡️ 저작권 &amp; 에티켓 준수</div>
              <p className="text-slate-400 leading-relaxed">
                직접 그리거나 AI로 생성한 이미지, 무료 에셋을 사용해 주세요. 불법·음란물·저작권 침해 작품은 삭제될 수 있습니다.
              </p>
            </div>
          </div>
        </section>

        {/* 4-Step Quick Guide */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-white">🛠️ 처음 만드는 분을 위한 4단계 요약</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1.5">
              <div className="text-sm font-bold text-white">1. 뼈대부터 쉽게 시작하기</div>
              <p className="text-slate-400 leading-relaxed">
                에디터 상단의 <strong className="text-amber-300">[📋 초보자 템플릿]</strong>을 누르면
                씬 이동·엔딩 자물쇠·효과음이 이미 연결된 뼈대를 바로 불러올 수 있어요.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1.5">
              <div className="text-sm font-bold text-white">2. 배경 이미지 &amp; BGM 넣기</div>
              <p className="text-slate-400 leading-relaxed">
                각 씬에 배경 사진을 올리고, 하단 바에서 분위기에 맞는 기본 BGM 5종 중 하나를 골라주세요.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1.5">
              <div className="text-sm font-bold text-white">3. 단서 · 자물쇠 · 이동 핀 배치</div>
              <p className="text-slate-400 leading-relaxed">
                우측 패널에서 핀을 추가해 그림 위로 드래그하세요. 마지막 자물쇠에는 꼭{' '}
                <strong className="text-amber-300">[🏆 탈출 성공 (엔딩)]</strong>을 체크해야 배포할 수 있어요!
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-1.5">
              <div className="text-sm font-bold text-white">4. 테스트 플레이 &amp; 배포</div>
              <p className="text-slate-400 leading-relaxed">
                실제 화면에선 핀이 투명하게 숨겨집니다. <strong className="text-sky-300">[▶ 테스트 플레이]</strong>로
                직접 깨본 뒤 배포해 보세요. 중간에 쉬고 싶을 땐 [임시저장] 후 마이페이지에서 이어 만들 수 있어요.
              </p>
            </div>
          </div>
        </section>

        {/* AI Prompt Templates */}
        <section className="space-y-5">
          <div>
            <h2 className="text-xl font-bold text-white">
              🤖 막막할 땐? AI에게 그대로 시키는 명령어 모음
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              사용하시는 AI(Gemini, ChatGPT 등)에 아래 문장을 복사해 넣고{' '}
              <strong className="text-amber-300">괄호 ( ) 안의 예시만 내 아이디어로 바꿔</strong> 입력해 보세요.
              배경 이미지용 영어 프롬프트까지 그대로 이미지 생성 AI에 넣으시면 바로 그림이 나옵니다!
            </p>
          </div>

          {/* Prompt 1 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-sky-300">
                  1. 정통 스토리 &amp; 퍼즐 전체 자동 기획용
                </h3>
                <p className="text-xs text-slate-400">
                  테마와 씬 개수만 정하면 스토리·그림 프롬프트·자물쇠 정답·힌트까지 한 번에 만들어줍니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('main', PROMPT_MAIN)}
                className="rounded-lg bg-sky-500 hover:bg-sky-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition-colors"
              >
                {copiedId === 'main' ? '✅ 복사 완료!' : '📋 명령어 복사'}
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs text-slate-300 leading-relaxed font-sans">
              {PROMPT_MAIN}
            </pre>
          </div>

          {/* Prompt 2 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-amber-300">
                  2. 친구 골탕 · 커플 기념일 편지용 (초단편 2씬)
                </h3>
                <p className="text-xs text-slate-400">
                  지인에게 카톡으로 보낼 유머·감동 이벤트 방탈출을 3분 만에 짜고 싶을 때 추천합니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('gift', PROMPT_GIFT)}
                className="rounded-lg bg-amber-500 hover:bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition-colors"
              >
                {copiedId === 'gift' ? '✅ 복사 완료!' : '📋 명령어 복사'}
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl border border-slate-800 bg-slate-950 p-4 text-xs text-slate-300 leading-relaxed font-sans">
              {PROMPT_GIFT}
            </pre>
          </div>
        </section>
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <span>💌</span>
            <span>개발자에게 한마디 · 맞춤 제작 &amp; 응원</span>
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            ENTEROOM을 이용하시면서 불편한 점이나 추가되었으면 하는 기능이 있다면 언제든 편하게
            알려주세요! 친구 생일·기념일·동아리·브랜드 홍보용 맞춤 방탈출 제작이나 제휴 문의도
            카카오톡 1:1 채팅으로 받고 있습니다. 사이트가 즐거우셨다면 서버비 응원(커피 한 잔 ☕)도
            큰 힘이 됩니다.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <a
              href="https://pf.kakao.com/_xjdlDX/chat"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#FEE500]/15 hover:bg-[#FEE500]/25 text-[#FEE500] border border-[#FEE500]/40 text-xs font-bold transition-colors"
            >
              💬 카카오톡 1:1 문의 · 제작 의뢰
            </a>
            <a
              href="https://ctee.kr/place/enteroom"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-bold transition-colors"
            >
              ☕ 크티에서 커피 한 잔 응원하기
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}