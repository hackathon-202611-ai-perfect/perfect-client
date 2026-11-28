// 팀원용 책상 체크리스트 카드: Socket.io task:created 실시간 수신 + 접기/펼치기
import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import type { SavedTask } from './types';

// Mock 데이터 (백엔드 미준비 시 활성화)
const USE_MOCK = true;

const MOCK_TASKS: SavedTask[] = [
  {
    id: 't1', instruction_id: 'i1', assignee_id: 'u1',
    title: '랜딩 페이지 배너 디자인 시안 작성',
    done_criteria: '피그마에 최소 2가지 시안이 공유된 화면이 보임. 각 시안에 색상 가이드와 폰트 사양이 함께 명시되어 있어야 함.',
    due: new Date(Date.now() + 2 * 86400_000).toISOString(),
    status: 'TODO',
  },
  {
    id: 't2', instruction_id: 'i1', assignee_id: 'u1',
    title: 'REST API 엔드포인트 명세 작성',
    done_criteria: 'Notion 또는 Swagger에 엔드포인트 명세 문서가 게시된 화면이 보임.',
    due: new Date(Date.now() + 1 * 86400_000).toISOString(),
    status: 'IN_PROGRESS',
  },
];

// ServerToClientEvents에 task:created가 추가되기 전까지 임시로 any 사용
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnySocket = Socket<any, any>;

interface Props {
  myId: string;
  socket: AnySocket | null;
  initialTasks?: SavedTask[];
}

const STATUS_LABEL: Record<SavedTask['status'], string> = {
  TODO: '예정',
  IN_PROGRESS: '진행 중',
  DONE: '완료',
};

const STATUS_COLOR: Record<SavedTask['status'], string> = {
  TODO: 'rgba(108,140,255,0.18)',
  IN_PROGRESS: 'rgba(255,181,71,0.18)',
  DONE: 'rgba(60,207,145,0.18)',
};

const STATUS_TEXT_COLOR: Record<SavedTask['status'], string> = {
  TODO: 'var(--accent,#6c8cff)',
  IN_PROGRESS: 'var(--warn,#ffb547)',
  DONE: 'var(--ok,#3ccf91)',
};

export function MemberChecklistCard({ myId, socket, initialTasks = [] }: Props) {
  const [tasks, setTasks] = useState<SavedTask[]>(USE_MOCK ? MOCK_TASKS : initialTasks);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!socket) return;

    const handler = (payload: { tasks: SavedTask[] }) => {
      const mine = payload.tasks.filter((t) => t.assignee_id === myId);
      if (mine.length === 0) return;
      setTasks((prev) => {
        const ids = new Set(prev.map((t) => t.id));
        return [...prev, ...mine.filter((t) => !ids.has(t.id))];
      });
      // 새 항목 추가 후 목록 하단으로 스크롤
      setTimeout(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
      }, 50);
    };

    socket.on('task:created', handler);
    return () => { socket.off('task:created', handler); };
  }, [socket, myId]);

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 280 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: 15, fontWeight: 700 }}>내 할 일</h3>
        <span style={{
          fontSize: 12, fontWeight: 700, padding: '2px 8px', borderRadius: 999,
          background: 'var(--panel-2,#222842)', color: 'var(--muted,#9aa0bd)',
        }}>
          {tasks.length}개
        </span>
      </div>

      {tasks.length === 0 ? (
        <p style={{ color: 'var(--muted,#9aa0bd)', fontSize: 13, textAlign: 'center', padding: '12px 0' }}>
          배정된 업무가 없습니다
        </p>
      ) : (
        <div
          ref={listRef}
          style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 400, overflowY: 'auto', paddingRight: 2 }}
        >
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── 태스크 아이템 ──────────────────────────────────────────

function TaskItem({ task }: { task: SavedTask }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = task.done_criteria.length > 60;
  const dueDate = task.due ? new Date(task.due) : null;
  const isOverdue = dueDate && dueDate < new Date() && task.status !== 'DONE';

  return (
    <div style={{
      padding: '12px 14px', borderRadius: 8,
      background: 'var(--panel-2,#222842)',
      border: `1px solid ${isOverdue ? 'rgba(255,92,122,0.4)' : 'var(--line,#2e3555)'}`,
      display: 'flex', flexDirection: 'column', gap: 8,
    }}>
      {/* 제목 + 상태 배지 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <span style={{ fontSize: 14, fontWeight: 600, flex: 1 }}>{task.title}</span>
        <span style={{
          flexShrink: 0, fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 999,
          background: STATUS_COLOR[task.status], color: STATUS_TEXT_COLOR[task.status],
          border: `1px solid ${STATUS_TEXT_COLOR[task.status]}44`,
        }}>
          {STATUS_LABEL[task.status]}
        </span>
      </div>

      {/* 완료 기준 */}
      <div style={{ fontSize: 12, color: 'var(--muted,#9aa0bd)', lineHeight: 1.5 }}>
        <span>
          {isLong && !expanded ? `${task.done_criteria.slice(0, 60)}…` : task.done_criteria}
        </span>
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

      {/* 마감일 */}
      {dueDate && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 4,
          fontSize: 12, color: isOverdue ? 'var(--danger,#ff5c7a)' : 'var(--muted,#9aa0bd)',
          fontWeight: isOverdue ? 600 : 400,
        }}>
          🗓 {dueDate.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          {isOverdue && <span>(기한 초과)</span>}
        </div>
      )}
    </div>
  );
}
