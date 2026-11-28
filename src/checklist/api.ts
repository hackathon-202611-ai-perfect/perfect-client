// 체크리스트 API 호출 헬퍼 + Mock 데이터 토글
import type { Member, SavedTask, TaskDraft } from './types';

// ── Mock 토글 ──────────────────────────────────────────────
// 백엔드가 아직 없을 때 true로 설정하면 실제 API 대신 Mock 응답을 사용합니다.
const USE_MOCK = false;

const MOCK_MEMBERS: Member[] = [
  { id: 'u1', name: '김민준', role: '프론트엔드' },
  { id: 'u2', name: '이서연', role: '백엔드' },
  { id: 'u3', name: '박지호', role: '디자이너' },
];

const MOCK_DRAFTS: TaskDraft[] = [
  {
    title: '랜딩 페이지 배너 디자인 시안 작성',
    assigneeId: 'u3',
    assigneeName: '박지호',
    due: new Date(Date.now() + 2 * 86400_000).toISOString(),
    done_criteria: '피그마에 최소 2가지 시안이 공유된 화면이 보임',
    needs_confirm: false,
  },
  {
    title: 'REST API 엔드포인트 명세 작성',
    assigneeId: null,
    assigneeName: '백엔드 담당자',
    due: new Date(Date.now() + 1 * 86400_000).toISOString(),
    done_criteria: 'Notion 또는 Swagger에 엔드포인트 명세 문서가 게시된 화면이 보임',
    needs_confirm: true,
  },
];

// ── 헬퍼 ──────────────────────────────────────────────────
async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `요청 실패 (${res.status})`);
  return data as T;
}

// ── 공개 API ──────────────────────────────────────────────

export async function fetchMembers(): Promise<Member[]> {
  if (USE_MOCK) return MOCK_MEMBERS;
  // 팀원 목록이 별도 엔드포인트로 분리되면 여기서 호출
  // 현재는 /api/instruct 호출 시 서버가 내부적으로 조회하므로 클라는 별도 목록 없음
  // 필요 시 /api/members 엔드포인트 추가 후 여기서 req<Member[]>('/api/members') 호출
  return [];
}

export async function createDraft(authorId: string, text: string): Promise<TaskDraft[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 1200)); // 로딩 시뮬레이션
    return MOCK_DRAFTS;
  }
  return post<TaskDraft[]>('/api/instruct', { authorId, text });
}

export async function assignTasks(
  authorId: string,
  instructionText: string,
  tasks: TaskDraft[],
): Promise<SavedTask[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 800));
    return tasks.map((t, i) => ({
      id: `mock-${i}`,
      instruction_id: 'mock-instr',
      assignee_id: t.assigneeId,
      title: t.title,
      done_criteria: t.done_criteria,
      due: t.due,
      status: 'TODO',
    }));
  }
  return post<SavedTask[]>('/api/tasks/assign', { authorId, instructionText, tasks });
}
