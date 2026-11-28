// 에디터 상단 바: 홈으로, 맵 이름, 크기, 템플릿, 실행 취소/다시 실행, 저장 버튼과 상태
import { MAP_NAME_MAX } from '../constants';
import { TEMPLATES, type TemplateId } from '../templates';
import type { EditorState } from '../useEditorState';
import SizeControl from './SizeControl';

interface Props {
  ed: EditorState;
  isNew: boolean;
  saving: boolean;
  onSave: () => void;
  onHome: () => void;
}

export default function EditorTopBar({ ed, isNew, saving, onSave, onHome }: Props) {
  const onTemplate = (id: TemplateId) => {
    if (window.confirm('현재 맵을 템플릿으로 바꿀까요? (실행 취소로 되돌릴 수 있어요)')) ed.applyTemplate(id);
  };
  return (
    <header className="editor-top">
      <div className="editor-top-left">
        <button type="button" className="btn btn-ghost" onClick={onHome} title="홈으로">← 홈</button>
        <input
          className="input name-input"
          value={ed.name}
          maxLength={MAP_NAME_MAX}
          placeholder="맵 이름"
          aria-label="맵 이름"
          onChange={(e) => ed.setName(e.target.value)}
        />
        <SizeControl width={ed.doc.width} height={ed.doc.height} onResize={ed.resize} />
      </div>
      <div className="editor-top-right">
        <div className="btn-group" role="group" aria-label="템플릿">
          {TEMPLATES.map((t) => (
            <button key={t.id} className="btn btn-sm" title={t.hint} onClick={() => onTemplate(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="btn-group">
          <button type="button" className="btn btn-sm" onClick={ed.undo} disabled={!ed.canUndo} title="실행 취소 (Ctrl+Z)">↶</button>
          <button type="button" className="btn btn-sm" onClick={ed.redo} disabled={!ed.canRedo} title="다시 실행 (Ctrl+Shift+Z)">↷</button>
        </div>
        <span className={`save-state ${ed.dirty ? 'dirty' : ''}`}>{ed.dirty ? '● 저장 안 됨' : '저장됨'}</span>
        <button type="button" className="btn btn-primary" onClick={onSave} disabled={saving}>
          {saving ? '저장 중…' : isNew ? '만들기' : '저장'}
        </button>
      </div>
    </header>
  );
}
