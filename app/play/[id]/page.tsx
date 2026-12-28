'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

type PinType = 'clue' | 'lock' | 'move';
type SceneType = 'explore' | 'story';
type StoryEndType = 'next' | 'choices' | 'ending';
type OverlayPosition = 'left' | 'center' | 'right' | 'top-left' | 'top-center' | 'top-right';
type OverlaySize = 'sm' | 'md' | 'lg';
type OverlayStyle = 'standing' | 'card';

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
  endingCouponCode?: string;
  endingCtaLabel?: string;
  endingCtaUrl?: string;
  targetSceneId?: string;
  soundUrl?: string;
  soundTitle?: string;
}

interface StoryDialogue {
  id: string;
  speaker?: string;
  text: string;
  overlayImageUrl?: string;
  hideOverlay?: boolean;
  overlayPosition?: OverlayPosition;
  overlaySize?: OverlaySize;
  overlayStyle?: OverlayStyle;
  soundUrl?: string;
  soundTitle?: string;
}

interface StoryChoice {
  id: string;
  label: string;
  targetSceneId?: string;
}

interface Scene {
  id: string;
  title: string;
  sceneType?: SceneType;
  backgroundUrl: string;
  hint?: string;
  bgmUrl?: string;
  bgmTitle?: string;
  pins: Pin[];
  dialogues?: StoryDialogue[];
  storyEndType?: StoryEndType;
  nextSceneId?: string;
  nextButtonLabel?: string;
  choices?: StoryChoice[];
  endingTitle?: string;
  endingEmoji?: string;
  endingMessage?: string;
  endingCouponCode?: string;
  endingCtaLabel?: string;
  endingCtaUrl?: string;
  dialogueTheme?: 'white' | 'dark';
}

interface GameRecord {
  id: string;
  title: string;
  description?: string | null;
  author_name?: string | null;
  scenes: Scene[];
}

interface ResolvedOverlay {
  url: string;
  position: OverlayPosition;
  size: OverlaySize;
  style: OverlayStyle;
}

const resolveOverlayAtDialogueIndex = (
  dialogues: StoryDialogue[] | undefined,
  targetIdx: number
): ResolvedOverlay | null => {
  if (!dialogues || dialogues.length === 0) return null;
  const maxIdx = Math.min(targetIdx, dialogues.length - 1);
  let url = '';
  let position: OverlayPosition = 'center';
  let size: OverlaySize = 'md';
  let style: OverlayStyle = 'standing';
  for (let i = 0; i <= maxIdx; i++) {
    const d = dialogues[i];
    if (d.hideOverlay) {
      url = '';
      position = 'center';
      size = 'md';
      style = 'standing';
    } else if (d.overlayImageUrl) {
      url = d.overlayImageUrl;
      if (d.overlayPosition) position = d.overlayPosition;
      if (d.overlaySize) size = d.overlaySize;
      if (d.overlayStyle) style = d.overlayStyle;
    } else if (url) {
      if (d.overlayPosition) position = d.overlayPosition;
      if (d.overlaySize) size = d.overlaySize;
      if (d.overlayStyle) style = d.overlayStyle;
    }
  }
  return url ? { url, position, size, style } : null;
};

const getOverlayPositionClass = (pos: OverlayPosition) => {
  if (pos === 'left' || pos === 'top-left') return 'left-3 sm:left-6';
  if (pos === 'right' || pos === 'top-right') return 'right-3 sm:right-6';
  return 'left-1/2 -translate-x-1/2';
};

const getOverlayVerticalClass = (pos: OverlayPosition, style: OverlayStyle) => {
  if (pos.startsWith('top-')) return 'top-3 sm:top-4';
  return style === 'card' ? 'top-1/2 -translate-y-1/2' : 'bottom-0';
};

const getOverlaySizeClass = (size: OverlaySize, style: OverlayStyle) => {
  if (style === 'card') {
    if (size === 'sm') return 'h-[44%]';
    if (size === 'lg') return 'h-[68%]';
    return 'h-[56%]';
  }
  if (size === 'sm') return 'h-[54%]';
  if (size === 'lg') return 'h-[88%]';
  return 'h-[72%]';
};

export default function PlayEscapeRoomPage() {
  const params = useParams();
  const gameId = typeof params?.id === 'string' ? params.id : '';

  const [game, setGame] = useState<GameRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [currentSceneId, setCurrentSceneId] = useState<string>('');
  const [dialogueIndex, setDialogueIndex] = useState<number>(0);
  const [activePin, setActivePin] = useState<Pin | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [unlockedPinIds, setUnlockedPinIds] = useState<string[]>([]);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [clearSeconds, setClearSeconds] = useState(0);
  const [isEscaped, setIsEscaped] = useState(false);
  const [endingInfo, setEndingInfo] = useState<{
    emoji: string;
    title: string;
    message: string;
    isStoryEnding?: boolean;
    imageUrl?: string;
    couponCode?: string;
    ctaLabel?: string;
    ctaUrl?: string;
  } | null>(null);

  const [isSceneHintOpen, setIsSceneHintOpen] = useState(false);
  const [isLockHintOpen, setIsLockHintOpen] = useState(false);
  const [hintUsedCount, setHintUsedCount] = useState(0);
  const [revealedHintKeys, setRevealedHintKeys] = useState<string[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [copiedResult, setCopiedResult] = useState(false);
  const [copiedCoupon, setCopiedCoupon] = useState(false);
  const [isMemoOpen, setIsMemoOpen] = useState(false);
  const [memoText, setMemoText] = useState('');

  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const bgmUrlRef = useRef<string>('');
  const playCountedRef = useRef(false);
  const clearCountedRef = useRef(false);
  const asideRef = useRef<HTMLElement | null>(null);

  const playSfx = useCallback(
    (url?: string) => {
      if (!url || isMuted || url.startsWith('synth:')) return;
      try {
        const audio = new Audio(url);
        audio.volume = 0.7;
        audio.play().catch(() => {});
      } catch {
        // Ignore audio errors
      }
    },
    [isMuted]
  );

  // Load game
  useEffect(() => {
    if (!gameId) return;
    let cancelled = false;

    const loadGame = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('games')
        .select('id, title, description, author_name, scenes')
        .eq('id', gameId)
        .single();

      if (cancelled) return;
      if (error || !data || !Array.isArray(data.scenes) || data.scenes.length === 0) {
        setErrorMsg('게임을 불러올 수 없거나 삭제된 방탈출입니다.');
        setLoading(false);
        return;
      }

      const loaded = data as GameRecord;
      setGame(loaded);
      setCurrentSceneId(loaded.scenes[0].id);
      setDialogueIndex(0);
      setLoading(false);

      if (!playCountedRef.current) {
        playCountedRef.current = true;
        supabase.rpc('increment_play_count', { target_game_id: gameId });
      }
    };

    loadGame();
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  // Load per-game memo from localStorage
  useEffect(() => {
    if (!gameId) return;
    try {
      const saved = window.localStorage.getItem(`enteroom_memo_${gameId}`);
      setMemoText(saved || '');
    } catch {
      // Ignore storage restrictions
    }
  }, [gameId]);

  const handleMemoChange = (value: string) => {
    setMemoText(value);
    if (!gameId) return;
    try {
      if (value) {
        window.localStorage.setItem(`enteroom_memo_${gameId}`, value);
      } else {
        window.localStorage.removeItem(`enteroom_memo_${gameId}`);
      }
    } catch {
      // Ignore storage restrictions
    }
  };

  const currentScene =
    game?.scenes.find((s) => s.id === currentSceneId) || game?.scenes[0] || null;
  const hasAnyExploreScene = Boolean(
    game?.scenes.some((s) => (s.sceneType || 'explore') === 'explore')
  );

  // Seamless BGM playback
  useEffect(() => {
    if (!currentScene) return;
    const nextUrl = currentScene.bgmUrl || '';

    if (isMuted) {
      if (bgmAudioRef.current) {
        bgmAudioRef.current.pause();
        bgmAudioRef.current = null;
      }
      bgmUrlRef.current = '';
      return;
    }

    if (nextUrl === bgmUrlRef.current) return;

    if (bgmAudioRef.current) {
      bgmAudioRef.current.pause();
      bgmAudioRef.current = null;
    }
    bgmUrlRef.current = nextUrl;

    if (nextUrl && !nextUrl.startsWith('synth:')) {
      try {
        const bgm = new Audio(nextUrl);
        bgm.loop = true;
        bgm.volume = 0.45;
        bgmAudioRef.current = bgm;
        bgm.play().catch(() => {});
      } catch {
        // Ignore autoplay restrictions
      }
    }
  }, [currentScene, isMuted]);

  // Mobile Safari / KakaoTalk in-app browser BGM unlock on first tap
  useEffect(() => {
    const unlockAudio = () => {
      if (!isMuted && bgmAudioRef.current && bgmAudioRef.current.paused) {
        bgmAudioRef.current.play().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('touchstart', unlockAudio, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
  }, [isMuted]);

  useEffect(() => {
    return () => {
      if (bgmAudioRef.current) {
        bgmAudioRef.current.pause();
        bgmAudioRef.current = null;
      }
      bgmUrlRef.current = '';
    };
  }, []);

  // Smart Timer: pauses on Story Scenes, ticks on Explore Scenes
  useEffect(() => {
    if (!currentScene || isEscaped) return;
    if ((currentScene.sceneType || 'explore') !== 'explore') return;

    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [currentScene, isEscaped]);

  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return mins > 0 ? `${mins}분 ${String(secs).padStart(2, '0')}초` : `${secs}초`;
  };

  const revealHint = (key: string) => {
    if (!revealedHintKeys.includes(key)) {
      setRevealedHintKeys((prev) => [...prev, key]);
      setHintUsedCount((c) => c + 1);
    }
  };

  const enterScene = (targetSceneId: string) => {
    const dest = game?.scenes.find((s) => s.id === targetSceneId);
    if (!dest) return;
    setCurrentSceneId(dest.id);
    setDialogueIndex(0);
    setActivePin(null);
    setFeedback(null);
    setIsSceneHintOpen(false);
    setIsLockHintOpen(false);
    if ((dest.sceneType || 'explore') === 'story') {
      const firstSfx = dest.dialogues?.[0]?.soundUrl;
      if (firstSfx) playSfx(firstSfx);
    }
  };

  const recordClearCount = () => {
    if (!clearCountedRef.current && gameId) {
      clearCountedRef.current = true;
      supabase.rpc('increment_clear_count', { target_game_id: gameId });
    }
  };

  const handlePinClick = (pin: Pin) => {
    setFeedback(null);
    setPasswordInput('');
    setIsLockHintOpen(false);

    if (pin.soundUrl) {
      playSfx(pin.soundUrl);
    }

    if (pin.type === 'move') {
      if (pin.targetSceneId) enterScene(pin.targetSceneId);
      return;
    }

    if (
      pin.type === 'lock' &&
      !pin.isEnding &&
      pin.targetSceneId &&
      unlockedPinIds.includes(pin.id)
    ) {
      if (!pin.soundUrl) playSfx('/audio/sfx/sfx-door.mp3');
      enterScene(pin.targetSceneId);
      return;
    }

    setActivePin(pin);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setTimeout(() => {
        asideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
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
        recordClearCount();
        setClearSeconds(Math.max(1, elapsedSeconds));
        setCopiedCoupon(false);
        setEndingInfo({
          emoji: '🎉',
          title: '탈출 성공!',
          message:
            activePin.unlockMessage ||
            '축하합니다! 모든 단서를 풀어 탈출에 성공했습니다!',
          isStoryEnding: false,
          couponCode: activePin.endingCouponCode?.trim() || undefined,
          ctaLabel: activePin.endingCtaLabel?.trim() || undefined,
          ctaUrl: activePin.endingCtaUrl?.trim() || undefined,
        });
        setIsEscaped(true);
      } else {
        playSfx('/audio/sfx/sfx-unlock.mp3');
        if (activePin.targetSceneId) {
          const destId = activePin.targetSceneId;
          setTimeout(() => {
            enterScene(destId);
          }, 900);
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
    if (!game) return;
    setCurrentSceneId(game.scenes[0].id);
    setDialogueIndex(0);
    setActivePin(null);
    setPasswordInput('');
    setFeedback(null);
    setUnlockedPinIds([]);
    setElapsedSeconds(0);
    setClearSeconds(0);
    setIsEscaped(false);
    setEndingInfo(null);
    setIsSceneHintOpen(false);
    setIsLockHintOpen(false);
    setHintUsedCount(0);
    setRevealedHintKeys([]);
    setCopiedResult(false);
    setCopiedCoupon(false);
  };

  const handleShareClearResult = async () => {
    if (!game) return;
    const url = `${window.location.origin}/game/${game.id}`;
    const isStoryResult = Boolean(endingInfo?.isStoryEnding || !hasAnyExploreScene);
    const text = isStoryResult
      ? `${endingInfo?.emoji || '✨'} [${game.title}]\n나의 결과: ${
          endingInfo?.title || '엔딩 달성'
        }\n\n너는 뭐가 나올지 해보기 👉 ${url}`
      : `🎉 [${game.title}] 클리어!\n⏱ 시간: ${formatTime(clearSeconds)} · 💡 힌트: ${
          hintUsedCount === 0 ? '노힌트' : `${hintUsedCount}회`
        }\n나도 도전하기 👉 ${url}`;

    const isMobile =
      typeof navigator !== 'undefined' &&
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: game.title,
          text,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopiedResult(true);
      setTimeout(() => setCopiedResult(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        방탈출을 불러오는 중입니다...
      </div>
    );
  }

  if (errorMsg || !game || !currentScene) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-sm text-rose-300">{errorMsg || '게임을 찾을 수 없습니다.'}</p>
        <Link
          href="/"
          className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
        >
          홈으로 돌아가기
        </Link>
      </div>
    );
  }

  const isStory = (currentScene.sceneType || 'explore') === 'story';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 px-4 sm:px-6 py-3 bg-slate-900/95 backdrop-blur border-b border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href={`/game/${game.id}`}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 shrink-0"
          >
            ← 나가기
          </Link>
          <h1 className="text-xs sm:text-sm font-bold text-white truncate">
            {game.title} — <span className="text-sky-300">{currentScene.title}</span>
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isStory && (
            <button
              type="button"
              onClick={() => {
                if (!isSceneHintOpen && currentScene.hint?.trim()) {
                  revealHint(`scene:${currentScene.id}`);
                }
                setIsSceneHintOpen((v) => !v);
              }}
              className="px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-semibold"
            >
              💡 힌트
            </button>
          )}
          {!isStory && (
            <button
              type="button"
              onClick={() => setIsMemoOpen((v) => !v)}
              className={`relative px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors ${
                isMemoOpen
                  ? 'bg-sky-500/25 border-sky-400/60 text-sky-200'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
            >
              📝 메모
              {memoText.trim().length > 0 && (
                <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-sky-400 align-middle" />
              )}
            </button>
          )}
          {hasAnyExploreScene ? (
            <span className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-xs font-mono text-amber-300">
              {isStory && !isEscaped
                ? `⏸ ${formatTime(elapsedSeconds)}`
                : `⏱ ${formatTime(isEscaped ? clearSeconds : elapsedSeconds)}`}
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-md bg-fuchsia-950/70 border border-fuchsia-500/40 text-xs font-semibold text-fuchsia-300">
              📖 스토리 모드
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            title="소리 켜기/끄기"
            className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
          >
            {isMuted ? '🔇' : '🔊'}
          </button>
        </div>
      </header>

      {/* Scene Hint Banner */}
      {!isStory && isSceneHintOpen && (
        <div className="px-4 sm:px-6 py-2.5 bg-amber-950/40 border-b border-amber-500/30 flex items-center justify-between gap-3 text-xs text-amber-200">
          <span>
            💡 <strong>씬 힌트:</strong>{' '}
            {currentScene.hint?.trim()
              ? currentScene.hint
              : '이 씬에는 등록된 힌트가 없습니다. 의심스러운 곳을 꼼꼼히 눌러보세요!'}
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

      {/* Main Content: Story Scene vs Explore Scene */}
      {isStory ? (
        (() => {
          const dlgs = currentScene.dialogues || [];
          const safeIdx = Math.min(dialogueIndex, Math.max(0, dlgs.length - 1));
          const curDlg = dlgs[safeIdx];
          const isLast = safeIdx >= dlgs.length - 1;
          const resolved = resolveOverlayAtDialogueIndex(dlgs, safeIdx);
          const endType = currentScene.storyEndType || 'next';
          const isWhite = (currentScene.dialogueTheme || 'white') === 'white';

          const handleAdvance = () => {
            if (safeIdx < dlgs.length - 1) {
              const nextIdx = safeIdx + 1;
              setDialogueIndex(nextIdx);
              const nextSfx = dlgs[nextIdx]?.soundUrl;
              if (nextSfx) playSfx(nextSfx);
            }
          };

          const handleStoryEnding = () => {
            playSfx('/audio/sfx/sfx-clear.mp3');
            recordClearCount();
            setClearSeconds(elapsedSeconds);
            setCopiedCoupon(false);
            setEndingInfo({
              emoji: currentScene.endingEmoji || '🎉',
              title: currentScene.endingTitle || currentScene.title || '이야기 완료!',
              message:
                currentScene.endingMessage ||
                curDlg?.text ||
                '플레이해 주셔서 감사합니다!',
              isStoryEnding: true,
              imageUrl: resolved?.url || currentScene.backgroundUrl || undefined,
              couponCode: currentScene.endingCouponCode?.trim() || undefined,
              ctaLabel: currentScene.endingCtaLabel?.trim() || undefined,
              ctaUrl: currentScene.endingCtaUrl?.trim() || undefined,
            });
            setIsEscaped(true);
          };

          return (
            <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
              <div className="relative w-fit max-w-full flex flex-col">
                {/* Visual Stage (Background + Resolved Overlay) */}
                <div
                  className={`relative rounded-2xl overflow-hidden border-2 border-slate-800 shadow-2xl bg-slate-900 flex items-center justify-center ${
                    currentScene.backgroundUrl
                      ? 'w-fit max-w-full'
                      : 'w-full min-w-[300px] sm:min-w-[680px] aspect-[16/9]'
                  }`}
                >
                  {currentScene.backgroundUrl ? (
                    <img
                      src={currentScene.backgroundUrl}
                      alt={currentScene.title}
                      className="block max-w-full max-h-[72vh] w-auto h-auto select-none pointer-events-none"
                      draggable={false}
                    />
                  ) : (
                    <span className="text-xs text-slate-500">
                      배경 이미지가 없는 스토리 씬입니다.
                    </span>
                  )}

                  {resolved &&
                    (resolved.style === 'card' ? (
                      <img
                        src={resolved.url}
                        alt="오버레이 이미지"
                        className={`pointer-events-none select-none absolute ${getOverlayVerticalClass(
                          resolved.position,
                          resolved.style
                        )} ${getOverlayPositionClass(
                          resolved.position
                        )} ${getOverlaySizeClass(
                          resolved.size,
                          resolved.style
                        )} w-auto max-w-[75%] object-contain rounded-2xl border-2 border-white/25 shadow-2xl bg-slate-950/70`}
                        draggable={false}
                      />
                    ) : (
                      <img
                        src={resolved.url}
                        alt="캐릭터"
                        className={`pointer-events-none select-none absolute ${getOverlayVerticalClass(
                          resolved.position,
                          resolved.style
                        )} ${getOverlayPositionClass(
                          resolved.position
                        )} ${getOverlaySizeClass(
                          resolved.size,
                          resolved.style
                        )} w-auto max-w-[85%] object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.65)]`}
                        draggable={false}
                      />
                    ))}
                </div>

                {/* Hybrid Dialogue Box: PC(md 이상) 하단 오버레이 / 모바일 아래 분리 */}
                <div
                  className={`mt-3 md:mt-0 md:absolute md:inset-x-4 md:bottom-4 z-20 rounded-2xl backdrop-blur-md p-4 sm:p-5 space-y-3 shadow-2xl border ${
                    isWhite
                      ? 'bg-white/92 border-slate-300/90 text-slate-900'
                      : 'bg-slate-950/86 border-white/20 text-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    {curDlg?.speaker?.trim() ? (
                      <span
                        className={`px-3 py-0.5 rounded-md text-xs font-bold ${
                          isWhite
                            ? 'bg-slate-900 text-white'
                            : 'bg-fuchsia-500/90 text-white'
                        }`}
                      >
                        {curDlg.speaker}
                      </span>
                    ) : (
                      <span
                        className={`text-xs font-semibold ${
                          isWhite ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        📖 스토리
                      </span>
                    )}
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-mono ${
                          isWhite ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        {dlgs.length > 0 ? `${safeIdx + 1} / ${dlgs.length}` : ''}
                      </span>
                      {!isLast && (
                        <button
                          type="button"
                          onClick={() => setDialogueIndex(dlgs.length - 1)}
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold touch-manipulation ${
                            isWhite
                              ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                          }`}
                        >
                          스킵 ⏭
                        </button>
                      )}
                    </div>
                  </div>

                  <div
                    onClick={!isLast ? handleAdvance : undefined}
                    className={`min-h-[54px] touch-manipulation ${!isLast ? 'cursor-pointer' : ''}`}
                  >
                    <p
                      className={`text-sm sm:text-base leading-relaxed whitespace-pre-wrap ${
                        isWhite ? 'text-slate-900 font-medium' : 'text-slate-100'
                      }`}
                    >
                      {curDlg?.text || '...'}
                    </p>
                  </div>

                  <div className="pt-0.5">
                    {!isLast ? (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleAdvance}
                          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors touch-manipulation ${
                            isWhite
                              ? 'bg-slate-900 hover:bg-slate-800 text-white'
                              : 'bg-fuchsia-500 hover:bg-fuchsia-400 text-white'
                          }`}
                        >
                          다음 대사 ▶
                        </button>
                      </div>
                    ) : endType === 'choices' ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(currentScene.choices || []).map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => {
                              if (ch.targetSceneId) enterScene(ch.targetSceneId);
                            }}
                            className={`w-full text-left px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all touch-manipulation ${
                              isWhite
                                ? 'bg-slate-100/95 hover:bg-sky-50 border-slate-300 hover:border-sky-500 text-slate-900'
                                : 'bg-slate-900/90 hover:bg-fuchsia-950/90 border-white/20 hover:border-fuchsia-400 text-slate-100'
                            }`}
                          >
                            {ch.label || '선택하기'}
                          </button>
                        ))}
                      </div>
                    ) : endType === 'ending' ? (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleStoryEnding}
                          className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-extrabold transition-colors touch-manipulation"
                        >
                          {currentScene.endingEmoji || '✨'} 엔딩 확인하기
                        </button>
                      </div>
                    ) : (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            if (currentScene.nextSceneId) {
                              enterScene(currentScene.nextSceneId);
                            }
                          }}
                          className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs sm:text-sm font-bold transition-colors touch-manipulation"
                        >
                          {currentScene.nextButtonLabel?.trim() || '다음으로 ▶'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </main>
          );
        })()
      ) : (
        /* Explore Scene Layout */
        <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 flex flex-col md:flex-row gap-5 items-start justify-center">
          <div className="w-full md:flex-1 flex justify-center">
            <div
              className={`relative rounded-xl overflow-hidden border-2 border-slate-800 shadow-2xl bg-slate-900 flex items-center justify-center ${
                currentScene.backgroundUrl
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
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-transparent border-0 opacity-0 cursor-pointer focus:outline-none touch-manipulation"
                />
              ))}
            </div>
          </div>

          {/* Right Interaction Panel */}
          <aside
            ref={asideRef}
            className="w-full md:w-80 rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 flex flex-col justify-between gap-4 shrink-0"
          >
            {activePin ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <span className="text-xl">
                    {activePin.type === 'clue'
                      ? '🔍'
                      : activePin.type === 'lock'
                      ? '🔒'
                      : '🚪'}
                  </span>
                  <h2 className="text-base font-bold text-slate-100">
                    {activePin.name}
                  </h2>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/80 p-3 rounded-lg border border-slate-800 whitespace-pre-wrap">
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
                      className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors touch-manipulation"
                    >
                      잠금 해제 시도
                    </button>

                    {activePin.hint?.trim() && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (!isLockHintOpen) revealHint(`lock:${activePin.id}`);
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
              <div className="my-auto text-center space-y-2 py-8">
                <div className="text-3xl">🕵️‍♂️</div>
                <p className="text-xs font-semibold text-slate-200">
                  화면 속 의심스러운 곳을 눌러 조사해 보세요!
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  단서와 자물쇠가 배경 속에 숨겨져 있습니다.
                </p>
              </div>
            )}

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span>숨겨진 지점: {currentScene.pins.length}곳</span>
              <span>해제 자물쇠: {unlockedPinIds.length}개</span>
            </div>
          </aside>
        </main>
      )}

      {/* Ending Overlay */}
      {isEscaped && (
        <div className="fixed inset-0 z-50 bg-slate-950/92 backdrop-blur-md flex items-center justify-center p-5 overflow-y-auto">
          <div className="w-full max-w-md bg-slate-900 border border-amber-500/40 rounded-2xl shadow-2xl p-6 sm:p-8 text-center space-y-5 my-auto">
            {endingInfo?.isStoryEnding && endingInfo?.imageUrl ? (
              <div className="relative mx-auto w-full max-w-[260px] rounded-2xl overflow-hidden border-2 border-amber-400/50 shadow-xl bg-slate-950">
                <img
                  src={endingInfo.imageUrl}
                  alt={endingInfo.title}
                  className="w-full max-h-64 object-contain select-none"
                  draggable={false}
                />
                <span className="absolute top-2 right-2 w-8 h-8 rounded-full bg-slate-950/80 border border-amber-400/50 flex items-center justify-center text-base">
                  {endingInfo.emoji || '✨'}
                </span>
              </div>
            ) : (
              <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-4xl">
                {endingInfo?.emoji || '🎉'}
              </div>
            )}

            <div className="space-y-1.5">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold tracking-wider uppercase">
                {endingInfo?.isStoryEnding ? 'STORY ENDING' : 'ESCAPE CLEAR'}
              </span>
              <h2 className="text-2xl font-extrabold text-white">
                {endingInfo?.title || '탈출 성공!'}
              </h2>
              <p className="text-sm text-slate-300">{game.title}</p>
            </div>

            {endingInfo?.message && (
              <p className="text-xs text-slate-200 leading-relaxed bg-slate-950/80 border border-slate-800 rounded-xl p-4 whitespace-pre-wrap text-left">
                {endingInfo.message}
              </p>
            )}

            {/* Reward Coupon / Secret Code Box */}
            {endingInfo?.couponCode && (
              <div className="rounded-xl bg-amber-500/10 border border-dashed border-amber-400/60 p-3.5 flex items-center justify-between gap-2">
                <div className="text-left min-w-0">
                  <span className="block text-[10px] font-bold text-amber-300">
                    🎁 보상 쿠폰 / 비밀 코드
                  </span>
                  <span className="block text-sm font-extrabold font-mono text-white truncate">
                    {endingInfo.couponCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(endingInfo.couponCode || '').catch(() => {});
                    setCopiedCoupon(true);
                    setTimeout(() => setCopiedCoupon(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold shrink-0 transition-colors touch-manipulation"
                >
                  {copiedCoupon ? '✅ 복사됨' : '코드 복사'}
                </button>
              </div>
            )}

            {/* External CTA Link Button */}
            {endingInfo?.ctaUrl && (
              <a
                href={
                  /^https?:\/\//i.test(endingInfo.ctaUrl)
                    ? endingInfo.ctaUrl
                    : `https://${endingInfo.ctaUrl}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition-colors shadow-lg"
              >
                {endingInfo.ctaLabel || '🎁 보상 / 이벤트 페이지 열기 →'}
              </a>
            )}

            {hasAnyExploreScene && !endingInfo?.isStoryEnding && (
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3">
                  <span className="block text-[11px] text-slate-400 mb-1">클리어 시간</span>
                  <span className="text-sm font-bold font-mono text-amber-300">
                    {formatTime(clearSeconds)}
                  </span>
                </div>
                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3">
                  <span className="block text-[11px] text-slate-400 mb-1">해제 자물쇠</span>
                  <span className="text-sm font-bold font-mono text-emerald-300">
                    {unlockedPinIds.length}개
                  </span>
                </div>
                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3">
                  <span className="block text-[11px] text-slate-400 mb-1">힌트 사용</span>
                  <span className="text-sm font-bold font-mono text-sky-300">
                    {hintUsedCount === 0 ? '노힌트!' : `${hintUsedCount}회`}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleShareClearResult}
                className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm transition-colors touch-manipulation"
              >
                {copiedResult
                  ? endingInfo?.isStoryEnding
                    ? '✅ 내 결과가 복사되었습니다!'
                    : '✅ 클리어 기록이 복사되었습니다!'
                  : endingInfo?.isStoryEnding
                  ? '✨ 내 결과 친구에게 공유하기'
                  : '📋 내 클리어 기록 친구에게 공유하기'}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="py-2.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs sm:text-sm transition-colors touch-manipulation"
                >
                  다시 플레이
                </button>
                <Link
                  href={`/game/${game.id}`}
                  className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center"
                >
                  상세 페이지로
                </Link>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800/80">
              <a
                href="https://pf.kakao.com/_xjdlDX/chat"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-slate-400 hover:text-amber-300 transition-colors"
              >
                ⚡ ENTEROOM으로 나만의 방탈출·이벤트 제작 문의하기 →
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Floating Clue Memo Pad (Explore Scenes) */}
      {isMemoOpen && !isStory && !isEscaped && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 sm:w-80 z-40 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-slate-700/90 shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-950/80 border-b border-slate-800">
            <span className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
              📝 단서 메모장
            </span>
            <div className="flex items-center gap-2">
              {memoText.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleMemoChange('')}
                  className="text-[11px] text-slate-400 hover:text-rose-300 transition-colors"
                >
                  비우기
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsMemoOpen(false)}
                className="text-xs text-slate-400 hover:text-white px-1"
                aria-label="메모장 닫기"
              >
                ✕
              </button>
            </div>
          </div>
          <div className="p-3">
            <textarea
              value={memoText}
              onChange={(e) => handleMemoChange(e.target.value)}
              rows={5}
              placeholder="단서 숫자, 알파벳, 비밀번호 후보를 자유롭게 적어두세요."
              className="w-full rounded-xl bg-slate-950/90 border border-slate-800 focus:border-sky-500/60 focus:outline-none p-2.5 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 resize-y leading-relaxed"
            />
            <p className="mt-1.5 text-[10px] text-slate-500">
              이 기기에 자동 저장됩니다 · 씬을 이동해도 유지돼요
            </p>
          </div>
        </div>
      )}
    </div>
  );
}