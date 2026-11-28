// 팀원용 책상 체크리스트 카드: 실제 DB 업무 목록 조회, 상태 변경, task:assigned 실시간 수신
import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import type { Priority, SavedTask, TaskStatus } from './types';
import { fetchMyTasks, updateTaskStatus } from './api';
import { logTaskViewed, logFileDownloaded } from '../lib/eventLog';

type AnySocket = Socket<any, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

interface Props {
  myId: string;
  socket: AnySocket | null;
}

const PRIORITY_META: Record<Priority, { label: string; color: string; bg: string; dot: string }> = {
  HIGH:   { label: '긴급',  color: '#ff5c7a', bg: 'rgba(255,92,122,0.15)',   dot: '🔴' },
  MEDIUM: { label: '보통',  color: '#6c8cff', bg: 'rgba(108,140,255,0.15)',  dot: '🔵' },
  LOW:    { label: '여유',  color: '#9aa0bd', bg: 'rgba(154,160,189,0.15)',  dot: '⚪' },
};

const STATUS_OPTIONS: { value: TaskStatus; label: string; color: string; bg: string }[] = [
  { value: 'TODO',        label: '예정',    color: '#6c8cff', bg: 'rgba(108,140,255,0.15)' },
  { value: 'IN_PROGRESS', label: '진행 중', color: '#ffb547', bg: 'rgba(255,181,71,0.15)'  },
  { value: 'DONE',        label: '완료',    color: '#3ccf91', bg: 'rgba(60,207,145,0.15)'  },
];

function getRemainingLabel(due: string | null, status: TaskStatus): { text: string; color: string } {
  if (!due) return { text: '', color: 'var(--muted,#9aa0bd)' };
  if (status === 'DONE') return { text: '완료됨', color: 'var(--ok,#3ccf91)' };

  const diff = new Date(due).getTime() - Date.now();
  const hours = Math.floor(diff / 3600_000);
  const days = Math.floor(diff / 86400_000);

  if (diff < 0) return { text: `${Math.abs(hours)}시간 초과`, color: 'var(--danger,#ff5c7a)' };
  if (hours < 24) return { text: `${hours}시간 남음`, color: '#ffb547' };
  return { text: `${days}일 남음`, color: 'var(--muted,#9aa0bd)' };
}

export function MemberChecklistCard({ myId, socket }: Props) {
  const [tasks, setTasks] = useState<SavedTask[]>([]);
  const [loading, setLoading] = useState(true);
  const listRef = useRef<HTMLDivElement>(null);

  // 마운트 시 내 업무 목록 로드
  useEffect(() => {
    setLoading(true);
    fetchMyTasks()
      .then(setTasks)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [myId]);

  // task:assigned 실시간 수신 → 나에게 배정된 항목만 목록 상단에 추가
  useEffect(() => {
    if (!socket) return;

    const handler = (payload: { tasks: SavedTask[]; authorName?: string }) => {
      const mine = payload.tasks
        .filter((t) => t.assignee_id === myId)
        .map((t) => ({ ...t, authorName: payload.authorName }));
      if (mine.length === 0) return;
      setTasks((prev) => {
        const ids = new Set(prev.map((t) => t.id));
        return [...mine.filter((t) => !ids.has(t.id)), ...prev];
      });
      setTimeout(() => {
        listRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }, 50);
    };

    socket.on('task:assigned', handler);
    return () => { socket.off('task:assigned', handler); };
  }, [socket, myId]);

  const handleStatusChange = async (id: string, status: TaskStatus) => {
    // 낙관적 업데이트
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
    try {
      await updateTaskStatus(id, status);
    } catch {
      // 실패 시 목록 다시 불러와 롤백
      fetchMyTasks().then(setTasks).catch(() => {});
    }
  };

  const activeTasks = tasks.filter((t) => t.status !== 'DONE');
  const doneTasks = tasks.filter((t) => t.status === 'DONE');

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 290 }}>
      {/* 헤더 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0 }}>내 할 일</h3>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          {activeTasks.length > 0 && (
            <span style={{
              fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
              background: 'rgba(255,92,122,0.15)', color: '#ff5c7a',
              border: '1px solid rgba(255,92,122,0.35)',
            }}>
              {activeTasks.length}개 진행
            </span>
          )}
          <span style={{
            fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
            background: 'var(--panel-2,#222842)', color: 'var(--muted,#9aa0bd)',
          }}>
            전체 {tasks.length}
          </span>
        </div>
      </div>

      {loading ? (
        <p style={{ color: 'var(--muted,#9aa0bd)', fontSize: 13, textAlign: 'center', padding: '12px 0' }}>
          불러오는 중…
        </p>
      ) : tasks.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>📭</div>
          <p style={{ color: 'var(--muted,#9aa0bd)', fontSize: 13, margin: 0 }}>
            배정된 업무가 없습니다
          </p>
        </div>
      ) : (
        <div
          ref={listRef}
          style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 480, overflowY: 'auto', paddingRight: 2 }}
        >
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} onStatusChange={(s) => handleStatusChange(task.id, s)} />
          ))}
        </div>
      )}

      {doneTasks.length > 0 && (
        <p style={{ fontSize: 11, color: 'var(--muted,#9aa0bd)', margin: 0, textAlign: 'right' }}>
          ✅ 완료 {doneTasks.length}개 포함
        </p>
      )}
    </div>
  );
}

// ── 태스크 아이템 ──────────────────────────────────────────

interface ItemProps {
  task: SavedTask;
  onStatusChange: (status: TaskStatus) => void;
}

function TaskItem({ task, onStatusChange }: ItemProps) {
  const [expanded, setExpanded] = useState(false);
  const isLong = task.done_criteria.length > 60;
  const dueDate = task.due ? new Date(task.due) : null;
  const isOverdue = dueDate && dueDate < new Date() && task.status !== 'DONE';
  const remaining = getRemainingLabel(task.due, task.status);
  const priorityInfo = PRIORITY_META[task.priority ?? 'MEDIUM'];
  const statusInfo = STATUS_OPTIONS.find((s) => s.value === task.status) ?? STATUS_OPTIONS[0];
  const isDone = task.status === 'DONE';

  return (
    <div style={{
      padding: '12px 14px', borderRadius: 8,
      background: isDone ? 'rgba(60,207,145,0.04)' : 'var(--panel-2,#222842)',
      border: `1px solid ${isOverdue ? 'rgba(255,92,122,0.4)' : isDone ? 'rgba(60,207,145,0.25)' : 'var(--line,#2e3555)'}`,
      display: 'flex', flexDirection: 'column', gap: 8,
      opacity: isDone ? 0.75 : 1,
      transition: 'all 0.15s',
    }}>
      {/* 상단: 우선순위 배지 + 상태 드롭다운 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span style={{
          fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 999,
          background: priorityInfo.bg, color: priorityInfo.color,
          border: `1px solid ${priorityInfo.color}44`,
          flexShrink: 0,
        }}>
          {priorityInfo.dot} {priorityInfo.label}
        </span>

        <div style={{ position: 'relative', flexShrink: 0 }}>
          <select
            value={task.status}
            onChange={(e) => onStatusChange(e.target.value as TaskStatus)}
            style={{
              fontSize: 11, fontWeight: 700, padding: '2px 26px 2px 8px', borderRadius: 999,
              backgroundColor: statusInfo.bg, color: statusInfo.color,
              border: `1px solid ${statusInfo.color}44`,
              cursor: 'pointer', appearance: 'none',
              outline: 'none', width: '100%',
            }}
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value} style={{ background: '#1a1d2e', color: '#e2e8f0' }}>
                {s.label}
              </option>
            ))}
          </select>
          {/* 화살표 오버레이 — background 단축 속성과 충돌하지 않음 */}
          <svg
            style={{ position: 'absolute', right: 7, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            width="10" height="6" viewBox="0 0 10 6"
          >
            <path d="M0 0l5 6 5-6z" fill={statusInfo.color} />
          </svg>
        </div>
      </div>

      {/* 제목 */}
      <span style={{
        fontSize: 13, fontWeight: 600, lineHeight: 1.4,
        textDecoration: isDone ? 'line-through' : 'none',
        color: isDone ? 'var(--muted,#9aa0bd)' : 'var(--text,#e2e8f0)',
      }}>
        {task.title}
      </span>

      {/* 완료 기준 */}
      <div style={{ fontSize: 12, color: 'var(--muted,#9aa0bd)', lineHeight: 1.5 }}>
        {isLong && !expanded ? `${task.done_criteria.slice(0, 60)}…` : task.done_criteria}
        {isLong && (
          <button
            type="button"
            onClick={() => {
              setExpanded((v) => {
                if (!v) logTaskViewed(task.id);
                return !v;
              });
            }}
            style={{
              background: 'none', border: 'none', color: 'var(--accent,#6c8cff)',
              cursor: 'pointer', padding: '0 0 0 4px', fontSize: 12, fontWeight: 600,
            }}
          >
            {expanded ? '접기' : '더 보기'}
          </button>
        )}
      </div>

      {/* 메타 행: 지시자 + 잔여시간 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        {task.authorName && (
          <span style={{ fontSize: 11, color: 'var(--muted,#9aa0bd)' }}>
            👤 {task.authorName}
          </span>
        )}
        {dueDate && (
          <span style={{ fontSize: 11, fontWeight: 600, color: remaining.color, marginLeft: 'auto' }}>
            🕐 {remaining.text}
          </span>
        )}
      </div>

      {/* 첨부 파일 */}
      {task.attachedFiles && task.attachedFiles.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 2 }}>
          <span style={{ fontSize: 11, color: 'var(--muted,#9aa0bd)', fontWeight: 600 }}>📎 첨부파일</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {task.attachedFiles.map((name) => (
              <a
                key={name}
                href={`/api/tasks/files/${encodeURIComponent(task.instruction_id)}/${encodeURIComponent(name)}`}
                target="_blank"
                rel="noopener noreferrer"
                download={name}
                title={`다운로드: ${name}`}
                onClick={() => logFileDownloaded(task.id, name)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  fontSize: 11, padding: '3px 10px', borderRadius: 999,
                  background: 'var(--panel,#181c2e)', border: '1px solid var(--line,#2e3555)',
                  color: 'var(--accent,#6c8cff)', textDecoration: 'none',
                  maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}
              >
                📄 {name}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
