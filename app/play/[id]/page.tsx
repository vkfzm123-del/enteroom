'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type PinType = 'clue' | 'lock' | 'move';

interface Pin {
  id: string;
  name: string;
  type: PinType;
  x: number;
  y: number;
  description: string;
  popupImageUrl?: string;
  quizQuestion?: string;
  quizAnswer?: string;
  hint?: string;
  unlockMessage?: string;
  isEnding?: boolean;
  targetSceneId?: string;
  soundUrl?: string;
  soundTitle?: string;
}

interface Scene {
  id: string;
  title: string;
  backgroundUrl: string;
  hint?: string;
  bgmUrl?: string;
  bgmTitle?: string;
  pins: Pin[];
}

interface GameRecord {
  id: string;
  title: string;
  description?: string | null;
  author_name?: string | null;
  scenes: Scene[];
}

const playSynthPreset = (presetUrl: string) => {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);

  if (presetUrl === 'synth:sfx-clue') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (presetUrl === 'synth:sfx-lock') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.setValueAtTime(660, now + 0.08);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.start(now);
    osc.stop(now + 0.26);
  } else if (presetUrl === 'synth:sfx-move') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(330, now + 0.18);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.start(now);
    osc.stop(now + 0.34);
  } else {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(196, now);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.start(now);
    osc.stop(now + 0.65);
  }
};

export default function PlayGamePage() {
  const params = useParams();
  const gameId = typeof params?.id === 'string' ? params.id : '';

  const [game, setGame] = useState<GameRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [currentSceneId, setCurrentSceneId] = useState<string>('');
  const [activePin, setActivePin] = useState<Pin | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [unlockedPinIds, setUnlockedPinIds] = useState<string[]>([]);
  const [isMuted, setIsMuted] = useState(false);

  const [isSceneHintOpen, setIsSceneHintOpen] = useState(false);
  const [isLockHintOpen, setIsLockHintOpen] = useState(false);
  const [hintUsedCount, setHintUsedCount] = useState(0);
  const [revealedHintKeys, setRevealedHintKeys] = useState<string[]>([]);

  const [startTime, setStartTime] = useState<number>(Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isEscaped, setIsEscaped] = useState(false);
  const [clearSeconds, setClearSeconds] = useState(0);

  const bgmRef = useRef<HTMLAudioElement | null>(null);
  const playCountedRef = useRef(false);
  const clearCountedRef = useRef(false);
  const [copiedResult, setCopiedResult] = useState(false);

  useEffect(() => {
    if (!gameId) return;
    let cancelled = false;

    const fetchGame = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('games')
        .select('id, title, description, author_name, scenes')
        .eq('id', gameId)
        .single();

      if (cancelled) return;
      if (error || !data) {
        setErrorMsg('방탈출 게임을 찾을 수 없습니다.');
        setLoading(false);
        return;
      }

      const loaded = data as GameRecord;
      setGame(loaded);
      if (loaded.scenes?.length > 0) {
        setCurrentSceneId(loaded.scenes[0].id);
      }
      setStartTime(Date.now());
      if (!playCountedRef.current) {
        playCountedRef.current = true;
        supabase.rpc('increment_play_count', { target_game_id: gameId });
      }
      setLoading(false);
    };

    fetchGame();
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  useEffect(() => {
    if (loading || !game || isEscaped) return;
    const timer = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, game, isEscaped, startTime]);

  const currentScene =
    game?.scenes.find((s) => s.id === currentSceneId) || game?.scenes[0];

  useEffect(() => {
    if (bgmRef.current) {
      bgmRef.current.pause();
      bgmRef.current = null;
    }
    if (isMuted || !currentScene?.bgmUrl || currentScene.bgmUrl.startsWith('synth:')) {
      return;
    }
    const audio = new Audio(currentScene.bgmUrl);
    audio.loop = true;
    audio.volume = 0.45;
    audio.play().catch(() => { });
    bgmRef.current = audio;

    return () => {
      audio.pause();
    };
  }, [currentScene?.bgmUrl, isMuted]);

  const playSfx = (url?: string) => {
    if (isMuted || !url) return;
    if (url.startsWith('synth:')) {
      playSynthPreset(url);
      return;
    }
    const audio = new Audio(url);
    audio.volume = 0.7;
    audio.play().catch(() => { });
  };

  const revealHint = (hintKey: string) => {
    if (!revealedHintKeys.includes(hintKey)) {
      setRevealedHintKeys((prev) => [...prev, hintKey]);
      setHintUsedCount((c) => c + 1);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}분 ${String(s).padStart(2, '0')}초` : `${s}초`;
  };

  const handlePinClick = (pin: Pin) => {
    setFeedback(null);
    setPasswordInput('');
    setIsLockHintOpen(false);
    playSfx(pin.soundUrl);

    if (pin.type === 'move') {
      const dest = game?.scenes.find((s) => s.id === pin.targetSceneId);
      if (dest) {
        setCurrentSceneId(dest.id);
        setActivePin(null);
        setIsSceneHintOpen(false);
      }
      return;
    }

    if (
      pin.type === 'lock' &&
      !pin.isEnding &&
      pin.targetSceneId &&
      unlockedPinIds.includes(pin.id)
    ) {
      const destScene = game?.scenes.find((s) => s.id === pin.targetSceneId);
      if (destScene) {
        if (!pin.soundUrl) {
          playSfx('/audio/sfx/sfx-door.mp3');
        }
        setCurrentSceneId(destScene.id);
        setActivePin(null);
        setIsSceneHintOpen(false);
        return;
      }
    }

    setActivePin(pin);
  };

  const handleLockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePin || activePin.type !== 'lock') return;
    const expected = (activePin.quizAnswer || '').trim().toLowerCase();
    const actual = passwordInput.trim().toLowerCase();

    if (expected && actual === expected) {
      if (!unlockedPinIds.includes(activePin.id)) {
        setUnlockedPinIds((prev) => [...prev, activePin.id]);
      }
      setFeedback({
        type: 'success',
        message: activePin.unlockMessage || '정답입니다! 잠금이 해제되었습니다.',
      });
      if (activePin.isEnding) {
        playSfx('/audio/sfx/sfx-clear.mp3');
        if (!clearCountedRef.current) {
          clearCountedRef.current = true;
          supabase.rpc('increment_clear_count', { target_game_id: gameId });
        }
        setClearSeconds(Math.max(1, Math.floor((Date.now() - startTime) / 1000)));
        setIsEscaped(true);
      } else {
        playSfx('/audio/sfx/sfx-unlock.mp3');
        if (activePin.targetSceneId) {
          const destScene = game?.scenes.find((s) => s.id === activePin.targetSceneId);
          if (destScene) {
            setTimeout(() => {
              setCurrentSceneId(destScene.id);
              setActivePin(null);
              setFeedback(null);
              setIsSceneHintOpen(false);
            }, 900);
          }
        }
      }
    } else {
      playSfx('/audio/sfx/sfx-error.mp3');
      setFeedback({
        type: 'error',
        message: '비밀번호가 일치하지 않습니다. 단서를 다시 확인해보세요.',
      });
    }
  };

  const handleRestart = () => {
    if (!game?.scenes?.length) return;
    setCurrentSceneId(game.scenes[0].id);
    setActivePin(null);
    setPasswordInput('');
    setFeedback(null);
    setUnlockedPinIds([]);
    setIsSceneHintOpen(false);
    setIsLockHintOpen(false);
    setHintUsedCount(0);
    setRevealedHintKeys([]);
    setStartTime(Date.now());
    setElapsedSeconds(0);
    setClearSeconds(0);
    setIsEscaped(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        방탈출을 불러오는 중...
      </div>
    );
  }

  if (errorMsg || !game || !currentScene) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex flex-col items-center justify-center gap-4 p-6">
        <p className="text-sm">{errorMsg || '게임을 불러올 수 없습니다.'}</p>
        <Link
          href="/"
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
        >
          홈으로 돌아가기
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="px-4 sm:px-6 py-3 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 shrink-0"
          >
            ← 홈
          </Link>
          <h1 className="text-sm sm:text-base font-bold text-white truncate">
            {game.title}
          </h1>
          <span className="hidden sm:inline text-xs text-slate-400 truncate">
            · {currentScene.title}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (!isSceneHintOpen && currentScene.hint?.trim()) {
                revealHint(`scene:${currentScene.id}`);
              }
              setIsSceneHintOpen((v) => !v);
            }}
            className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-semibold"
          >
            💡 힌트
          </button>
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-amber-300">
            ⏱ {formatTime(isEscaped ? clearSeconds : elapsedSeconds)}
          </span>
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
            title="소리 켜기/끄기"
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
        </div>
      </header>

      {/* Scene Hint Banner */}
      {isSceneHintOpen && (
        <div className="px-4 sm:px-6 py-2.5 bg-amber-950/40 border-b border-amber-500/30 flex items-center justify-between gap-3 text-xs text-amber-200">
          <span>
            💡 <strong>씬 힌트:</strong>{' '}
            {currentScene.hint?.trim()
              ? currentScene.hint
              : '이 씬에는 등록된 힌트가 없습니다. 화면 곳곳을 꼼꼼히 눌러보세요!'}
          </span>
          <button
            type="button"
            onClick={() => setIsSceneHintOpen(false)}
            className="text-amber-300/80 hover:text-amber-100 shrink-0"
          >
            닫기
          </button>
        </div>
      )}

      {/* Main Stage + Interaction Panel */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 flex flex-col md:flex-row gap-5 items-start justify-center">
        <div className="w-full md:flex-1 flex justify-center">
          <div
            className={`relative rounded-xl overflow-hidden border-2 border-slate-800 shadow-2xl bg-slate-900 flex items-center justify-center ${currentScene.backgroundUrl
                ? 'w-fit max-w-full'
                : 'w-full max-w-[480px] aspect-[4/3]'
              }`}
          >
            {currentScene.backgroundUrl ? (
              <img
                src={currentScene.backgroundUrl}
                alt={currentScene.title}
                className="block max-w-full max-h-[70vh] w-auto h-auto select-none pointer-events-none"
                draggable={false}
              />
            ) : (
              <span className="text-xs text-slate-500">
                배경 이미지가 설정되지 않은 씬입니다.
              </span>
            )}

            {currentScene.pins.map((pin) => (
              <button
                key={pin.id}
                type="button"
                onClick={() => handlePinClick(pin)}
                aria-label={pin.name}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-transparent border-0 opacity-0 cursor-pointer focus:outline-none"
              />
            ))}
          </div>
        </div>

        <aside className="w-full md:w-80 bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between min-h-[260px] md:min-h-[480px]">
          {activePin ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-xl">
                  {activePin.type === 'clue' ? '🔍' : '🔒'}
                </span>
                <h2 className="text-base font-bold text-white">{activePin.name}</h2>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 whitespace-pre-wrap">
                {activePin.description || '설명이 없습니다.'}
              </p>

              {activePin.type === 'clue' && activePin.popupImageUrl && (
                <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-950 p-2">
                  <img
                    src={activePin.popupImageUrl}
                    alt={activePin.name}
                    className="w-full max-h-56 object-contain rounded"
                  />
                </div>
              )}

              {activePin.type === 'lock' && (
                <form
                  onSubmit={handleLockSubmit}
                  className="space-y-3 bg-slate-950/90 p-3.5 rounded-xl border border-amber-500/30"
                >
                  <div className="text-xs font-semibold text-amber-300">
                    Q. {activePin.quizQuestion || '비밀번호를 입력하세요.'}
                  </div>
                  <input
                    type="text"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="비밀번호 입력..."
                    className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-lg px-3 py-2 text-sm font-mono text-slate-100 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors"
                  >
                    잠금 해제 시도
                  </button>

                  {activePin.hint?.trim() && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (!isLockHintOpen) {
                            revealHint(`lock:${activePin.id}`);
                          }
                          setIsLockHintOpen((v) => !v);
                        }}
                        className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-2"
                      >
                        {isLockHintOpen ? '💡 힌트 숨기기' : '💡 이 문제 힌트 보기'}
                      </button>
                      {isLockHintOpen && (
                        <p className="mt-1.5 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
                          {activePin.hint}
                        </p>
                      )}
                    </div>
                  )}

                  {feedback && (
                    <div
                      className={`p-2.5 rounded-lg text-xs font-medium ${feedback.type === 'success'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        }`}
                    >
                      {feedback.message}
                    </div>
                  )}
                </form>
              )}
            </div>
          ) : (
            <div className="my-auto text-center space-y-2 py-8">
              <div className="text-3xl">🕵️‍♂️</div>
              <p className="text-xs font-semibold text-slate-200">
                화면 속 의심스러운 곳을 눌러 단서를 찾아보세요!
              </p>
              <p className="text-xs text-slate-400">
                막히면 상단의 💡 힌트 버튼을 눌러볼 수 있어요.
              </p>
            </div>
          )}

          <div className="pt-4 mt-4 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span>현재 씬: {currentScene.title}</span>
            <span>해제 자물쇠: {unlockedPinIds.length}개</span>
          </div>
        </aside>
      </main>

      {/* Escape Clear Overlay */}
      {isEscaped && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-amber-500/40 rounded-2xl shadow-2xl p-6 sm:p-8 text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-4xl">
              🎉
            </div>
            <div className="space-y-1.5">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold">
                ESCAPE CLEAR
              </span>
              <h2 className="text-2xl font-extrabold text-white">탈출 성공!</h2>
              <p className="text-sm text-slate-300">{game.title}</p>
            </div>

            {activePin?.unlockMessage && (
              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/80 border border-slate-800 rounded-xl p-3.5">
                {activePin.unlockMessage}
              </p>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <span className="block text-[11px] text-slate-400 mb-1">클리어 시간</span>
                <span className="text-sm font-bold font-mono text-amber-300">
                  {formatTime(clearSeconds)}
                </span>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <span className="block text-[11px] text-slate-400 mb-1">해제 자물쇠</span>
                <span className="text-sm font-bold font-mono text-emerald-300">
                  {unlockedPinIds.length}개
                </span>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <span className="block text-[11px] text-slate-400 mb-1">힌트 사용</span>
                <span className="text-sm font-bold font-mono text-sky-300">
                  {hintUsedCount === 0 ? '노힌트!' : `${hintUsedCount}회`}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                const hintText = hintUsedCount === 0 ? '노힌트!' : `힌트 ${hintUsedCount}회`;
                const text = `🕵️ [${game.title}] ${formatTime(clearSeconds)} (${hintText}) 탈출 성공! 너도 도전해 봐 👉 ${window.location.origin}/game/${game.id}`;
                try {
                  await navigator.clipboard.writeText(text);
                  setCopiedResult(true);
                  setTimeout(() => setCopiedResult(false), 2200);
                } catch { }
              }}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors"
            >
              {copiedResult ? '✅ 결과 복사 완료! 카톡에 붙여넣어 자랑하세요' : '📋 클리어 결과 복사해서 공유하기'}
            </button>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleRestart}
                className="flex-1 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm"
              >
                다시 플레이
              </button>
              <Link
                href={`/game/${game.id}`}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-sm"
              >
                💬 후기 남기기
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}