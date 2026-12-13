export type GameGenre =
  | "공포/미스터리"
  | "로맨스/감성"
  | "코믹/일상"
  | "SF/판타지"
  | "하드보일드 추리";

export type GenreTag = "[공포]" | "[미스터리]" | "[로맨스]" | "[SF]" | "[추리]" | "[코믹]";

export interface EscapeRoomGame {
  id: string;
  title: string;
  genreTag: GenreTag;
  genre: GameGenre;
  creatorName: string;
  playCount: number;
  thumbnailGradient: string;
  thumbnailEmoji: string;
}
