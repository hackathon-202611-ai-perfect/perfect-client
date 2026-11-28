// 업무지시 체크리스트 도메인 타입

export interface Member {
  id: string;
  name: string;
  role: string;
}

export interface TaskDraft {
  title: string;
  assigneeId: string | null;
  assigneeName: string;
  due: string | null;
  done_criteria: string;
  needs_confirm: boolean;
}

export interface SavedTask {
  id: string;
  instruction_id: string;
  assignee_id: string | null;
  title: string;
  done_criteria: string;
  due: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'DONE';
}
