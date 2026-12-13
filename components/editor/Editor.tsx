"use client";

import { useEffect, useReducer, useState } from "react";
import {
  createHotspot,
  editorReducer,
  INITIAL_EDITOR_STATE,
} from "@/lib/editor-reducer";
import {
  generatedRoomToEditorState,
  readGeneratedRoomFromStorage,
} from "@/lib/generated-story";
import type { SidebarTab } from "@/types/editor";
import { GameCanvas } from "./GameCanvas";
import { HotspotInspectorModal } from "./HotspotInspectorModal";
import { LeftSidebar } from "./LeftSidebar";
import { RightInspector } from "./RightInspector";
import { TopNavBar } from "./TopNavBar";

export function Editor() {
  const [state, dispatch] = useReducer(editorReducer, INITIAL_EDITOR_STATE);
  const [isReady, setIsReady] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("scenes");
  const [showHotspotModal, setShowHotspotModal] = useState(false);

  useEffect(() => {
    const generated = readGeneratedRoomFromStorage();
    if (generated) {
      dispatch({
        type: "HYDRATE",
        state: generatedRoomToEditorState(generated),
      });
    }
    setIsReady(true);
  }, []);

  const activeScene = state.scenes.find((s) => s.id === state.activeSceneId);
  const selectedHotspot = activeScene?.hotspots.find(
    (hs) => hs.id === state.selectedHotspotId,
  );

  if (!isReady || !activeScene) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 text-sm text-slate-400">
        에디터를 불러오는 중...
      </div>
    );
  }

  const handleCanvasClick = (x: number, y: number) => {
    const hotspot = createHotspot(
      Math.round(x * 10) / 10,
      Math.round(y * 10) / 10,
    );
    dispatch({ type: "ADD_HOTSPOT", sceneId: activeScene.id, hotspot });
    setShowHotspotModal(true);
  };

  const handleHotspotSelect = (hotspotId: string) => {
    dispatch({ type: "SELECT_HOTSPOT", hotspotId });
    setShowHotspotModal(true);
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-950">
      <TopNavBar
        gameTitle={state.gameTitle}
        lastSavedAt={state.lastSavedAt}
        bgm={activeScene.bgm}
        onTitleChange={(title) =>
          dispatch({ type: "SET_GAME_TITLE", title })
        }
        onBgmChange={(bgm) =>
          dispatch({
            type: "UPDATE_SCENE",
            sceneId: activeScene.id,
            updates: { bgm },
          })
        }
      />

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <LeftSidebar
          tab={sidebarTab}
          onTabChange={setSidebarTab}
          scenes={state.scenes}
          activeSceneId={state.activeSceneId}
          onSelectScene={(sceneId) =>
            dispatch({ type: "SET_ACTIVE_SCENE", sceneId })
          }
          onAddScene={() => dispatch({ type: "ADD_SCENE" })}
          onApplyBackground={(asset) =>
            dispatch({ type: "APPLY_BACKGROUND", asset })
          }
          onAddProp={(asset) => dispatch({ type: "ADD_PROP", asset })}
        />

        <GameCanvas
          scene={activeScene}
          selectedHotspotId={state.selectedHotspotId}
          onCanvasClick={handleCanvasClick}
          onHotspotSelect={handleHotspotSelect}
        />

        <RightInspector
          scene={activeScene}
          scenes={state.scenes}
          selectedHotspot={selectedHotspot ?? null}
          onUpdateScene={(updates) =>
            dispatch({
              type: "UPDATE_SCENE",
              sceneId: activeScene.id,
              updates,
            })
          }
          onUpdateHotspot={(hotspotId, updates) =>
            dispatch({
              type: "UPDATE_HOTSPOT",
              sceneId: activeScene.id,
              hotspotId,
              updates,
            })
          }
          onDeleteHotspot={(hotspotId) => {
            dispatch({
              type: "DELETE_HOTSPOT",
              sceneId: activeScene.id,
              hotspotId,
            });
            setShowHotspotModal(false);
          }}
          onDeselectHotspot={() => {
            dispatch({ type: "SELECT_HOTSPOT", hotspotId: null });
            setShowHotspotModal(false);
          }}
        />
      </div>

      {showHotspotModal && selectedHotspot && (
        <HotspotInspectorModal
          hotspot={selectedHotspot}
          scenes={state.scenes}
          activeSceneId={activeScene.id}
          onClose={() => setShowHotspotModal(false)}
          onUpdate={(updates) =>
            dispatch({
              type: "UPDATE_HOTSPOT",
              sceneId: activeScene.id,
              hotspotId: selectedHotspot.id,
              updates,
            })
          }
          onDelete={() => {
            dispatch({
              type: "DELETE_HOTSPOT",
              sceneId: activeScene.id,
              hotspotId: selectedHotspot.id,
            });
            setShowHotspotModal(false);
          }}
        />
      )}
    </div>
  );
}
