// 리더용 업무 전송 모달 v3: 1단계 직접 입력 폼
import { useEffect, useRef, useState } from 'react';
import { assignTasks, fetchMembers, uploadTaskFile } from './api';
import type { Member, Priority, TaskDraft } from './types';
import type { ToastPush } from './useToast';
import { useMemberAuth } from './AuthContext';

const PRIORITY_OPTIONS: { value: Priority; label: string; color: string; bg: string }[] = [
  { value: 'HIGH',   label: '긴급',  color: '#ff5c7a', bg: 'rgba(255,92,122,0.15)' },
  { value: 'MEDIUM', label: '보통',  color: '#6c8cff', bg: 'rgba(108,140,255,0.15)' },
  { value: 'LOW',    label: '여유',  color: '#9aa0bd', bg: 'rgba(154,160,189,0.15)' },
];

function defaultDue(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(18, 0, 0, 0);
  return d.toISOString().slice(0, 16);
}

interface Props {
  onClose: () => void;
  onAssigned: () => void;
  pushToast: ToastPush;
}

export function LeaderInstructionModal({ onClose, onAssigned, pushToast }: Props) {
  const { member: self } = useMemberAuth();

  const [members, setMembers] = useState<Member[]>([]);
  const [title, setTitle] = useState('');
  const [doneCriteria, setDoneCriteria] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [due, setDue] = useState(defaultDue());
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchMembers()
      .then((all) => setMembers(self ? all.filter((m) => m.id !== self.id) : all))
      .catch(() => {});
  }, [self]);

  const selectedMember = members.find((m) => m.id === assigneeId) ?? null;
  // 같은 팀이면 직접 지시, 다른 팀이면 협조 요청
  const taskType: 'DIRECT' | 'REQUEST' =
    selectedMember && self && selectedMember.team_id !== self.team_id
      ? 'REQUEST'
      : 'DIRECT';

  const handleFileAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const added = Array.from(e.target.files ?? []);
    setFiles((prev) => {
      const names = new Set(prev.map((f) => f.name));
      return [...prev, ...added.filter((f) => !names.has(f.name))];
    });
    e.target.value = '';
  };

  const removeFile = (name: string) => setFiles((prev) => prev.filter((f) => f.name !== name));

  const handleSubmit = async () => {
    if (!title.trim()) { pushToast('업무 제목을 입력해 주세요'); return; }
    if (!assigneeId) { pushToast('담당자를 선택해 주세요'); return; }

    const draft: TaskDraft = {
      title: title.trim(),
      assigneeId,
      assigneeName: selectedMember?.name ?? '',
      priority,
      due: due ? new Date(due).toISOString() : null,
      done_criteria: doneCriteria.trim(),
      attachedFiles: files.map((f) => f.name),
      needs_confirm: taskType === 'REQUEST',
      workload_warning: null,
    };

    setSubmitting(true);
    try {
      const result = await assignTasks(title.trim(), [draft]);
      // 파일이 있으면 instruction_id 디렉터리에 업로드
      if (files.length > 0) {
        await Promise.all(files.map((f) => uploadTaskFile(result.instruction_id, f)));
      }
      pushToast('업무가 전송되었습니다', 'ok');
      onAssigned();
      onClose();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : '전송에 실패했습니다');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={overlay}>
      <div style={modal} role="dialog" aria-modal="true" aria-label="업무 요청">
        {/* 헤더 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent,#6c8cff)', margin: 0 }}>
              업무 요청
            </p>
            <h2 style={{ margin: '4px 0 0', fontSize: 18 }}>업무 요청하기</h2>
          </div>
          <button type="button" className="icon-btn lg" onClick={onClose} aria-label="닫기" style={{ fontSize: 20 }}>x</button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 업무 제목 */}
          <label className="field">
            <span className="field-label">업무 제목 <span style={{ color: 'var(--danger,#ff5c7a)' }}>*</span></span>
            <input
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예) 랜딩 페이지 디자인 시안 작성"
              disabled={submitting}
            />
          </label>

          {/* 완료 기준 */}
          <label className="field">
            <span className="field-label">완료 기준</span>
            <textarea
              className="input"
              rows={3}
              value={doneCriteria}
              onChange={(e) => setDoneCriteria(e.target.value)}
              placeholder="화면에서 확인 가능한 완료 기준을 입력해 주세요"
              style={{ height: 'auto', resize: 'vertical', padding: '10px 12px' }}
              disabled={submitting}
            />
          </label>

          {/* 담당자 */}
          <div className="field">
            <span className="field-label">담당자 <span style={{ color: 'var(--danger,#ff5c7a)' }}>*</span></span>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <select
                className="input"
                style={{ flex: 1 }}
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                disabled={submitting}
              >
                <option value="">담당자 선택</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {[m.team_id, m.role].filter(Boolean).join(' · ')} {m.name}
                    {m.currentTaskCount ? ` (${m.currentTaskCount}개)` : ''}
                  </option>
                ))}
              </select>
              {assigneeId && (
                <span style={{
                  flexShrink: 0,
                  fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 999,
                  background: taskType === 'DIRECT' ? 'rgba(108,140,255,0.15)' : 'rgba(255,181,71,0.15)',
                  color: taskType === 'DIRECT' ? 'var(--accent,#6c8cff)' : 'var(--warn,#ffb547)',
                  border: `1px solid ${taskType === 'DIRECT' ? 'rgba(108,140,255,0.4)' : 'rgba(255,181,71,0.4)'}`,
                }}>
                  {taskType === 'DIRECT' ? '직접 지시' : '협조 요청'}
                </span>
              )}
            </div>
          </div>

          {/* 마감일 + 우선순위 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label className="field">
              <span className="field-label">마감일</span>
              <input
                type="datetime-local"
                className="input"
                value={due}
                onChange={(e) => setDue(e.target.value)}
                disabled={submitting}
              />
            </label>

            <div>
              <span className="field-label" style={{ display: 'block', marginBottom: 6 }}>우선순위</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {PRIORITY_OPTIONS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setPriority(p.value)}
                    disabled={submitting}
                    style={{
                      flex: 1, padding: '7px 0', borderRadius: 6, border: 'none', cursor: 'pointer',
                      fontSize: 12, fontWeight: 700,
                      background: priority === p.value ? p.bg : 'var(--panel,#181c2e)',
                      color: priority === p.value ? p.color : 'var(--muted,#9aa0bd)',
                      outline: priority === p.value ? `1.5px solid ${p.color}` : '1px solid var(--line,#2e3555)',
                      transition: 'all 0.15s',
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 파일 첨부 */}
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
                  클릭 또는 드래그하여 파일 추가
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {files.map((f) => (
                    <div key={f.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, color: 'var(--text,#e2e8f0)' }}>{f.name}</span>
                      <button
                        type="button"
                        onClick={(ev) => { ev.stopPropagation(); removeFile(f.name); }}
                        style={{ background: 'none', border: 'none', color: 'var(--muted,#9aa0bd)', cursor: 'pointer', fontSize: 14, padding: '0 4px' }}
                      >x</button>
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

          {/* 담당자 업무 과부하 경고 */}
          {selectedMember && (selectedMember.currentTaskCount ?? 0) >= 3 && (
            <div style={{
              padding: '8px 12px', borderRadius: 8,
              background: 'rgba(255,145,0,0.1)', border: '1px solid rgba(255,145,0,0.3)',
              fontSize: 12, color: '#ffaa44',
            }}>
              {selectedMember.name}님의 현재 미완료 업무가 {selectedMember.currentTaskCount}개입니다.
            </div>
          )}

          {/* 전송 버튼 */}
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={handleSubmit}
            disabled={submitting || !title.trim() || !assigneeId}
            style={{ width: '100%', marginTop: 4 }}
          >
            {submitting
              ? <><span className="spinner" style={{ width: 18, height: 18, borderWidth: 2 }} /> 전송 중...</>
              : '업무 요청하기'}
          </button>
        </div>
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
  width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto',
  background: 'var(--panel,#181c2e)', borderRadius: 'var(--radius,12px)',
  border: '1px solid var(--line,#2e3555)', padding: '24px 28px',
  boxShadow: 'var(--shadow, 0 10px 30px rgba(0,0,0,0.35))',
};
