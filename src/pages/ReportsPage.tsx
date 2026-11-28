// /reports — 데일리 리포트 조회 + 기여도 요약 페이지
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMemberAuth } from '../checklist/AuthContext';
import { TopMenuBar } from '../components/TopMenuBar';
import { MyInfoModal } from '../components/MyInfoModal';
import { useNavigate } from 'react-router-dom';
import { getDailyReport, getDailyReportHistory, getContribution } from '../report/api';
import type { DailyReport, ContributionSummary, ContributionRow } from '@office/shared';

type Tab = 'my' | 'contribution';
type SortKey = keyof ContributionRow;
type SortDir = 'asc' | 'desc';

const TEAM_LABEL: Record<string, string> = { dev: '개발팀', plan: '기획팀', design: '디자인팀' };
const ROLE_LABEL: Record<string, string> = { admin: '관리자', lead: '팀장', member: '팀원' };

function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function weekStart(): string {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function lastWeekRange(): [string, string] {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay() - 7);
  const from = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  d.setDate(d.getDate() + 6);
  const to = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return [from, to];
}

function monthStart(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

export default function ReportsPage() {
  const { member, logout } = useMemberAuth();
  const navigate = useNavigate();
  const [myInfoOpen, setMyInfoOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('my');

  if (!member) return null;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg,#0e1019)', color: '#e2e8f0' }}>
      <TopMenuBar
        member={member}
        onMyInfo={() => setMyInfoOpen(true)}
        onCustomize={() => navigate('/customize')}
        onLogout={logout}
        rightExtra={
          <button type="button" onClick={() => navigate(-1)} style={backBtnStyle}>← 돌아가기</button>
        }
      />
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '68px 16px 32px' }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 20px' }}>📊 리포트</h1>

        <div style={{ display: 'flex', gap: 4, marginBottom: 20 }}>
          <TabBtn active={tab === 'my'} onClick={() => setTab('my')}>내 리포트</TabBtn>
          <TabBtn active={tab === 'contribution'} onClick={() => setTab('contribution')}>기여도 요약</TabBtn>
        </div>

        {tab === 'my' && <MyReportTab memberId={member.id} />}
        {tab === 'contribution' && <ContributionTab member={member} />}
      </div>

      {myInfoOpen && <MyInfoModal member={member} onClose={() => setMyInfoOpen(false)} />}

      <style>{printStyle}</style>
    </div>
  );
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} style={{
      fontSize: 13, fontWeight: 700, padding: '8px 16px', borderRadius: 8,
      background: active ? 'rgba(108,140,255,0.15)' : 'transparent',
      color: active ? '#6c8cff' : '#a0a8cc',
      border: `1px solid ${active ? 'rgba(108,140,255,0.35)' : 'transparent'}`,
      cursor: 'pointer',
    }}>
      {children}
    </button>
  );
}

// ── 내 리포트 탭 ──────────────────────────────────────────

function MyReportTab({ memberId }: { memberId: string }) {
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [history, setHistory] = useState<DailyReport[]>([]);
  const [report, setReport] = useState<DailyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    getDailyReportHistory(daysAgo(13), todayStr())
      .then(setHistory)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [memberId]);

  useEffect(() => {
    setError(null);
    getDailyReport(selectedDate)
      .then(setReport)
      .catch((e) => { setReport(null); setError((e as Error).message); });
  }, [selectedDate]);

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
        <label style={{ fontSize: 13, color: '#a0a8cc' }}>날짜</label>
        <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}
          max={todayStr()} style={dateInputStyle} />
      </div>

      {loading && <p style={{ color: '#a0a8cc', fontSize: 13 }}>불러오는 중…</p>}

      {report && <ReportCard report={report} />}
      {error && <p style={{ color: '#ff5c7a', fontSize: 13 }}>{error}</p>}

      {history.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>최근 14일</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {history.map((r) => (
              <button key={r.id} type="button" onClick={() => setSelectedDate(r.date)}
                style={{
                  ...chipStyle,
                  background: r.date === selectedDate ? 'rgba(108,140,255,0.2)' : 'var(--panel-2,#222842)',
                  color: r.date === selectedDate ? '#6c8cff' : '#a0a8cc',
                  borderColor: r.date === selectedDate ? 'rgba(108,140,255,0.4)' : 'var(--line,#2e3555)',
                }}>
                {r.date.slice(5)}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ReportCard({ report }: { report: DailyReport }) {
  return (
    <div className="report-card" style={{ padding: 16, borderRadius: 10, background: 'var(--panel-2,#222842)', border: '1px solid var(--line,#2e3555)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>{report.date} 리포트</span>
        <span style={{ fontSize: 11, color: '#a0a8cc' }}>{report.generatedBy === 'rule' ? '규칙 기반' : 'AI 요약'}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
        <p style={{ fontSize: 13, margin: 0 }}>✅ {report.lines.completed}</p>
        <p style={{ fontSize: 13, margin: 0 }}>⏳ {report.lines.blockers}</p>
        <p style={{ fontSize: 13, margin: 0 }}>📌 {report.lines.tomorrow}</p>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 11 }}>
        <span style={statStyle}>완료 {report.stats.completedToday}</span>
        <span style={statStyle}>진행 중 {report.stats.inProgress}</span>
        <span style={{ ...statStyle, color: report.stats.overdue > 0 ? '#ff5c7a' : '#a0a8cc' }}>마감 지남 {report.stats.overdue}</span>
        <span style={statStyle}>리드타임 {report.stats.avgLeadTimeHours ?? '—'}h</span>
      </div>
    </div>
  );
}

// ── 기여도 요약 탭 ────────────────────────────────────────

type PeriodPreset = 'this_week' | 'last_week' | 'this_month' | 'custom';

function ContributionTab({ member }: { member: { id: string; role: string; team_id: string } }) {
  const [preset, setPreset] = useState<PeriodPreset>('this_week');
  const [customFrom, setCustomFrom] = useState(daysAgo(6));
  const [customTo, setCustomTo] = useState(todayStr());
  const [teamFilter, setTeamFilter] = useState<string>('');
  const [data, setData] = useState<ContributionSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('completed');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [viewMemberId, setViewMemberId] = useState<string | null>(null);

  const range = useMemo((): [string, string] => {
    switch (preset) {
      case 'this_week': return [weekStart(), todayStr()];
      case 'last_week': return lastWeekRange();
      case 'this_month': return [monthStart(), todayStr()];
      case 'custom': return [customFrom, customTo];
    }
  }, [preset, customFrom, customTo]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getContribution(range[0], range[1], teamFilter || undefined);
      setData(res);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [range, teamFilter]);

  useEffect(() => { void fetchData(); }, [fetchData]);

  const sorted = useMemo(() => {
    if (!data) return [];
    return [...data.rows].sort((a, b) => {
      const av = a[sortKey] ?? 0;
      const bv = b[sortKey] ?? 0;
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const canViewOther = member.role === 'admin' || member.role === 'lead';

  if (viewMemberId && canViewOther) {
    return <MemberReportView memberId={viewMemberId} onBack={() => setViewMemberId(null)} />;
  }

  return (
    <div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {(['this_week', 'last_week', 'this_month', 'custom'] as PeriodPreset[]).map((p) => (
          <button key={p} type="button" onClick={() => setPreset(p)} style={{
            ...chipStyle,
            background: preset === p ? 'rgba(108,140,255,0.2)' : 'var(--panel-2,#222842)',
            color: preset === p ? '#6c8cff' : '#a0a8cc',
            borderColor: preset === p ? 'rgba(108,140,255,0.4)' : 'var(--line,#2e3555)',
          }}>
            {{ this_week: '이번 주', last_week: '지난 주', this_month: '이번 달', custom: '직접 선택' }[p]}
          </button>
        ))}
      </div>

      {preset === 'custom' && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} style={dateInputStyle} />
          <span style={{ color: '#a0a8cc' }}>~</span>
          <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} style={dateInputStyle} />
        </div>
      )}

      {member.role === 'admin' && (
        <div style={{ marginBottom: 12 }}>
          <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} style={selectStyle}>
            <option value="">전체 팀</option>
            <option value="dev">개발팀</option>
            <option value="plan">기획팀</option>
            <option value="design">디자인팀</option>
          </select>
        </div>
      )}

      {loading && <p style={{ color: '#a0a8cc', fontSize: 13 }}>불러오는 중…</p>}
      {error && <p style={{ color: '#ff5c7a', fontSize: 13 }}>{error}</p>}

      {data && !loading && (
        <>
          <div className="contribution-table-wrapper" style={{ overflowX: 'auto', marginBottom: 16 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, minWidth: 700 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--line,#2e3555)' }}>
                  <Th label="이름" sortKey="memberName" current={sortKey} dir={sortDir} onClick={toggleSort} />
                  <Th label="직급" sortKey="role" current={sortKey} dir={sortDir} onClick={toggleSort} />
                  <Th label="완료" sortKey="completed" current={sortKey} dir={sortDir} onClick={toggleSort} />
                  <Th label="배정" sortKey="assigned" current={sortKey} dir={sortDir} onClick={toggleSort} />
                  <Th label="거절" sortKey="rejected" current={sortKey} dir={sortDir} onClick={toggleSort} />
                  <Th label="평균 처리(h)" sortKey="avgLeadTimeHours" current={sortKey} dir={sortDir} onClick={toggleSort} />
                  <Th label="자리비움(분)" sortKey="awayMinutes" current={sortKey} dir={sortDir} onClick={toggleSort} />
                  <Th label="회의(분)" sortKey="meetingMinutes" current={sortKey} dir={sortDir} onClick={toggleSort} />
                  <Th label="리포트일" sortKey="reportDays" current={sortKey} dir={sortDir} onClick={toggleSort} />
                </tr>
              </thead>
              <tbody>
                {sorted.map((row) => (
                  <tr key={row.memberId} style={{ borderBottom: '1px solid var(--line,#2e3555)' }}>
                    <td style={tdStyle}>
                      {canViewOther ? (
                        <button type="button" onClick={() => setViewMemberId(row.memberId)}
                          style={{ background: 'none', border: 'none', color: '#6c8cff', cursor: 'pointer', fontWeight: 600, fontSize: 12, padding: 0 }}>
                          {row.memberName}
                        </button>
                      ) : row.memberName}
                    </td>
                    <td style={tdStyle}>{ROLE_LABEL[row.role] ?? row.role}</td>
                    <td style={tdStyle}>{row.completed}</td>
                    <td style={tdStyle}>{row.assigned}</td>
                    <td style={tdStyle}>{row.rejected}</td>
                    <td style={tdStyle}>{row.avgLeadTimeHours ?? '—'}</td>
                    <td style={tdStyle}>{row.awayMinutes}</td>
                    <td style={tdStyle}>{row.meetingMinutes}</td>
                    <td style={tdStyle}>{row.reportDays}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <button type="button" onClick={() => window.print()} style={{
            ...chipStyle, background: 'rgba(108,140,255,0.15)', color: '#6c8cff', borderColor: 'rgba(108,140,255,0.35)',
          }}>
            🖨️ 인쇄 / PDF 저장
          </button>

          <div className="print-header" style={{ display: 'none' }}>
            <h1 style={{ fontSize: 20, fontWeight: 800 }}>기여도 확인서</h1>
            <p>기간: {data.from} ~ {data.to}</p>
            {data.teamId && <p>팀: {TEAM_LABEL[data.teamId] ?? data.teamId}</p>}
            <p>생성: {new Date(data.generatedAt).toLocaleString('ko-KR')}</p>
          </div>
        </>
      )}
    </div>
  );
}

function Th({ label, sortKey: key, current, dir, onClick }: { label: string; sortKey: SortKey; current: SortKey; dir: SortDir; onClick: (k: SortKey) => void }) {
  const arrow = current === key ? (dir === 'asc' ? ' ▲' : ' ▼') : '';
  return (
    <th onClick={() => onClick(key)} style={{ ...tdStyle, cursor: 'pointer', fontWeight: 700, whiteSpace: 'nowrap', userSelect: 'none' }}>
      {label}{arrow}
    </th>
  );
}

function MemberReportView({ memberId, onBack }: { memberId: string; onBack: () => void }) {
  const [history, setHistory] = useState<DailyReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getDailyReportHistory(daysAgo(13), todayStr(), memberId)
      .then(setHistory)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [memberId]);

  return (
    <div>
      <button type="button" onClick={onBack} style={{ ...backBtnStyle, marginBottom: 12 }}>← 목록으로</button>
      {loading && <p style={{ color: '#a0a8cc', fontSize: 13 }}>불러오는 중…</p>}
      {history.length === 0 && !loading && <p style={{ color: '#a0a8cc', fontSize: 13 }}>리포트가 없습니다</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {history.map((r) => <ReportCard key={r.id} report={r} />)}
      </div>
    </div>
  );
}

const tdStyle: React.CSSProperties = { padding: '8px 10px', textAlign: 'left', color: '#e2e8f0' };
const chipStyle: React.CSSProperties = { fontSize: 12, fontWeight: 600, padding: '6px 12px', borderRadius: 8, border: '1px solid var(--line,#2e3555)', cursor: 'pointer', background: 'var(--panel-2,#222842)', color: '#a0a8cc' };
const dateInputStyle: React.CSSProperties = { fontSize: 13, padding: '6px 10px', borderRadius: 8, border: '1px solid var(--line,#2e3555)', background: 'var(--panel-2,#222842)', color: '#e2e8f0', outline: 'none' };
const selectStyle: React.CSSProperties = { fontSize: 13, padding: '6px 10px', borderRadius: 8, border: '1px solid var(--line,#2e3555)', background: 'var(--panel-2,#222842)', color: '#e2e8f0', outline: 'none' };
const statStyle: React.CSSProperties = { padding: '2px 8px', borderRadius: 999, background: 'var(--panel,#181c2e)', color: '#a0a8cc', border: '1px solid var(--line,#2e3555)' };
const backBtnStyle: React.CSSProperties = { fontSize: 12, fontWeight: 600, padding: '5px 10px', borderRadius: 7, border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: '#a0a8cc', cursor: 'pointer' };

const printStyle = `
@media print {
  body { background: white !important; color: black !important; }
  .print-header { display: block !important; }
  nav, button, .office-bottom, [style*="position: fixed"] { display: none !important; }
  .contribution-table-wrapper { overflow: visible !important; }
  table { color: black !important; }
  th, td { border: 1px solid #ccc !important; color: black !important; }
  .report-card { border: 1px solid #ccc !important; background: white !important; }
}
`;
