// 맵 에디터 페이지: /editor (새 맵), /editor/:mapId (편집). 불러오기·저장·이탈 경고를 담당하고 화면은 editor/components 로 구성.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { validateMapInput } from '@office/shared';
import { DEFAULT_MAP_H, DEFAULT_MAP_NAME, DEFAULT_MAP_W } from '../editor/constants';
import { emptyRoom } from '../editor/templates';
import { api } from '../lib/api';
import { friendlyError } from '../components/friendlyError';
import { ZOOM_DEFAULT, ZOOM_MAX, ZOOM_MIN, ZOOM_WHEEL_FACTOR } from '../editor/constants';
import { useEditorState } from '../editor/useEditorState';
import { useEditorShortcuts } from '../editor/useEditorShortcuts';
import type { Cell } from '../editor/tools';
import EditorTopBar from '../editor/components/EditorTopBar';
import ToolPanel from '../editor/components/ToolPanel';
import MapCanvas from '../editor/components/MapCanvas';
import StatusBar from '../editor/components/StatusBar';
import InvitePanel from '../editor/components/InvitePanel';

const LEAVE_MESSAGE = '저장하지 않은 변경 사항이 있어요. 나가시겠어요?';

export default function EditorPage() {
  const { mapId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const ed = useEditorState();
  const { load } = ed;

  const [loading, setLoading] = useState(!!mapId);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(
    (location.state as { justSaved?: boolean } | null)?.justSaved && mapId ? mapId : null,
  );
  const [zoom, setZoom] = useState(ZOOM_DEFAULT);
  const [hover, setHover] = useState<Cell | null>(null);
  /** 새 맵을 만든 직후 /editor/:id 로 바뀔 때 다시 불러오지 않기 위한 표시 */
  const skipLoadFor = useRef<string | null>(null);
  /** 화면의 내용이 어느 맵의 것인지 (불러오기 성공 또는 방금 만든 맵의 id). 다른 id 로는 저장하지 않는다 */
  const loadedId = useRef<string | null>(null);

  // 기존 맵 불러오기 (방금 만들어서 이동한 경우는 이미 내용이 있으므로 건너뜀)
  useEffect(() => {
    if (!mapId) {
      // /editor/:id → /editor (같은 컴포넌트가 재사용됨): 오류 화면을 지우고, 기존 맵 내용이면 새 맵으로 초기화
      setLoadError(null);
      setLoading(false);
      if (loadedId.current) {
        loadedId.current = null;
        skipLoadFor.current = null;
        setSavedId(null);
        load({ name: DEFAULT_MAP_NAME, ...emptyRoom(DEFAULT_MAP_W, DEFAULT_MAP_H) });
      }
      return;
    }
    if (skipLoadFor.current === mapId) return;
    let alive = true;
    loadedId.current = null;
    setLoading(true);
    setLoadError(null);
    api.getMap(mapId)
      .then((m) => { if (alive) { load(m); loadedId.current = mapId; } })
      .catch((e) => { if (alive) setLoadError(friendlyError(e)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [mapId, load]);

  // 저장 직후 표시용 history state 는 한 번 읽고 지운다 (새로고침 시 "저장했어요" 패널 재등장 방지)
  useEffect(() => {
    if ((location.state as { justSaved?: boolean } | null)?.justSaved) {
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
  }, [location, navigate]);

  // 새로고침/탭 닫기 경고
  useEffect(() => {
    if (!ed.dirty) return;
    const onBefore = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onBefore);
    return () => window.removeEventListener('beforeunload', onBefore);
  }, [ed.dirty]);

  /** 앱 내 이동 시 저장 안 된 변경이 있으면 확인 */
  const go = useCallback((to: string) => {
    if (ed.dirty && !window.confirm(LEAVE_MESSAGE)) return;
    navigate(to);
  }, [ed.dirty, navigate]);

  const save = useCallback(async () => {
    if (saving) return;
    // 불러오는 중·불러오기 실패 상태(화면 내용이 그 맵이 아님)에서는 저장하지 않는다 — 빈 방으로 덮어쓰기 방지
    if (loading || loadError || (mapId && loadedId.current !== mapId)) return;
    const input = ed.input;
    const err = validateMapInput(input);
    setSaveError(err);
    if (err) return;
    setSaving(true);
    try {
      const m = mapId ? await api.updateMap(mapId, input) : await api.createMap(input);
      ed.markSaved(input);
      setSavedId(m.id);
      if (!mapId) {
        skipLoadFor.current = m.id;
        loadedId.current = m.id;
        navigate(`/editor/${m.id}`, { replace: true, state: { justSaved: true } });
      }
    } catch (e) {
      setSaveError(friendlyError(e));
    } finally {
      setSaving(false);
    }
  }, [saving, loading, loadError, ed, mapId, navigate]);

  const zoomBy = useCallback((dir: 1 | -1) => {
    setZoom((z) => Math.round(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, dir > 0 ? z * ZOOM_WHEEL_FACTOR + 1 : z / ZOOM_WHEEL_FACTOR - 1))));
  }, []);

  useEditorShortcuts({ setTool: ed.setTool, setTile: ed.setTile, undo: ed.undo, redo: ed.redo, save, zoomBy });

  if (loading) return <div className="center-screen"><div className="spinner" />맵을 불러오는 중…</div>;
  if (loadError) {
    return (
      <div className="center-screen">
        <div className="card narrow">
          <h2>맵을 열 수 없어요</h2>
          <p className="muted">{loadError}</p>
          <div className="row gap">
            <Link className="btn" to="/">홈으로</Link>
            <Link className="btn btn-primary" to="/editor">새 맵 만들기</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="editor-page">
      <EditorTopBar ed={ed} isNew={!mapId} saving={saving} onSave={save} onHome={() => go('/')} />
      {saveError && (
        <div className="banner banner-error" role="alert">
          {saveError}
          <button type="button" className="icon-btn" onClick={() => setSaveError(null)} aria-label="닫기">×</button>
        </div>
      )}
      <div className="editor-body">
        <ToolPanel tool={ed.tool} onTool={ed.setTool} tile={ed.tile} onTile={ed.setTile} />
        <main className="editor-main">
          {savedId && (
            <InvitePanel mapId={savedId} onEnter={() => go(`/join/${savedId}`)} onClose={() => setSavedId(null)} />
          )}
          <MapCanvas
            doc={ed.doc}
            zoom={zoom}
            onZoom={setZoom}
            tool={ed.tool}
            rectPreview={ed.rectPreview}
            hover={hover}
            onHover={setHover}
            onBegin={ed.beginStroke}
            onMove={ed.moveStroke}
            onEnd={ed.endStroke}
          />
          <StatusBar doc={ed.doc} hover={hover} zoom={zoom} onZoomBy={zoomBy} />
        </main>
      </div>
    </div>
  );
}
