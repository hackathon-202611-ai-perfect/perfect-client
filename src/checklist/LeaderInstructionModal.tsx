// 리더용 업무지시 모달 v2: 파일첨부, 우선순위, workload_warning, needs_confirm, RBAC 직급 필터링
import { useRef, useState } from 'react';
import { assignTasks, createDraft, fetchMembers } from './api';
import { canAssign, canInstruct, ROLE_LABEL } from './roleUtils';
import type { Member, Priority, TaskDraft, UserSession } from './types';
import type { ToastPush } from './useToast';

const PRIORITY_OPTIONS: { value: Priority; label: string; color: string; bg: string }[] = [
  { value: 'HIGH',   label: '긴급',  color: '#ff5c7a', bg: 'rgba(255,92,122,0.15)' },
  { value: 'MEDIUM', label: '보통',  color: '#6c8cff', bg: 'rgba(108,140,255,0.15)' },
  { value: 'LOW',    label: '여유',  color: '#9aa0bd', bg: 'rgba(154,160,189,0.15)' },
];

interface Props {
  authorId: string;
  userSession?: UserSession | null;
  members: Member[];
  onClose: () => void;
  onAssigned: () => void;
  pushToast: ToastPush;
}

const EMPTY_DRAFT: TaskDraft = {
  title: '',
  assigneeId: null,
  assigneeName: '',
  priority: 'MEDIUM',
  due: null,
  done_criteria: '',
  attachedFiles: [],
  needs_confirm: false,
  workload_warning: null,
};

export function LeaderInstructionModal({ authorId, userSession, members: initialMembers, onClose, onAssigned, pushToast }: Props) {
  // member 직급은 렌더링하지 않음
  if (userSession && !canInstruct(userSession.role)) return null;

  const [step, setStep] = useState<1 | 2>(1);
  const [text, setText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [drafts, setDrafts] = useState<TaskDraft[]>([]);
  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [generating, setGenerating] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 하위 직급 팀원만 필터링
  const assignableMembers = userSession
    ? members.filter((m) => canAssign(userSession.role, m.role))
    : members;

  const handleGenerate = async () => {
    if (!text.trim()) return;
    setGenerating(true);
    try {
      const latestMembers = members.length > 0 ? members : await fetchMembers();
      if (latestMembers.length > 0 && members.length === 0) setMembers(latestMembers);
      const result = await createDraft(authorId, text.trim(), files.map((f) => f.name));
      setDrafts(result);
      setStep(2);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'AI 체크리스트 생성에 실패했습니다');
    } finally {
      setGenerating(false);
    }
  };

  const handleFileAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const added = Array.from(e.target.files ?? []);
    setFiles((prev) => {
      const names = new Set(prev.map((f) => f.name));
      return [...prev, ...added.filter((f) => !names.has(f.name))];
    });
    e.target.value = '';
  };

  const removeFile = (name: string) => setFiles((prev) => prev.filter((f) => f.name !== name));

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

            {/* 파일 첨부 영역 */}
            <div>
              <span className="field-label" style={{ display: 'block', marginBottom: 6 }}>파일 첨부 (선택)</span>
              <div
                style={{
                  border: '1px dashed var(--line,#2e3555)', borderRadius: 8,
                  padding: '12px 14px', cursor: 'pointer',
                  background: 'var(--panel-2,#222842)',
                }}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropped = Array.from(e.dataTransfer.files);
                  setFiles((prev) => {
                    const names = new Set(prev.map((f) => f.name));
                    return [...prev, ...dropped.filter((f) => !names.has(f.name))];
                  });
                }}
              >
                <input ref={fileInputRef} type="file" multiple style={{ display: 'none' }} onChange={handleFileAdd} />
                {files.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--muted,#9aa0bd)', textAlign: 'center' }}>
                    📎 클릭 또는 드래그하여 파일 추가
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {files.map((f) => (
                      <div key={f.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 12, color: 'var(--text,#e2e8f0)' }}>📄 {f.name}</span>
                        <button
                          type="button"
                          onClick={(ev) => { ev.stopPropagation(); removeFile(f.name); }}
                          style={{ background: 'none', border: 'none', color: 'var(--muted,#9aa0bd)', cursor: 'pointer', fontSize: 14, padding: '0 4px' }}
                        >×</button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={(ev) => { ev.stopPropagation(); fileInputRef.current?.click(); }}
                      style={{ background: 'none', border: 'none', color: 'var(--accent,#6c8cff)', cursor: 'pointer', fontSize: 12, textAlign: 'left', padding: '4px 0 0' }}
                    >
                      + 파일 추가
                    </button>
                  </div>
                )}
              </div>
            </div>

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
                  members={assignableMembers}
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
  const priorityMeta = PRIORITY_OPTIONS.find((p) => p.value === draft.priority) ?? PRIORITY_OPTIONS[1];

  return (
    <div style={{
      padding: '14px 16px', borderRadius: 10,
      background: 'var(--panel-2,#222842)',
      border: `1px solid ${warn ? 'var(--warn,#ffb547)' : 'var(--line,#2e3555)'}`,
      display: 'flex', flexDirection: 'column', gap: 10,
      transition: 'border-color 0.15s',
    }}>
      {/* 상단 배지 행 */}
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
        {warn && (
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
            background: 'rgba(255,181,71,0.18)', color: 'var(--warn,#ffb547)',
            border: '1px solid rgba(255,181,71,0.4)',
          }}>
            ⚠ 담당자 확인 필요
          </span>
        )}
        <span style={{
          display: 'inline-flex', alignItems: 'center',
          fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
          background: priorityMeta.bg, color: priorityMeta.color,
          border: `1px solid ${priorityMeta.color}44`,
        }}>
          {draft.priority === 'HIGH' ? '🔴' : draft.priority === 'MEDIUM' ? '🔵' : '⚪'} {priorityMeta.label}
        </span>
      </div>

      {/* workload 경고 */}
      {draft.workload_warning && (
        <div style={{
          padding: '8px 10px', borderRadius: 6,
          background: 'rgba(255,145,0,0.12)',
          border: '1px solid rgba(255,145,0,0.35)',
          fontSize: 12, color: '#ffaa44', lineHeight: 1.5,
        }}>
          🔥 <strong>업무 과부하 경고:</strong> {draft.workload_warning}
        </div>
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

      {/* 우선순위 선택 버튼 */}
      <div>
        <span className="field-label" style={{ display: 'block', marginBottom: 6 }}>우선순위</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {PRIORITY_OPTIONS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => onChange({ priority: p.value })}
              style={{
                flex: 1, padding: '5px 0', borderRadius: 6, border: 'none', cursor: 'pointer',
                fontSize: 12, fontWeight: 700,
                background: draft.priority === p.value ? p.bg : 'var(--panel,#181c2e)',
                color: draft.priority === p.value ? p.color : 'var(--muted,#9aa0bd)',
                outline: draft.priority === p.value ? `1.5px solid ${p.color}` : '1px solid var(--line,#2e3555)',
                transition: 'all 0.15s',
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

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
                onChange({ assigneeId: id || null, assigneeName: member?.name ?? '', needs_confirm: !id });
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

      {/* 첨부 파일 목록 */}
      {draft.attachedFiles.length > 0 && (
        <div>
          <span className="field-label" style={{ display: 'block', marginBottom: 4 }}>첨부 파일</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {draft.attachedFiles.map((name) => (
              <span key={name} style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                fontSize: 11, padding: '2px 8px', borderRadius: 999,
                background: 'var(--panel,#181c2e)', border: '1px solid var(--line,#2e3555)',
                color: 'var(--muted,#9aa0bd)',
              }}>
                📎 {name}
              </span>
            ))}
          </div>
        </div>
      )}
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
