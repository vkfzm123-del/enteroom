'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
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
  bgmUrl?: string;
  bgmTitle?: string;
  pins: Pin[];
}

interface GameRecord {
  id: string;
  title: string;
  thumbnail_url: string | null;
  scenes: Scene[];
  created_at: string;
}

const playSynthesizedPreset = (presetUrl: string) => {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  const now = ctx.currentTime;

  if (presetUrl === 'synth:sfx-clue') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.35);
  } else if (presetUrl === 'synth:sfx-lock') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.setValueAtTime(640, now + 0.08);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  } else if (presetUrl === 'synth:sfx-move') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.3);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  } else if (presetUrl === 'synth:bgm-ambient') {
    [220, 261.63, 329.63].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.4);
    });
  }
};

export default function PlayEscapeRoomPage() {
  const params = useParams();
  const gameId = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const [game, setGame] = useState<GameRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [currentSceneId, setCurrentSceneId] = useState<string>('');
  const [activePin, setActivePin] = useState<Pin | null>(null);
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [unlockedPinIds, setUnlockedPinIds] = useState<string[]>([]);

  const [startTime, setStartTime] = useState<number>(Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [isEscaped, setIsEscaped] = useState<boolean>(false);
  const [clearSeconds, setClearSeconds] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  const bgmRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!gameId) return;
    let cancelled = false;

    const loadGame = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('games')
        .select('*')
        .eq('id', gameId)
        .single();

      if (cancelled) return;

      if (error || !data) {
        setErrorMsg('방탈출 게임을 찾을 수 없거나 삭제되었습니다.');
      } else {
        const record = data as GameRecord;
        setGame(record);
        setCurrentSceneId(record.scenes?.[0]?.id || '');
        setStartTime(Date.now());
      }
      setLoading(false);
    };

    loadGame();
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  useEffect(() => {
    if (!game || isEscaped) return;
    const id = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [game, isEscaped, startTime]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const currentScene =
    game?.scenes.find((s) => s.id === currentSceneId) || game?.scenes[0];

  // Scene BGM Playback
  useEffect(() => {
    if (bgmRef.current) {
      bgmRef.current.pause();
      bgmRef.current = null;
    }
    if (isMuted || !currentScene?.bgmUrl) return;

    if (currentScene.bgmUrl.startsWith('synth:')) {
      playSynthesizedPreset(currentScene.bgmUrl);
    } else {
      try {
        const audio = new Audio(currentScene.bgmUrl);
        audio.loop = true;
        audio.volume = 0.5;
        bgmRef.current = audio;
        audio.play().catch(() => {});
      } catch {
        // Ignore autoplay restrictions
      }
    }

    return () => {
      if (bgmRef.current) {
        bgmRef.current.pause();
        bgmRef.current = null;
      }
    };
  }, [currentScene?.bgmUrl, isMuted]);

  const playSfx = useCallback(
    (url?: string) => {
      if (isMuted || !url) return;
      if (url.startsWith('synth:')) {
        playSynthesizedPreset(url);
        return;
      }
      try {
        const audio = new Audio(url);
        audio.play().catch(() => {});
      } catch {
        // Ignore playback failure
      }
    },
    [isMuted]
  );

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return mins > 0
      ? `${mins}분 ${String(secs).padStart(2, '0')}초`
      : `${secs}초`;
  };

  const handleRestart = () => {
    if (!game) return;
    setCurrentSceneId(game.scenes[0]?.id || '');
    setActivePin(null);
    setPasswordInput('');
    setFeedback(null);
    setUnlockedPinIds([]);
    setStartTime(Date.now());
    setElapsedSeconds(0);
    setIsEscaped(false);
    setClearSeconds(0);
  };

  const handlePinClick = (pin: Pin) => {
    setFeedback(null);
    setPasswordInput('');
    playSfx(pin.soundUrl);

    if (pin.type === 'move') {
      const dest = game?.scenes.find((s) => s.id === pin.targetSceneId);
      if (dest) {
        setCurrentSceneId(dest.id);
        setActivePin(null);
        setToast(`🚪 '${dest.title}'(으)로 이동했습니다.`);
      } else {
        setToast('연결된 다음 방이 없습니다.');
      }
      return;
    }

    setActivePin(pin);
  };

  const handleCheckAnswer = (e: React.FormEvent) => {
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
        message:
          activePin.unlockMessage || '정답입니다! 자물쇠가 해제되었습니다.',
      });

      if (activePin.isEnding) {
        setClearSeconds(
          Math.max(1, Math.floor((Date.now() - startTime) / 1000))
        );
        setIsEscaped(true);
      }
    } else {
      setFeedback({
        type: 'error',
        message: '비밀번호가 일치하지 않습니다. 단서를 다시 확인해보세요.',
      });
    }
  };

  const getPinIcon = (type: PinType) =>
    type === 'clue' ? '🔍' : type === 'lock' ? '🔒' : '🚪';

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 mx-auto rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
          <p className="text-sm text-slate-400">방탈출 공간을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (errorMsg || !game || !currentScene) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-4">
          <div className="text-4xl">🚪</div>
          <h1 className="text-lg font-bold">
            {errorMsg || '게임을 불러올 수 없습니다.'}
          </h1>
          <Link
            href="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm"
          >
            홈으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-3 sm:px-5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            title="홈으로"
            className="w-8 h-8 rounded-lg overflow-hidden border border-slate-700 shrink-0 block"
          >
            <img
              src="/logo.png"
              alt="ENTEROOM"
              className="w-full h-full object-cover"
            />
          </Link>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-bold text-white truncate">
              {game.title}
            </h1>
            <p className="text-[11px] text-sky-400 truncate">
              {currentScene.title}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-xs font-mono text-amber-300">
            ⏱ {formatTime(isEscaped ? clearSeconds : elapsedSeconds)}
          </span>
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700"
          >
            {isMuted ? '🔇 음소거' : '🔊 소리 ON'}
          </button>
        </div>
      </header>

      {/* Main Play Area */}
      <main className="flex-1 flex flex-col md:flex-row max-w-5xl w-full mx-auto p-3 sm:p-6 gap-4 sm:gap-6 items-start justify-center">
        {/* Interactive Stage (Invisible Clickable Pins) */}
        <div className="w-full md:flex-1 flex items-center justify-center">
          <div className="relative w-full max-w-[440px] aspect-[8/9] rounded-2xl overflow-hidden border-2 border-slate-800 shadow-2xl bg-slate-900 flex items-center justify-center">
            {currentScene.backgroundUrl ? (
              <img
                src={currentScene.backgroundUrl}
                alt={currentScene.title}
                className="w-full h-full object-cover select-none pointer-events-none"
                draggable={false}
              />
            ) : (
              <span className="text-xs text-slate-500">
                배경 이미지가 없는 씬입니다.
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

        {/* Side / Bottom Investigation Panel */}
        <section className="w-full md:w-80 bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-4">
          {activePin ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-xl">{getPinIcon(activePin.type)}</span>
                <h2 className="text-base font-bold text-slate-100">
                  {activePin.name}
                </h2>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/80 p-3 rounded-xl border border-slate-800">
                {activePin.description || '설명이 없습니다.'}
              </p>

              {activePin.type === 'clue' && activePin.popupImageUrl && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-sky-400">
                    확대된 단서 이미지
                  </span>
                  <div className="rounded-xl overflow-hidden border border-slate-700 bg-slate-950 p-2">
                    <img
                      src={activePin.popupImageUrl}
                      alt={activePin.name}
                      className="w-full max-h-60 object-contain rounded"
                    />
                  </div>
                </div>
              )}

              {activePin.type === 'lock' && (
                <form
                  onSubmit={handleCheckAnswer}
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
                  {feedback && (
                    <div
                      className={`p-2.5 rounded-lg text-xs font-medium ${
                        feedback.type === 'success'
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
            <div className="py-6 text-center space-y-2">
              <div className="text-3xl">🕵️‍♂️</div>
              <p className="text-xs font-semibold text-slate-200">
                화면 속 의심스러운 곳을 클릭해 조사하세요!
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                단서를 찾아 자물쇠를 풀고 숨겨진 통로로 이동해 방에서 탈출하세요.
              </p>
            </div>
          )}

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
            <span>이 방의 숨겨진 지점: {currentScene.pins.length}곳</span>
            <span>해제한 자물쇠: {unlockedPinIds.length}개</span>
          </div>
        </section>
      </main>

      {/* Escape Success Overlay */}
      {isEscaped && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-amber-500/40 rounded-2xl shadow-2xl p-6 sm:p-8 text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-4xl">
              🎉
            </div>
            <div className="space-y-1">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold">
                ESCAPE CLEAR
              </span>
              <h2 className="text-2xl font-extrabold text-white">탈출 성공!</h2>
              <p className="text-sm text-slate-300">{game.title}</p>
            </div>

            {activePin?.unlockMessage && (
              <p className="text-xs text-slate-300 bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 leading-relaxed">
                {activePin.unlockMessage}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <span className="block text-[11px] text-slate-400 mb-1">
                  클리어 시간
                </span>
                <span className="text-base font-bold font-mono text-amber-300">
                  {formatTime(clearSeconds)}
                </span>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                <span className="block text-[11px] text-slate-400 mb-1">
                  해제한 자물쇠
                </span>
                <span className="text-base font-bold font-mono text-emerald-300">
                  {unlockedPinIds.length}개
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleRestart}
                className="flex-1 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm"
              >
                다시 플레이
              </button>
              <Link
                href="/"
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-sm text-center"
              >
                홈으로 가기
              </Link>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border border-sky-500/50 text-slate-100 px-4 py-2.5 rounded-xl shadow-2xl text-xs font-medium">
          {toast}
        </div>
      )}
    </div>
  );
}