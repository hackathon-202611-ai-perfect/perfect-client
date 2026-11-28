// 고정 JSON 목업 데이터 — 서버 준비 전 개발용
import type { DailyReport, ContributionSummary } from '@office/shared';

export const USE_MOCK = false;

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const BASE_REPORT: DailyReport = {
  id: 'mock-001',
  memberId: 'mock-member',
  memberName: '김개발',
  date: today(),
  lines: {
    completed: '업무 3건 완료 (API 설계, DB 마이그레이션, 코드 리뷰)',
    blockers: '진행 중 2건, 기한 초과 1건 (디자인 가이드 미확정)',
    tomorrow: '내일 우선 2건: 프론트엔드 연동, QA 테스트',
  },
  completed: [
    { taskId: 't1', title: 'API 엔드포인트 설계', note: 'REST 명세 확정 및 Swagger 문서화' },
    { taskId: 't2', title: 'DB 마이그레이션', note: '새 테이블 2개 생성, 인덱스 추가' },
    { taskId: 't3', title: '코드 리뷰 완료', note: 'PR #42 승인' },
  ],
  inProgress: [
    { taskId: 't4', title: '프론트엔드 연동', note: '[병목] 디자인 가이드 미확정으로 대기' },
    { taskId: 't5', title: 'E2E 테스트 작성', note: '진행 중 — 70% 완료' },
  ],
  tomorrow: [
    { taskId: 't6', title: '프론트엔드 API 연결', note: '오늘 블로커 해소 후 착수' },
    { taskId: 't7', title: 'QA 환경 배포', note: '스테이징 서버 세팅' },
  ],
  stats: {
    assignedToday: 4,
    completedToday: 3,
    inProgress: 2,
    overdue: 1,
    rejected: 0,
    avgLeadTimeHours: 2.5,
    awayMinutes: 15,
    meetingMinutes: 45,
    firstViewDelayMinutes: 3.2,
  },
  generatedBy: 'llm',
  generatedAt: new Date().toISOString(),
};

export function mockReport(date?: string): DailyReport {
  return { ...BASE_REPORT, date: date ?? today(), generatedAt: new Date().toISOString() };
}

export function mockReportHistory(from: string, to: string): DailyReport[] {
  const reports: DailyReport[] = [];
  const start = new Date(from + 'T00:00:00');
  const end = new Date(to + 'T00:00:00');
  for (let d = new Date(end); d >= start; d.setDate(d.getDate() - 1)) {
    const dateStr = d.toISOString().slice(0, 10);
    reports.push({ ...BASE_REPORT, id: `mock-${dateStr}`, date: dateStr });
  }
  return reports.slice(0, 14);
}

export function mockContribution(from: string, to: string, teamId: string | null): ContributionSummary {
  return {
    from, to, teamId,
    rows: [
      { memberId: 'm1', memberName: '김개발', teamId: 'dev', role: 'lead', completed: 12, assigned: 15, rejected: 1, avgLeadTimeHours: 2.5, awayMinutes: 60, meetingMinutes: 120, reportDays: 5 },
      { memberId: 'm2', memberName: '이기획', teamId: 'plan', role: 'member', completed: 8, assigned: 10, rejected: 0, avgLeadTimeHours: 3.1, awayMinutes: 30, meetingMinutes: 90, reportDays: 4 },
      { memberId: 'm3', memberName: '박디자인', teamId: 'design', role: 'member', completed: 6, assigned: 8, rejected: 2, avgLeadTimeHours: null, awayMinutes: 45, meetingMinutes: 60, reportDays: 3 },
    ],
    generatedAt: new Date().toISOString(),
  };
}
