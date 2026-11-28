// 데일리 리포트 / 기여도 요약 API 호출
import { getMemberToken } from '../lib/api';
import type { DailyReport, ContributionSummary } from '@office/shared';
import { USE_MOCK, mockReport, mockReportHistory, mockContribution } from './mock';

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

export async function generateDailyReport(): Promise<DailyReport> {
  if (USE_MOCK) return mockReport();
  return authReq<DailyReport>('/api/reports/daily', { method: 'POST' });
}

export async function getDailyReport(date: string, memberId?: string): Promise<DailyReport> {
  if (USE_MOCK) return mockReport(date);
  const params = new URLSearchParams({ date });
  if (memberId) params.set('memberId', memberId);
  return authReq<DailyReport>(`/api/reports/daily?${params}`);
}

export async function getDailyReportHistory(from: string, to: string, memberId?: string): Promise<DailyReport[]> {
  if (USE_MOCK) return mockReportHistory(from, to);
  const params = new URLSearchParams({ from, to });
  if (memberId) params.set('memberId', memberId);
  return authReq<DailyReport[]>(`/api/reports/daily/history?${params}`);
}

export async function getContribution(from: string, to: string, teamId?: string): Promise<ContributionSummary> {
  if (USE_MOCK) return mockContribution(from, to, teamId ?? null);
  const params = new URLSearchParams({ from, to });
  if (teamId) params.set('teamId', teamId);
  return authReq<ContributionSummary>(`/api/reports/contribution?${params}`);
}
