export type HotspotTriggerType = "go-to-scene" | "quiz-unlock" | "show-dialogue";

export type BgmPreset = "horror-mystery" | "emotional-classic" | "comic-casual" | "none";

export type SfxPreset = "door-open" | "lock-click" | "creak" | "none";

export type HotspotShape = "pin" | "rect";

export interface Hotspot {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  shape: HotspotShape;
  triggerType: HotspotTriggerType;
  targetSceneId?: string;
  quizQuestion?: string;
  quizPassword?: string;
  dialogueText?: string;
  hint?: string;
}

export interface SceneProp {
  id: string;
  assetId: string;
  emoji: string;
  label: string;
  x: number;
  y: number;
}

export interface Scene {
  id: string;
  number: number;
  title: string;
  backgroundId: string;
  backgroundGradient: string;
  backgroundEmoji: string;
  dialogue: string;
  imagePrompt: string;
  bgm: BgmPreset;
  sfx: SfxPreset;
  hotspots: Hotspot[];
  props: SceneProp[];
}

export interface BackgroundAsset {
  id: string;
  label: string;
  gradient: string;
  emoji: string;
}

export interface PropAsset {
  id: string;
  label: string;
  emoji: string;
}

export interface EditorState {
  gameTitle: string;
  synopsis?: string;
  scenes: Scene[];
  activeSceneId: string;
  selectedHotspotId: string | null;
  lastSavedAt: Date;
}

export type SidebarTab = "scenes" | "assets";

export type EditorAction =
  | { type: "SET_GAME_TITLE"; title: string }
  | { type: "SET_ACTIVE_SCENE"; sceneId: string }
  | { type: "SELECT_HOTSPOT"; hotspotId: string | null }
  | { type: "ADD_SCENE" }
  | { type: "UPDATE_SCENE"; sceneId: string; updates: Partial<Scene> }
  | { type: "ADD_HOTSPOT"; sceneId: string; hotspot: Hotspot }
  | { type: "UPDATE_HOTSPOT"; sceneId: string; hotspotId: string; updates: Partial<Hotspot> }
  | { type: "DELETE_HOTSPOT"; sceneId: string; hotspotId: string }
  | { type: "APPLY_BACKGROUND"; asset: BackgroundAsset }
  | { type: "ADD_PROP"; asset: PropAsset }
  | { type: "HYDRATE"; state: EditorState }
  | { type: "MARK_SAVED" };
