"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

interface GameSceneSummary {
  id: string;
  pins?: { id: string }[];
}

interface PublishedGame {
  id: string;
  title: string;
  thumbnail_url: string | null;
  scenes: GameSceneSummary[] | null;
  created_at: string;
  user_id?: string | null;
  author_name?: string | null;
}

export function GameFeed() {
  const [games, setGames] = useState<PublishedGame[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUserId(session?.user?.id || null);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchGames = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("games")
        .select("id, title, thumbnail_url, scenes, created_at, user_id, author_name")
        .order("created_at", { ascending: false });

      if (cancelled) return;
      if (error) {
        console.error("[GameFeed 불러오기 오류]:", error);
        setErrorMsg("게임 목록을 불러오지 못했습니다.");
      } else {
        setGames((data as PublishedGame[]) || []);
      }
      setLoading(false);
    };

    fetchGames();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleDeleteGame = async (
    gameId: string,
    title: string,
    e: React.MouseEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!window.confirm(`'${title}' 방탈출을 정말 삭제하시겠습니까?`)) return;

    setDeletingId(gameId);
    const { error } = await supabase.from("games").delete().eq("id", gameId);
    if (error) {
      alert(`삭제에 실패했습니다: ${error.message}`);
    } else {
      setGames((prev) => prev.filter((g) => g.id !== gameId));
    }
    setDeletingId(null);
  };

  const filteredGames = games.filter((game) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      game.title.toLowerCase().includes(q) ||
      (game.author_name || "").toLowerCase().includes(q)
    );
  });

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString("ko-KR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
    } catch {
      return "";
    }
  };

  return (
    <section className="px-4 pb-16 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              최신 방탈출 게임
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              커뮤니티에서 만든 최신 스토리를 클릭해 바로 플레이해 보세요
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="제목 또는 제작자 검색..."
              className="w-full sm:w-64 rounded-full border border-white/10 bg-slate-900/90 px-4 py-2 text-xs sm:text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none"
            />
            <span className="hidden shrink-0 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-400 sm:inline">
              {loading ? "불러오는 중..." : `${filteredGames.length}개`}
            </span>
          </div>
        </div>

        {loading && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="overflow-hidden rounded-2xl border border-white/5 bg-slate-900/60 animate-pulse"
              >
                <div className="aspect-[16/10] bg-slate-800/80" />
                <div className="p-4 space-y-2.5">
                  <div className="h-4 w-2/3 rounded bg-slate-800" />
                  <div className="h-3 w-1/2 rounded bg-slate-800/70" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && errorMsg && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-8 text-center text-sm text-rose-300">
            {errorMsg}
          </div>
        )}

        {!loading && !errorMsg && filteredGames.length === 0 && (
          <div className="rounded-2xl border border-dashed border-white/10 bg-slate-900/40 p-12 text-center space-y-4">
            <div className="text-4xl">🚪</div>
            <p className="text-base font-semibold text-white">
              {searchQuery
                ? `'${searchQuery}'에 해당하는 방탈출이 없습니다`
                : "아직 등록된 방탈출 게임이 없습니다"}
            </p>
            {!searchQuery && (
              <Link
                href="/editor"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
              >
                + 첫 방탈출 만들기
              </Link>
            )}
          </div>
        )}

        {!loading && !errorMsg && filteredGames.length > 0 && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGames.map((game) => {
              const sceneCount = game.scenes?.length || 0;
              const pinCount = (game.scenes || []).reduce(
                (acc, s) => acc + (s.pins?.length || 0),
                0
              );
              const isOwner =
                Boolean(currentUserId) && game.user_id === currentUserId;

              return (
                <Link
                  key={game.id}
                  href={`/play/${game.id}`}
                  className="group overflow-hidden rounded-2xl border border-white/10 bg-slate-900/70 transition-all duration-200 hover:-translate-y-1 hover:border-violet-400/50 hover:shadow-xl hover:shadow-violet-500/10 flex flex-col"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950 flex items-center justify-center">
                    {game.thumbnail_url ? (
                      <img
                        src={game.thumbnail_url}
                        alt={game.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1 text-slate-600">
                        <span className="text-3xl">🔑</span>
                        <span className="text-xs">썸네일 없음</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />

                    {isOwner && (
                      <button
                        type="button"
                        disabled={deletingId === game.id}
                        onClick={(e) => handleDeleteGame(game.id, game.title, e)}
                        title="내 방탈출 삭제"
                        className="absolute top-2.5 right-2.5 rounded-lg bg-slate-950/85 hover:bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:text-white border border-rose-500/40 transition-colors"
                      >
                        {deletingId === game.id ? "삭제 중..." : "🗑️ 삭제"}
                      </button>
                    )}

                    <span className="absolute bottom-2.5 right-2.5 rounded-full bg-slate-950/80 backdrop-blur px-2.5 py-0.5 text-[11px] font-medium text-violet-300 border border-white/10">
                      ▶ 플레이하기
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                    <div>
                      <h3 className="text-base font-bold text-white group-hover:text-violet-300 transition-colors line-clamp-1">
                        {game.title}
                      </h3>
                      {game.author_name && (
                        <p className="mt-0.5 text-xs text-slate-500">
                          by {game.author_name}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-white/5 px-2 py-0.5 border border-white/5">
                          씬 {sceneCount}개
                        </span>
                        <span className="rounded-md bg-white/5 px-2 py-0.5 border border-white/5">
                          장치 {pinCount}개
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500">
                        {formatDate(game.created_at)}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}