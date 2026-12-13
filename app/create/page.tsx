'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function CreatePage() {
  const router = useRouter();

  const [storyText, setStoryText] = useState('');
  const [mode, setMode] = useState<'rewrite' | 'keep'>('rewrite');
  const [genre, setGenre] = useState('공포/미스터리');
  const [sceneCount, setSceneCount] = useState('standard');
  const [puzzleLevel, setPuzzleLevel] = useState(3);

  const genres = [
    { id: '공포/미스터리', name: '공포 / 미스터리', emoji: '👻' },
    { id: '감성/로맨스', name: '감성 / 로맨스', emoji: '💌' },
    { id: '코믹/일상', name: '코믹 / 일상', emoji: '🤣' },
    { id: 'SF/판타지', name: 'SF / 판타지', emoji: '🚀' },
    { id: '하드보일드 추리', name: '하드보일드 추리', emoji: '🕵️‍♂️' },
  ];

  const sceneCounts = [
    { id: 'short', label: '초단편', desc: '3~5 씬' },
    { id: 'standard', label: '표준', desc: '6~10 씬' },
    { id: 'long', label: '장편', desc: '11 씬 이상' },
  ];

  const puzzleLevels = [
    { level: 1, label: '1단계', desc: '스토리 중심' },
    { level: 2, label: '2단계', desc: '캐주얼' },
    { level: 3, label: '3단계', desc: '밸런스' },
    { level: 4, label: '4단계', desc: '추리 강조' },
    { level: 5, label: '5단계', desc: '하드코어' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const config = { storyText, mode, genre, sceneCount, puzzleLevel };
    sessionStorage.setItem('story_creation_config', JSON.stringify(config));
    router.push('/create/loading');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 flex justify-center">
      <div className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl space-y-8">
        <div>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="text-xs text-slate-400 hover:text-white mb-4 flex items-center gap-1 cursor-pointer"
          >
            ← 메인으로 돌아가기
          </button>
          <h1 className="text-2xl font-bold text-white">AI 방탈출 스토리 생성하기</h1>
          <p className="text-sm text-slate-400 mt-1">
            스토리 아이디어를 입력하고 옵션을 선택하면 AI가 상호작용 가능한 방탈출 씬을 만들어 드립니다.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">제작 방식</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode('rewrite')}
                className={'p-3.5 rounded-xl border text-left text-xs transition-all cursor-pointer ' + (mode === 'rewrite' ? 'border-indigo-500 bg-indigo-950/60 text-white font-medium ring-1 ring-indigo-500' : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700')}
              >
                <div className="font-bold text-slate-100 mb-1">✨ AI 각색 및 퍼즐 보완 (추천)</div>
                <div className="text-[11px] text-slate-400">AI가 개연성을 보완하고 트릭과 자물쇠를 배치합니다.</div>
              </button>
              <button
                type="button"
                onClick={() => setMode('keep')}
                className={'p-3.5 rounded-xl border text-left text-xs transition-all cursor-pointer ' + (mode === 'keep' ? 'border-indigo-500 bg-indigo-950/60 text-white font-medium ring-1 ring-indigo-500' : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700')}
              >
                <div className="font-bold text-slate-100 mb-1">📝 원문 고수</div>
                <div className="text-[11px] text-slate-400">입력한 대사와 스토리를 그대로 분할하여 제작합니다.</div>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">스토리 입력</label>
            <textarea
              required
              rows={5}
              value={storyText}
              onChange={(e) => setStoryText(e.target.value)}
              placeholder="스토리의 개요나 인물 대사, 단서 아이디어를 자유롭게 입력하세요."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">장르 선택</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {genres.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGenre(g.id)}
                  className={'p-3 rounded-xl border text-left text-xs flex items-center gap-2 transition-all cursor-pointer ' + (genre === g.id ? 'border-indigo-500 bg-indigo-950/60 text-white font-bold ring-1 ring-indigo-500' : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700')}
                >
                  <span className="text-base">{g.emoji}</span>
                  <span>{g.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">분량 선택</label>
            <div className="grid grid-cols-3 gap-2.5">
              {sceneCounts.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSceneCount(s.id)}
                  className={'p-3 rounded-xl border text-center transition-all cursor-pointer ' + (sceneCount === s.id ? 'border-indigo-500 bg-indigo-950/60 text-white ring-1 ring-indigo-500' : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700')}
                >
                  <div className="font-bold text-xs text-slate-200">{s.label}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{s.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">퍼즐 난이도 / 추리 성향</label>
              <span className="text-xs text-indigo-400 font-bold">{puzzleLevel}단계</span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {puzzleLevels.map((p) => (
                <button
                  key={p.level}
                  type="button"
                  onClick={() => setPuzzleLevel(p.level)}
                  className={'p-2.5 rounded-xl border text-center transition-all cursor-pointer ' + (puzzleLevel === p.level ? 'border-indigo-500 bg-indigo-600 text-white font-bold ring-2 ring-indigo-400' : 'border-slate-800 bg-slate-950/50 text-slate-400 hover:border-slate-700')}
                >
                  <div className="text-xs font-bold">{p.level}단계</div>
                  <div className="text-[9px] opacity-70 mt-0.5 truncate hidden sm:block">{p.label}</div>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg transition-all text-sm mt-6 cursor-pointer"
          >
            AI로 방탈출 초안 생성하기 →
          </button>
        </form>
      </div>
    </div>
  );
}