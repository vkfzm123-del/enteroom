'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

interface MyGame {
  id: string;
  title: string;
  genre?: string | null;
  difficulty?: string | null;
  status?: string | null;
  thumbnail_url?: string | null;
  created_at: string;
  scenes?: { id: string; pins?: unknown[] }[];
}

export default function MyPage() {
  const [user, setUser] = useState<{
    id: string;
    email?: string;
    nickname?: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const [tab, setTab] = useState<'published' | 'draft' | 'liked' | 'account'>('published');
  const [myGames, setMyGames] = useState<MyGame[]>([]);
  const [likedGames, setLikedGames] = useState<MyGame[]>([]);

  // Account settings
  const [nickname, setNickname] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accountBusy, setAccountBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      const { data: userRes } = await supabase.auth.getUser();
      const u = userRes.user;
      if (!u) {
        setUser(null);
        setLoading(false);
        return;
      }

      const nick = u.user_metadata?.nickname || u.email?.split('@')[0] || '';
      setUser({ id: u.id, email: u.email, nickname: nick });
      setNickname(nick);

      // If arriving from password reset email link, open account tab automatically
      if (typeof window !== 'undefined' && window.location.hash.includes('type=recovery')) {
        setTab('account');
        showToast('새 비밀번호를 입력해 변경을 완료해 주세요.');
      }

      const [myRes, likeRes] = await Promise.all([
        supabase
          .from('games')
          .select('id, title, genre, difficulty, status, thumbnail_url, created_at, scenes')
          .eq('user_id', u.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('game_likes')
          .select('game_id')
          .eq('user_id', u.id),
      ]);

      if (myRes.data) {
        setMyGames(myRes.data as MyGame[]);
      }

      if (likeRes.data && likeRes.data.length > 0) {
        const ids = likeRes.data.map((l) => l.game_id);
        const { data: likedData } = await supabase
          .from('games')
          .select('id, title, genre, difficulty, status, thumbnail_url, created_at, scenes')
          .in('id', ids)
          .eq('status', 'published');
        if (likedData) setLikedGames(likedData as MyGame[]);
      }

      setLoading(false);
    };

    init();
  }, []);

  const handleDeleteGame = async (game: MyGame) => {
    if (!user) return;
    if (!confirm(`'${game.title}' 방탈출을 정말 삭제할까요?`)) return;
    const { error } = await supabase
      .from('games')
      .delete()
      .eq('id', game.id)
      .eq('user_id', user.id);
    if (!error) {
      setMyGames((prev) => prev.filter((g) => g.id !== game.id));
      showToast('삭제되었습니다.');
    }
  };

  const handleUpdateNickname = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) return;
    setAccountBusy(true);
    const { error } = await supabase.auth.updateUser({
      data: { nickname: nickname.trim() },
    });
    setAccountBusy(false);
    if (error) {
      showToast(`닉네임 변경 실패: ${error.message}`);
    } else {
      setUser((prev) => (prev ? { ...prev, nickname: nickname.trim() } : prev));
      showToast('닉네임이 변경되었습니다!');
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast('비밀번호는 6자 이상 입력해 주세요.');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('비밀번호 확인이 일치하지 않습니다.');
      return;
    }
    setAccountBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setAccountBusy(false);
    if (error) {
      showToast(`비밀번호 변경 실패: ${error.message}`);
    } else {
      setNewPassword('');
      setConfirmPassword('');
      showToast('비밀번호가 성공적으로 변경되었습니다!');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        마이페이지를 불러오는 중...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col items-center justify-center gap-4 p-6">
        <p className="text-sm">마이페이지를 보려면 먼저 로그인해 주세요.</p>
        <Link
          href="/"
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
        >
          홈으로 돌아가기
        </Link>
      </div>
    );
  }

  const publishedList = myGames.filter((g) => g.status !== 'draft');
  const draftList = myGames.filter((g) => g.status === 'draft');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/" className="text-sm font-semibold text-slate-300 hover:text-white">
            ← ENTEROOM 홈
          </Link>
          <Link
            href="/editor"
            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold"
          >
            + 새 방탈출 만들기
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white">
              {user.nickname || '제작자'}님의 마이페이지
            </h1>
            <p className="text-xs text-slate-400 mt-1">{user.email}</p>
          </div>
          <div className="flex gap-3 text-xs">
            <div className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-center">
              <div className="text-slate-400">배포한 방</div>
              <div className="text-base font-bold text-indigo-300">{publishedList.length}</div>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-center">
              <div className="text-slate-400">임시저장</div>
              <div className="text-base font-bold text-amber-300">{draftList.length}</div>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 text-center">
              <div className="text-slate-400">좋아요</div>
              <div className="text-base font-bold text-rose-300">{likedGames.length}</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
          {[
            { id: 'published', label: `🚀 배포한 방 (${publishedList.length})` },
            { id: 'draft', label: `📝 임시저장 (${draftList.length})` },
            { id: 'liked', label: `❤️ 좋아요한 방 (${likedGames.length})` },
            { id: 'account', label: '⚙️ 계정 / 비밀번호 변경' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                tab === t.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Published Tab */}
        {tab === 'published' && (
          publishedList.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400 border border-dashed border-slate-800 rounded-2xl">
              아직 배포한 방탈출이 없습니다.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {publishedList.map((g) => (
                <div key={g.id} className="bg-slate-900/70 border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
                  <Link href={`/game/${g.id}`} className="block aspect-[16/10] bg-slate-950 overflow-hidden">
                    {g.thumbnail_url ? (
                      <img src={g.thumbnail_url} alt={g.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">썸네일 없음</div>
                    )}
                  </Link>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-white truncate">{g.title}</h3>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {g.genre || '미분류'} · {g.difficulty || '보통'} · 씬 {g.scenes?.length || 0}개
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        href={`/editor?edit=${g.id}`}
                        className="flex-1 py-1.5 rounded-lg bg-slate-800 hover:bg-sky-600 text-sky-300 hover:text-white text-xs font-semibold text-center transition-colors"
                      >
                        ✏️ 수정
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteGame(g)}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-rose-300 hover:text-white text-xs font-semibold transition-colors"
                      >
                        🗑️ 삭제
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* Draft Tab */}
        {tab === 'draft' && (
          draftList.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400 border border-dashed border-slate-800 rounded-2xl">
              임시저장 중인 방탈출이 없습니다. 에디터에서 [임시저장]을 누르면 여기에 보관됩니다!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {draftList.map((g) => (
                <div key={g.id} className="bg-slate-900/70 border border-amber-500/30 rounded-2xl overflow-hidden flex flex-col">
                  <div className="aspect-[16/10] bg-slate-950 overflow-hidden relative">
                    {g.thumbnail_url ? (
                      <img src={g.thumbnail_url} alt={g.title} className="w-full h-full object-cover opacity-80" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">썸네일 없음</div>
                    )}
                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-amber-500/90 text-slate-950 text-[11px] font-bold">
                      임시저장
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-white truncate">{g.title}</h3>
                      <p className="text-[11px] text-slate-400 mt-1">
                        씬 {g.scenes?.length || 0}개 · {new Date(g.created_at).toLocaleDateString('ko-KR')}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        href={`/editor?edit=${g.id}`}
                        className="flex-1 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold text-center transition-colors"
                      >
                        이어서 만들기 →
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteGame(g)}
                        className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-rose-600 text-rose-300 hover:text-white text-xs font-semibold transition-colors"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* Liked Tab */}
        {tab === 'liked' && (
          likedGames.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400 border border-dashed border-slate-800 rounded-2xl">
              아직 좋아요를 누른 방탈출이 없습니다.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {likedGames.map((g) => (
                <Link
                  key={g.id}
                  href={`/game/${g.id}`}
                  className="bg-slate-900/70 border border-slate-800 hover:border-indigo-400/50 rounded-2xl overflow-hidden block transition"
                >
                  <div className="aspect-[16/10] bg-slate-950 overflow-hidden">
                    {g.thumbnail_url ? (
                      <img src={g.thumbnail_url} alt={g.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">썸네일 없음</div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="text-sm font-bold text-white truncate">{g.title}</h3>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {g.genre || '미분류'} · {g.difficulty || '보통'}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )
        )}

        {/* Account Settings Tab */}
        {tab === 'account' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form
              onSubmit={handleUpdateNickname}
              className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-sm font-bold text-white">닉네임 변경</h2>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="새 닉네임 입력"
                className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-400 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={accountBusy}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-60"
              >
                닉네임 저장
              </button>
            </form>

            <form
              onSubmit={handleUpdatePassword}
              className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-sm font-bold text-white">비밀번호 변경</h2>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="새 비밀번호 (6자 이상)"
                minLength={6}
                required
                className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-400 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="새 비밀번호 확인"
                minLength={6}
                required
                className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-400 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={accountBusy}
                className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold disabled:opacity-60"
              >
                비밀번호 변경하기
              </button>
            </form>
          </div>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 border border-sky-500/50 text-slate-100 px-4 py-2.5 rounded-xl shadow-2xl text-xs font-medium">
          {toast}
        </div>
      )}
    </div>
  );
}