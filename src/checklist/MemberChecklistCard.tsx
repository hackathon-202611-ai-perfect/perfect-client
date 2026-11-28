// 팀원용 책상 체크리스트 카드 v2: 우선순위 배지, 상태 드롭다운, 잔여시간, 파일 다운로드, task:assigned 수신
import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { ROLE_LABEL } from './roleUtils';
import type { MemberRole, Priority, SavedTask, TaskStatus } from './types';

// Mock 데이터 (백엔드 미준비 시 활성화)
const USE_MOCK = true;

const MOCK_TASKS: SavedTask[] = [
  {
    id: 't1', instruction_id: 'i1', assignee_id: 'u-m1',
    title: '랜딩 페이지 배너 디자인 시안 작성',
    priority: 'HIGH',
    done_criteria: '피그마에 최소 2가지 시안이 공유된 화면이 보임. 각 시안에 색상 가이드와 폰트 사양이 함께 명시되어 있어야 함.',
    due: new Date(Date.now() + 2 * 86400_000).toISOString(),
    status: 'TODO',
    authorName: '이팀장',
    authorRole: 'lead',
    attachedFiles: ['brand_guideline.pdf', 'reference_images.zip'],
  },
  {
    id: 't2', instruction_id: 'i1', assignee_id: 'u-m1',
    title: 'REST API 엔드포인트 명세 작성',
    priority: 'HIGH',
    done_criteria: 'Notion 또는 Swagger에 엔드포인트 명세 문서가 게시된 화면이 보임.',
    due: new Date(Date.now() + 1 * 86400_000).toISOString(),
    status: 'IN_PROGRESS',
    authorName: '이팀장',
    authorRole: 'lead',
    attachedFiles: ['api_draft.md'],
  },
  {
    id: 't3', instruction_id: 'i2', assignee_id: 'u-m1',
    title: '코드 리뷰 — 인증 모듈 PR #42',
    priority: 'MEDIUM',
    done_criteria: 'PR에 approve 또는 request changes 코멘트가 작성된 화면이 보임.',
    due: new Date(Date.now() - 3 * 3600_000).toISOString(),
    status: 'TODO',
    authorName: '최대표',
    authorRole: 'admin',
    attachedFiles: [],
  },
  {
    id: 't4', instruction_id: 'i3', assignee_id: 'u-m1',
    title: 'CI/CD 파이프라인 모니터링 설정',
    priority: 'LOW',
    done_criteria: 'GitHub Actions 대시보드에서 배포 성공 알림이 활성화된 화면이 보임.',
    due: new Date(Date.now() + 7 * 86400_000).toISOString(),
    status: 'DONE',
    authorName: '최대표',
    authorRole: 'admin',
    attachedFiles: [],
  },
];

type AnySocket = Socket<any, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

interface Props {
  myId: string;
  socket: AnySocket | null;
  initialTasks?: SavedTask[];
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

export function MemberChecklistCard({ myId, socket, initialTasks = [] }: Props) {
  const [tasks, setTasks] = useState<SavedTask[]>(USE_MOCK ? MOCK_TASKS : initialTasks);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!socket) return;

    const handler = (payload: { tasks: SavedTask[]; authorName?: string }) => {
      const mine = payload.tasks.filter((t) => t.assignee_id === myId).map((t) => ({
        ...t,
        authorName: payload.authorName,
      }));
      if (mine.length === 0) return;
      setTasks((prev) => {
        const ids = new Set(prev.map((t) => t.id));
        return [...prev, ...mine.filter((t) => !ids.has(t.id))];
      });
      setTimeout(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
      }, 50);
    };

    socket.on('task:assigned', handler);
    return () => { socket.off('task:assigned', handler); };
  }, [socket, myId]);

  const updateStatus = (id: string, status: TaskStatus) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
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

      {tasks.length === 0 ? (
        <p style={{ color: 'var(--muted,#9aa0bd)', fontSize: 13, textAlign: 'center', padding: '12px 0' }}>
          배정된 업무가 없습니다
        </p>
      ) : (
        <div
          ref={listRef}
          style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 480, overflowY: 'auto', paddingRight: 2 }}
        >
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} onStatusChange={(s) => updateStatus(task.id, s)} />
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

        <select
          value={task.status}
          onChange={(e) => onStatusChange(e.target.value as TaskStatus)}
          style={{
            fontSize: 11, fontWeight: 700, padding: '2px 24px 2px 8px', borderRadius: 999,
            background: statusInfo.bg, color: statusInfo.color,
            border: `1px solid ${statusInfo.color}44`,
            cursor: 'pointer', appearance: 'none',
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6'%3E%3Cpath d='M0 0l5 6 5-6z' fill='${encodeURIComponent(statusInfo.color)}'/%3E%3C/svg%3E")`,
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'right 7px center',
          }}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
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
            onClick={() => setExpanded((v) => !v)}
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
            👤 지시: {task.authorName}
            {task.authorRole && (
              <span style={{ marginLeft: 4, color: 'var(--accent,#6c8cff)' }}>
                ({ROLE_LABEL[task.authorRole as MemberRole]})
              </span>
            )}
          </span>
        )}
        {dueDate && (
          <span style={{ fontSize: 11, fontWeight: 600, color: remaining.color, marginLeft: 'auto' }}>
            🕐 {remaining.text}
          </span>
        )}
      </div>

      {/* 첨부 파일 다운로드 */}
      {task.attachedFiles && task.attachedFiles.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {task.attachedFiles.map((name) => (
            <button
              key={name}
              type="button"
              title={`다운로드: ${name}`}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 3,
                fontSize: 11, padding: '2px 8px', borderRadius: 999, cursor: 'pointer',
                background: 'var(--panel,#181c2e)', border: '1px solid var(--line,#2e3555)',
                color: 'var(--accent,#6c8cff)',
              }}
            >
              ⬇ {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
