'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

interface GameDetail {
  id: string;
  title: string;
  description?: string | null;
  genre?: string | null;
  difficulty?: string | null;
  is_public?: boolean | null;
  play_count?: number | null;
  clear_count?: number | null;
  thumbnail_url?: string | null;
  author_name?: string | null;
  user_id?: string | null;
  created_at: string;
  scenes?: { id: string; pins?: unknown[] }[];
}

interface CommentItem {
  id: string;
  user_id: string;
  author_name: string;
  content: string;
  created_at: string;
}

export default function GameDetailPage() {
  const params = useParams();
  const router = useRouter();
  const gameId = typeof params?.id === 'string' ? params.id : '';

  const [game, setGame] = useState<GameDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<{
    id: string;
    email?: string;
    nickname?: string;
  } | null>(null);

  const [likeCount, setLikeCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [likeBusy, setLikeBusy] = useState(false);

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentInput, setCommentInput] = useState('');
  const [commentBusy, setCommentBusy] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('저작권 침해');
  const [reportDetail, setReportDetail] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setCurrentUser({
          id: data.user.id,
          email: data.user.email,
          nickname: data.user.user_metadata?.nickname,
        });
      }
    });
  }, []);

  useEffect(() => {
    if (!gameId) return;
    let cancelled = false;

    const loadAll = async () => {
      setLoading(true);
      const [gameRes, likesRes, commentsRes, userRes] = await Promise.all([
        supabase
          .from('games')
          .select(
            'id, title, description, genre, difficulty, is_public, play_count, clear_count, thumbnail_url, author_name, user_id, created_at, scenes'
          )
          .eq('id', gameId)
          .single(),
        supabase.from('game_likes').select('user_id').eq('game_id', gameId),
        supabase
          .from('game_comments')
          .select('id, user_id, author_name, content, created_at')
          .eq('game_id', gameId)
          .order('created_at', { ascending: false }),
        supabase.auth.getUser(),
      ]);

      if (cancelled) return;

      if (gameRes.data) setGame(gameRes.data as GameDetail);
      if (likesRes.data) {
        setLikeCount(likesRes.data.length);
        const uid = userRes.data.user?.id;
        setIsLiked(Boolean(uid && likesRes.data.some((l) => l.user_id === uid)));
      }
      if (commentsRes.data) setComments(commentsRes.data as CommentItem[]);
      setLoading(false);
    };

    loadAll();
    return () => {
      cancelled = true;
    };
  }, [gameId]);

  const handleToggleLike = async () => {
    if (!currentUser) {
      showToast('좋아요를 누르려면 홈에서 먼저 로그인해 주세요.');
      return;
    }
    if (likeBusy) return;
    setLikeBusy(true);

    if (isLiked) {
      const { error } = await supabase
        .from('game_likes')
        .delete()
        .eq('game_id', gameId)
        .eq('user_id', currentUser.id);
      if (!error) {
        setIsLiked(false);
        setLikeCount((c) => Math.max(0, c - 1));
      }
    } else {
      const { error } = await supabase
        .from('game_likes')
        .insert({ game_id: gameId, user_id: currentUser.id });
      if (!error) {
        setIsLiked(true);
        setLikeCount((c) => c + 1);
      }
    }
    setLikeBusy(false);
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: game?.title || 'ENTEROOM 방탈출',
          text: game?.description || '직접 만든 방탈출에 도전해 보세요!',
          url,
        });
        return;
      } catch {}
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast('링크가 복사되었습니다! 카톡이나 커뮤니티에 붙여넣어 공유하세요.');
    } catch {
      showToast('주소창의 링크를 복사해 공유해 주세요.');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      showToast('신고하려면 먼저 로그인해 주세요.');
      return;
    }
    setReportBusy(true);
    const { data, error } = await supabase.rpc('report_game', {
      target_game_id: gameId,
      report_reason: reportReason,
      report_detail: reportDetail.trim() || null,
    });
    setReportBusy(false);

    if (error) {
      showToast('신고 접수 중 오류가 발생했습니다.');
      return;
    }

    setReportOpen(false);
    setReportDetail('');
    if (data === 'already_reported') {
      showToast('이미 신고한 게임입니다.');
    } else if (data === 'hidden') {
      showToast('신고가 누적되어 해당 게임이 자동으로 임시 숨김 처리되었습니다.');
    } else {
      showToast('신고가 접수되었습니다. 빠르게 검토하겠습니다.');
    }
  };

  const handleDeleteGame = async () => {
    if (!game || !currentUser || currentUser.id !== game.user_id) return;
    if (!confirm(`'${game.title}' 게임을 정말 삭제할까요?`)) return;
    const { error } = await supabase
      .from('games')
      .delete()
      .eq('id', game.id)
      .eq('user_id', currentUser.id);
    if (!error) router.push('/');
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      showToast('댓글을 남기려면 먼저 로그인해 주세요.');
      return;
    }
    const content = commentInput.trim();
    if (!content || commentBusy) return;

    setCommentBusy(true);
    const authorName =
      currentUser.nickname || currentUser.email?.split('@')[0] || '플레이어';

    const { data, error } = await supabase
      .from('game_comments')
      .insert({
        game_id: gameId,
        user_id: currentUser.id,
        author_name: authorName,
        content,
      })
      .select('id, user_id, author_name, content, created_at')
      .single();

    if (!error && data) {
      setComments((prev) => [data as CommentItem, ...prev]);
      setCommentInput('');
      showToast('후기가 등록되었습니다!');
    }
    setCommentBusy(false);
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!currentUser) return;
    const { error } = await supabase
      .from('game_comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', currentUser.id);
    if (!error) setComments((prev) => prev.filter((c) => c.id !== commentId));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        게임 정보를 불러오는 중...
      </div>
    );
  }

  if (!game) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex flex-col items-center justify-center gap-4 p-6">
        <p className="text-sm">존재하지 않거나 삭제·숨김 처리된 방탈출입니다.</p>
        <Link
          href="/"
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
        >
          홈으로 돌아가기
        </Link>
      </div>
    );
  }

  const plays = game.play_count || 0;
  const clears = game.clear_count || 0;
  const clearRate = plays > 0 ? Math.min(100, Math.round((clears / plays) * 100)) : null;
  const sceneCount = game.scenes?.length || 0;
  const pinCount =
    game.scenes?.reduce((acc, s) => acc + (s.pins?.length || 0), 0) || 0;
  const isOwner = Boolean(currentUser && game.user_id === currentUser.id);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link
            href="/"
            className="text-xs sm:text-sm font-semibold text-slate-300 hover:text-white flex items-center gap-1.5"
          >
            <span>←</span>
            <span>ENTEROOM 홈</span>
          </Link>
          <div className="flex items-center gap-2">
            {isOwner ? (
              <>
                <Link
                  href={`/editor?edit=${game.id}`}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-xs font-semibold"
                >
                  ✏️ 수정
                </Link>
                <button
                  type="button"
                  onClick={handleDeleteGame}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-rose-300 hover:text-white border border-slate-700 text-xs font-semibold transition-colors"
                >
                  🗑️ 삭제
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!currentUser) {
                    showToast('신고하려면 홈에서 먼저 로그인해 주세요.');
                    return;
                  }
                  setReportOpen(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 border border-slate-800 text-xs font-medium transition-colors"
              >
                🚨 신고
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        <section className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 sm:p-6">
          <div className="md:col-span-5">
            <div className="aspect-[8/9] w-full rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center">
              {game.thumbnail_url ? (
                <img
                  src={game.thumbnail_url}
                  alt={game.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs text-slate-500">썸네일 없음</span>
              )}
            </div>
          </div>

          <div className="md:col-span-7 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {game.genre && (
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold">
                    {game.genre}
                  </span>
                )}
                {game.difficulty && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-semibold">
                    난이도 · {game.difficulty}
                  </span>
                )}
                {game.is_public === false && (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold">
                    🔒 링크 전용
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                {game.title}
              </h1>

              <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
                <span>제작자: {game.author_name || '익명 제작자'}</span>
                <span>·</span>
                <span>▶ {plays}회 플레이</span>
                <span>·</span>
                <span>
                  🏆 {clearRate === null ? '첫 탈출 대기 중' : `탈출률 ${clearRate}%`}
                </span>
                <span>·</span>
                <span>씬 {sceneCount}개 / 장치 {pinCount}개</span>
              </div>

              <div className="pt-2">
                <h2 className="text-xs font-semibold text-slate-400 mb-1.5">
                  게임 소개
                </h2>
                <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap bg-slate-950/70 border border-slate-800/80 rounded-xl p-4 min-h-[96px]">
                  {game.description?.trim()
                    ? game.description
                    : '등록된 게임 소개글이 없습니다. 지금 바로 도전해 보세요!'}
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <Link
                href={`/play/${game.id}`}
                className="block w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-center text-sm sm:text-base shadow-lg shadow-indigo-600/25 transition-colors"
              >
                ▶ 방탈출 플레이 시작하기
              </Link>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleToggleLike}
                  disabled={likeBusy}
                  className={`py-2.5 px-4 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                    isLiked
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                      : 'bg-slate-950 hover:bg-slate-800 border-slate-700 text-slate-200'
                  }`}
                >
                  <span>{isLiked ? '❤️' : '🤍'}</span>
                  <span>좋아요 {likeCount}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="py-2.5 px-4 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <span>🔗</span>
                  <span>공유하기</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-bold text-white">
            💬 플레이 후기 &amp; 댓글 ({comments.length})
          </h2>

          <form onSubmit={handleAddComment} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder={
                currentUser
                  ? '플레이 후기나 제작자에게 응원의 한마디를 남겨보세요! (스포일러 주의)'
                  : '댓글을 작성하려면 홈에서 먼저 로그인해 주세요.'
              }
              disabled={!currentUser || commentBusy}
              className="flex-1 bg-slate-950 border border-slate-700 focus:border-indigo-400 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!currentUser || commentBusy || !commentInput.trim()}
              className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm disabled:opacity-50 transition-colors shrink-0"
            >
              등록
            </button>
          </form>

          {comments.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">
              아직 남겨진 후기가 없습니다. 첫 번째 댓글을 남겨보세요!
            </p>
          ) : (
            <ul className="space-y-3">
              {comments.map((c) => (
                <li
                  key={c.id}
                  className="bg-slate-950/70 border border-slate-800/90 rounded-xl p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-bold text-slate-200">{c.author_name}</span>
                      <span className="text-slate-500">
                        {new Date(c.created_at).toLocaleDateString('ko-KR')}
                      </span>
                    </div>
                    {currentUser?.id === c.user_id && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(c.id)}
                        className="text-[11px] text-slate-500 hover:text-rose-400"
                      >
                        삭제
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {c.content}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-900 py-6 text-center text-[11px] text-slate-500 px-4">
        ENTEROOM · 저작권 침해 및 부적절한 콘텐츠 삭제 요청: vkfzm123@gmail.com
      </footer>

      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">🚨 게임 신고하기</h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="text-slate-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2">
              {['저작권 침해', '음란물·선정적/불법 이미지', '욕설·혐오·스팸', '기타'].map(
                (r) => (
                  <label
                    key={r}
                    className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="reason"
                      checked={reportReason === r}
                      onChange={() => setReportReason(r)}
                      className="text-rose-500"
                    />
                    <span>{r}</span>
                  </label>
                )
              )}
            </div>
            <textarea
              rows={3}
              value={reportDetail}
              onChange={(e) => setReportDetail(e.target.value)}
              placeholder="상세 사유를 적어주세요 (선택)"
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs text-white focus:border-rose-400 focus:outline-none resize-none"
            />
            <button
              type="submit"
              disabled={reportBusy}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold disabled:opacity-60"
            >
              {reportBusy ? '접수 중...' : '신고 접수하기'}
            </button>
          </form>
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