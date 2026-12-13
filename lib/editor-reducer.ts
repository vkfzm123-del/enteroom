import type { EditorAction, EditorState } from "@/types/editor";
import {
  createHotspot,
  createNewScene,
  INITIAL_EDITOR_STATE,
} from "@/lib/editor-mock-data";

export function editorReducer(
  state: EditorState,
  action: EditorAction,
): EditorState {
  switch (action.type) {
    case "SET_GAME_TITLE":
      return { ...state, gameTitle: action.title, lastSavedAt: new Date() };

    case "SET_ACTIVE_SCENE":
      return {
        ...state,
        activeSceneId: action.sceneId,
        selectedHotspotId: null,
      };

    case "SELECT_HOTSPOT":
      return { ...state, selectedHotspotId: action.hotspotId };

    case "ADD_SCENE": {
      const newScene = createNewScene(state.scenes.length + 1);
      return {
        ...state,
        scenes: [...state.scenes, newScene],
        activeSceneId: newScene.id,
        selectedHotspotId: null,
        lastSavedAt: new Date(),
      };
    }

    case "UPDATE_SCENE":
      return {
        ...state,
        scenes: state.scenes.map((scene) =>
          scene.id === action.sceneId ? { ...scene, ...action.updates } : scene,
        ),
        lastSavedAt: new Date(),
      };

    case "ADD_HOTSPOT":
      return {
        ...state,
        scenes: state.scenes.map((scene) =>
          scene.id === action.sceneId
            ? { ...scene, hotspots: [...scene.hotspots, action.hotspot] }
            : scene,
        ),
        selectedHotspotId: action.hotspot.id,
        lastSavedAt: new Date(),
      };

    case "UPDATE_HOTSPOT":
      return {
        ...state,
        scenes: state.scenes.map((scene) =>
          scene.id === action.sceneId
            ? {
                ...scene,
                hotspots: scene.hotspots.map((hs) =>
                  hs.id === action.hotspotId ? { ...hs, ...action.updates } : hs,
                ),
              }
            : scene,
        ),
        lastSavedAt: new Date(),
      };

    case "DELETE_HOTSPOT":
      return {
        ...state,
        scenes: state.scenes.map((scene) =>
          scene.id === action.sceneId
            ? {
                ...scene,
                hotspots: scene.hotspots.filter((hs) => hs.id !== action.hotspotId),
              }
            : scene,
        ),
        selectedHotspotId:
          state.selectedHotspotId === action.hotspotId
            ? null
            : state.selectedHotspotId,
        lastSavedAt: new Date(),
      };

    case "APPLY_BACKGROUND": {
      const activeId = state.activeSceneId;
      return {
        ...state,
        scenes: state.scenes.map((scene) =>
          scene.id === activeId
            ? {
                ...scene,
                backgroundId: action.asset.id,
                backgroundGradient: action.asset.gradient,
                backgroundEmoji: action.asset.emoji,
              }
            : scene,
        ),
        lastSavedAt: new Date(),
      };
    }

    case "ADD_PROP": {
      const activeId = state.activeSceneId;
      const newProp = {
        id: `prop-${Date.now()}`,
        assetId: action.asset.id,
        emoji: action.asset.emoji,
        label: action.asset.label,
        x: 20 + Math.random() * 60,
        y: 30 + Math.random() * 40,
      };
      return {
        ...state,
        scenes: state.scenes.map((scene) =>
          scene.id === activeId
            ? { ...scene, props: [...scene.props, newProp] }
            : scene,
        ),
        lastSavedAt: new Date(),
      };
    }

    case "HYDRATE":
      return {
        ...action.state,
        lastSavedAt: action.state.lastSavedAt ?? new Date(),
      };

    case "MARK_SAVED":
      return { ...state, lastSavedAt: new Date() };

    default:
      return state;
  }
}

export { INITIAL_EDITOR_STATE, createHotspot };
