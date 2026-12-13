export type GeneratedBgmPreset = "horror" | "mystery" | "emotional" | "comic";

export type GeneratedActionType = "QUIZ" | "NEXT_SCENE" | "DIALOGUE";

export type GenerateStoryMode = "rewrite" | "original";

export interface GenerateStoryRequest {
  storyText: string;
  mode: GenerateStoryMode | string;
  genre: string;
  style: string;
  sceneCount: number | string;
  puzzleLevel: number;
}

export interface GeneratedHotspot {
  id: string;
  x: number;
  y: number;
  label: string;
  actionType: GeneratedActionType;
  targetSceneId?: string;
  quizQuestion?: string;
  quizAnswer?: string;
  hint?: string;
}

export interface GeneratedScene {
  id: string;
  title: string;
  bgImagePrompt: string;
  dialogue: string;
  hotspots: GeneratedHotspot[];
}

export interface GeneratedEscapeRoom {
  title: string;
  synopsis: string;
  bgmPreset: GeneratedBgmPreset;
  scenes: GeneratedScene[];
}
