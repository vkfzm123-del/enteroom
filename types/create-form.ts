export type CreationMode = "original" | "ai-enriched";

export type VisualStyle = "webtoon" | "dark-horror" | "pixel-art" | "3d-graphic";

export type SceneCountLimit = "short" | "standard" | "long";

export type PuzzleStyleLevel = 1 | 2 | 3 | 4 | 5;

export interface CreateFormState {
  mode: CreationMode;
  storyText: string;
  genre: GameGenre;
  visualStyle: VisualStyle;
  styleReferenceFile: File | null;
  sceneCountLimit: SceneCountLimit;
  puzzleStyleLevel: PuzzleStyleLevel;
}

export type GameGenre =
  | "공포/미스터리"
  | "로맨스/감성"
  | "코믹/일상"
  | "SF/판타지"
  | "하드보일드 추리";

export interface VisualStyleOption {
  id: VisualStyle;
  label: string;
  description: string;
  gradient: string;
  emoji: string;
}

export interface SceneCountOption {
  id: SceneCountLimit;
  label: string;
  description: string;
}

export interface PuzzleStyleOption {
  level: PuzzleStyleLevel;
  label: string;
  description: string;
}

export interface LoadingStatusMessage {
  minProgress: number;
  maxProgress: number;
  message: string;
}
