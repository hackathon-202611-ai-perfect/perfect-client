// 체크리스트 API 호출 헬퍼 — 실제 백엔드 연동 전용
import { getMemberToken } from '../lib/api';
import type { Member, SavedTask, TaskDraft } from './types';

async function authReq<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getMemberToken();
  const res = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `요청 실패 (${res.status})`);
  return data as T;
}

export async function fetchMembers(): Promise<Member[]> {
  return authReq<Member[]>('/api/members');
}

export async function fetchMyTasks(): Promise<SavedTask[]> {
  return authReq<SavedTask[]>('/api/tasks/my');
}

export async function updateTaskStatus(id: string, status: string): Promise<SavedTask> {
  return authReq<SavedTask>(`/api/tasks/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function createDraft(text: string, attachedFileNames: string[] = []): Promise<TaskDraft[]> {
  return authReq<TaskDraft[]>('/api/instruct', {
    method: 'POST',
    body: JSON.stringify({ text, attachedFileNames }),
  });
}

export async function assignTasks(
  instructionText: string,
  tasks: TaskDraft[],
): Promise<{ instruction_id: string; tasks: SavedTask[] }> {
  return authReq<{ instruction_id: string; tasks: SavedTask[] }>('/api/tasks/assign', {
    method: 'POST',
    body: JSON.stringify({ instructionText, tasks }),
  });
}

export async function uploadTaskFile(instructionId: string, file: File): Promise<void> {
  const token = getMemberToken();
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`/api/tasks/files/${encodeURIComponent(instructionId)}`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `업로드 실패 (${res.status})`);
}

export async function sendAnnouncement(message: string): Promise<void> {
  await authReq<{ ok: boolean }>('/api/announcement', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}
