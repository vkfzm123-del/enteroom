'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

interface GameItem {
  id: string;
  title: string;
  genre?: string | null;
  difficulty?: string | null;
  thumbnail_url?: string | null;
  author_name?: string | null;
  user_id?: string | null;
  created_at: string;
  scenes?: { id: string; pins?: unknown[] }[];
}

export function GameFeed() {
  const [games, setGames] = useState<GameItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, session) => {
      setCurrentUserId(session?.user?.id || null);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const fetchGames = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('games')
        .select('id, title, genre, difficulty, thumbnail_url, author_name, user_id, created_at, scenes')
        .eq('status', 'published')
        .order('created_at', { ascending: false });

      if (!error && data) {
        setGames(data as GameItem[]);
      }
      setLoading(false);
    };
    fetchGames();
  }, []);

  const handleDelete = async (e: React.MouseEvent, game: GameItem) => {
    e.preventDefault();
    e.stopPropagation();
    if (!currentUserId || currentUserId !== game.user_id) return;
    if (!confirm(`'${game.title}' 게임을 삭제할까요?`)) return;

    const { error } = await supabase
      .from('games')
      .delete()
      .eq('id', game.id)
      .eq('user_id', currentUserId);

    if (!error) {
      setGames((prev) => prev.filter((g) => g.id !== game.id));
    }
  };

  const q = searchQuery.trim().toLowerCase();
  const filteredGames = q
    ? games.filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          (g.author_name || '').toLowerCase().includes(q) ||
          (g.genre || '').toLowerCase().includes(q)
      )
    : games;

  return (
    <section className="px-4 pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              최신 방탈출 게임
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              커뮤니티에서 만든 최신 스토리를 클릭해 상세 정보와 후기를 확인해 보세요
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="제목, 제작자, 장르 검색..."
              className="w-full sm:w-64 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-white placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none"
            />
            <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-400">
              {filteredGames.length}개
            </span>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-400">
            방탈출 목록을 불러오는 중...
          </div>
        ) : filteredGames.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 py-16 text-center text-sm text-slate-400">
            {q ? `'${searchQuery}'에 해당하는 게임이 없습니다.` : '아직 등록된 방탈출이 없습니다. 첫 번째 작품을 만들어 보세요!'}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGames.map((game) => {
              const sceneCount = game.scenes?.length || 0;
              const pinCount =
                game.scenes?.reduce((acc, s) => acc + (s.pins?.length || 0), 0) || 0;
              const isOwner = Boolean(currentUserId && game.user_id === currentUserId);

              return (
                <div
                  key={game.id}
                  className="group relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70 transition hover:border-indigo-400/50"
                >
                  <Link href={`/game/${game.id}`} className="block">
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
                      {game.thumbnail_url ? (
                        <img
                          src={game.thumbnail_url}
                          alt={game.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-slate-500">
                          썸네일 없음
                        </div>
                      )}

                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        {game.genre && (
                          <span className="rounded-full bg-slate-950/80 backdrop-blur px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300 border border-indigo-400/30">
                            {game.genre}
                          </span>
                        )}
                        {game.difficulty && (
                          <span className="rounded-full bg-slate-950/80 backdrop-blur px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 border border-amber-400/30">
                            {game.difficulty}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-4 space-y-2.5">
                      <h3 className="text-base font-bold text-white truncate">
                        {game.title}
                      </h3>
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded bg-white/5 px-2 py-0.5">
                            씬 {sceneCount}개
                          </span>
                          <span className="rounded bg-white/5 px-2 py-0.5">
                            장치 {pinCount}개
                          </span>
                        </div>
                        <span>{game.author_name || '익명'}</span>
                      </div>
                    </div>
                  </Link>

                  {isOwner && (
                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      <Link
                        href={`/editor?edit=${game.id}`}
                        className="rounded-lg bg-slate-950/85 hover:bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:text-white border border-white/10 transition-colors"
                      >
                        ✏️ 수정
                      </Link>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, game)}
                        className="rounded-lg bg-slate-950/85 hover:bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:text-white border border-white/10 transition-colors"
                      >
                        🗑️ 삭제
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}