// 리더용 업무지시 모달: Step1(지시 입력) → Step2(체크리스트 검토·확정)
import { useState } from 'react';
import { assignTasks, createDraft } from './api';
import type { Member, TaskDraft } from './types';
import type { ToastPush } from './useToast';

interface Props {
  authorId: string;
  members: Member[];
  onClose: () => void;
  onAssigned: () => void;
  pushToast: ToastPush;
}

const EMPTY_DRAFT: TaskDraft = {
  title: '',
  assigneeId: null,
  assigneeName: '',
  due: null,
  done_criteria: '',
  needs_confirm: false,
};

export function LeaderInstructionModal({ authorId, members, onClose, onAssigned, pushToast }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [text, setText] = useState('');
  const [drafts, setDrafts] = useState<TaskDraft[]>([]);
  const [generating, setGenerating] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const handleGenerate = async () => {
    if (!text.trim()) return;
    setGenerating(true);
    try {
      const result = await createDraft(authorId, text.trim());
      setDrafts(result);
      setStep(2);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'AI 체크리스트 생성에 실패했습니다');
    } finally {
      setGenerating(false);
    }
  };

  const handleAssign = async () => {
    if (drafts.some((d) => !d.title.trim())) {
      pushToast('제목이 비어 있는 항목이 있습니다');
      return;
    }
    setAssigning(true);
    try {
      await assignTasks(authorId, text, drafts);
      pushToast('팀원에게 배정되었습니다', 'ok');
      onAssigned();
      onClose();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : '배정에 실패했습니다');
    } finally {
      setAssigning(false);
    }
  };

  const updateDraft = (i: number, patch: Partial<TaskDraft>) => {
    setDrafts((prev) => prev.map((d, idx) => (idx === i ? { ...d, ...patch } : d)));
  };

  const removeDraft = (i: number) => setDrafts((prev) => prev.filter((_, idx) => idx !== i));

  const addDraft = () => setDrafts((prev) => [...prev, { ...EMPTY_DRAFT }]);

  return (
    <div style={overlay}>
      <div style={modal} role="dialog" aria-modal="true" aria-label="업무 지시">
        {/* 헤더 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent,#6c8cff)', margin: 0 }}>
              업무 지시
            </p>
            <h2 style={{ margin: '4px 0 0', fontSize: 18 }}>
              {step === 1 ? '지시 내용 입력' : '체크리스트 검토 및 배정'}
            </h2>
          </div>
          <button type="button" className="icon-btn lg" onClick={onClose} aria-label="닫기" style={{ fontSize: 20 }}>×</button>
        </div>

        {/* Step 인디케이터 */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {(['1단계: 지시 입력', '2단계: 검토 및 배정'] as const).map((label, i) => (
            <div
              key={label}
              style={{
                flex: 1, height: 4, borderRadius: 2,
                background: step > i ? 'var(--accent,#6c8cff)' : 'var(--line,#2e3555)',
                transition: 'background 0.2s',
              }}
            />
          ))}
        </div>

        {/* Step 1 */}
        {step === 1 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <label className="field">
              <span className="field-label">업무 지시 내용</span>
              <textarea
                className="input"
                rows={6}
                style={{ height: 'auto', padding: '10px 12px', resize: 'vertical' }}
                placeholder="예) 이번 주 금요일까지 랜딩 페이지 디자인 시안 2개를 만들고, API 명세서를 작성해 주세요."
                value={text}
                onChange={(e) => setText(e.target.value)}
                disabled={generating}
              />
            </label>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={handleGenerate}
              disabled={generating || !text.trim()}
              style={{ width: '100%' }}
            >
              {generating
                ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> AI 체크리스트 생성 중…</>
                : 'AI 체크리스트 생성'}
            </button>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ maxHeight: '55vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingRight: 4 }}>
              {drafts.map((d, i) => (
                <TaskDraftCard
                  key={i}
                  draft={d}
                  members={members}
                  onChange={(patch) => updateDraft(i, patch)}
                  onRemove={() => removeDraft(i)}
                />
              ))}
              <button
                type="button"
                className="btn btn-ghost"
                onClick={addDraft}
                style={{ width: '100%', border: '1px dashed var(--line,#2e3555)' }}
              >
                + 항목 추가
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, paddingTop: 8, borderTop: '1px solid var(--line,#2e3555)' }}>
              <button type="button" className="btn" onClick={() => setStep(1)} style={{ flex: '0 0 auto' }}>
                ← 다시 입력
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleAssign}
                disabled={assigning || drafts.length === 0}
                style={{ flex: 1 }}
              >
                {assigning
                  ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> 배정 중…</>
                  : '팀원에게 배정하기'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── 항목 카드 ──────────────────────────────────────────────

interface CardProps {
  draft: TaskDraft;
  members: Member[];
  onChange: (patch: Partial<TaskDraft>) => void;
  onRemove: () => void;
}

function TaskDraftCard({ draft, members, onChange, onRemove }: CardProps) {
  const warn = draft.needs_confirm;

  return (
    <div style={{
      padding: '14px 16px', borderRadius: 10,
      background: 'var(--panel-2,#222842)',
      border: `1px solid ${warn ? 'var(--warn,#ffb547)' : 'var(--line,#2e3555)'}`,
      display: 'flex', flexDirection: 'column', gap: 10,
      transition: 'border-color 0.15s',
    }}>
      {/* 담당자 확인 배지 */}
      {warn && (
        <span style={{
          display: 'inline-flex', alignSelf: 'flex-start', alignItems: 'center', gap: 4,
          fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
          background: 'rgba(255,181,71,0.18)', color: 'var(--warn,#ffb547)',
          border: '1px solid rgba(255,181,71,0.4)',
        }}>
          ⚠ 담당자 확인 필요
        </span>
      )}

      {/* 제목 */}
      <label className="field">
        <span className="field-label">제목</span>
        <input
          className="input"
          value={draft.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder="작업 제목"
          style={{ width: '100%' }}
        />
      </label>

      {/* 담당자 + 마감일 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <label className="field">
          <span className="field-label">담당자</span>
          {members.length > 0 ? (
            <select
              className="input"
              value={draft.assigneeId ?? ''}
              onChange={(e) => {
                const id = e.target.value;
                const member = members.find((m) => m.id === id);
                onChange({
                  assigneeId: id || null,
                  assigneeName: member?.name ?? '',
                  needs_confirm: !id,
                });
              }}
            >
              <option value="">미정</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name} ({m.role})</option>
              ))}
            </select>
          ) : (
            <input
              className="input"
              value={draft.assigneeName}
              onChange={(e) => onChange({ assigneeName: e.target.value })}
              placeholder="담당자 이름"
            />
          )}
        </label>
        <label className="field">
          <span className="field-label">마감일</span>
          <input
            type="datetime-local"
            className="input"
            value={draft.due ? draft.due.slice(0, 16) : ''}
            onChange={(e) => onChange({ due: e.target.value ? new Date(e.target.value).toISOString() : null })}
          />
        </label>
      </div>

      {/* 완료 기준 + 삭제 */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <label className="field" style={{ flex: 1 }}>
          <span className="field-label">완료 기준</span>
          <input
            className="input"
            value={draft.done_criteria}
            onChange={(e) => onChange({ done_criteria: e.target.value })}
            placeholder="화면에서 확인 가능한 완료 기준"
            style={{ width: '100%' }}
          />
        </label>
        <button
          type="button"
          className="icon-btn"
          onClick={onRemove}
          aria-label="항목 삭제"
          style={{ marginTop: 24, color: 'var(--danger,#ff5c7a)', flexShrink: 0 }}
        >
          🗑
        </button>
      </div>
    </div>
  );
}

// ── 스타일 상수 ───────────────────────────────────────────

const overlay: React.CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 1000,
  display: 'grid', placeItems: 'center',
  background: 'rgba(11,13,23,0.85)', backdropFilter: 'blur(4px)',
  padding: 16,
};

const modal: React.CSSProperties = {
  width: '100%', maxWidth: 600, maxHeight: '90vh', overflowY: 'auto',
  background: 'var(--panel,#181c2e)', borderRadius: 'var(--radius,12px)',
  border: '1px solid var(--line,#2e3555)', padding: '24px 28px',
  boxShadow: 'var(--shadow, 0 10px 30px rgba(0,0,0,0.35))',
};
