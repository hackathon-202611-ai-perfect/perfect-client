// 체크리스트 API 호출 헬퍼 + Mock 데이터 토글 v2
import type { Member, SavedTask, TaskDraft } from './types';

// ── Mock 토글 ──────────────────────────────────────────────
export const USE_MOCK = true;

// 직급별 5명 Mock 팀원 (admin 1, lead 1, member 3)
export const MOCK_MEMBERS: Member[] = [
  { id: 'u-admin', name: '최대표', role: 'admin' },
  { id: 'u-lead',  name: '이팀장', role: 'lead'  },
  { id: 'u-m1',    name: '김민준', role: 'member' },
  { id: 'u-m2',    name: '이서연', role: 'member' },
  { id: 'u-m3',    name: '박지호', role: 'member' },
];

const MOCK_DRAFTS: TaskDraft[] = [
  {
    title: '랜딩 페이지 배너 디자인 시안 작성',
    assigneeId: 'u-m3',
    assigneeName: '박지호',
    priority: 'HIGH',
    due: new Date(Date.now() + 2 * 86400_000).toISOString(),
    done_criteria: '피그마에 최소 2가지 시안이 공유된 화면이 보임. 각 시안에 색상 가이드와 폰트 사양이 함께 명시되어 있어야 함.',
    attachedFiles: ['brand_guideline.pdf', 'reference_images.zip'],
    needs_confirm: false,
    workload_warning: null,
  },
  {
    title: 'REST API 엔드포인트 명세 작성',
    assigneeId: 'u-m2',
    assigneeName: '이서연',
    priority: 'HIGH',
    due: new Date(Date.now() + 1 * 86400_000).toISOString(),
    done_criteria: 'Notion 또는 Swagger에 엔드포인트 명세 문서가 게시된 화면이 보임.',
    attachedFiles: ['api_draft.md'],
    needs_confirm: false,
    workload_warning: '이서연 님의 현재 미완료 업무가 4개입니다. 김민준(1개) 또는 박지호(2개)에게 일부 이관을 검토하세요.',
  },
  {
    title: '사용자 인터뷰 일정 조율 및 진행',
    assigneeId: null,
    assigneeName: '미정',
    priority: 'MEDIUM',
    due: new Date(Date.now() + 5 * 86400_000).toISOString(),
    done_criteria: '인터뷰 녹취록 또는 요약 문서가 공유 드라이브에 업로드된 화면이 보임.',
    attachedFiles: [],
    needs_confirm: true,
    workload_warning: null,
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
  return [];
}

export async function createDraft(authorId: string, text: string, attachedFileNames: string[] = []): Promise<TaskDraft[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 1200));
    return MOCK_DRAFTS;
  }
  return post<TaskDraft[]>('/api/instruct', { authorId, text, attachedFileNames });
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
      priority: t.priority,
      done_criteria: t.done_criteria,
      due: t.due,
      status: 'TODO' as const,
      created_at: new Date().toISOString(),
      attachedFiles: t.attachedFiles,
    }));
  }
  return post<SavedTask[]>('/api/tasks/assign', { authorId, instructionText, tasks });
}
