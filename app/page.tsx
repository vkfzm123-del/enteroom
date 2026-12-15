import { Header } from "@/components/landing/Header";
import { HeroBanner } from "@/components/landing/HeroBanner";
import { GameFeed } from "@/components/landing/GameFeed";

export default function HomePage() {
  return (
    <div className="min-h-full bg-slate-950">
      <Header />
      <HeroBanner />
      <GameFeed />
      <footer className="mt-16 border-t border-slate-800/80 bg-slate-950/60 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="text-center sm:text-left">
            <p className="font-bold text-slate-200">ENTEROOM — Story &amp; Puzzle Studio</p>
            <p className="mt-1 text-slate-500">
              불편 제보 · 기념일/이벤트 맞춤 방탈출 제작 및 제휴 문의를 환영합니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a
              href="https://pf.kakao.com/_xjdlDX/chat"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-lg bg-[#FEE500]/15 hover:bg-[#FEE500]/25 text-[#FEE500] border border-[#FEE500]/40 font-semibold transition-colors"
            >
              💬 카카오톡 1:1 문의·의뢰
            </a>
            <a
              href="https://ctee.kr/place/enteroom"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 font-semibold transition-colors"
            >
              ☕ 서버비 응원하기
            </a>
          </div>
        </div>
      </footer>
    </div>  
  );
}
