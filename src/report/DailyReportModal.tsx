// 퇴근 데일리 리포트 모달: 3줄 요약 + 통계 칩 + 항목 목록 + 액션 버튼
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DailyReport, DailyReportItem } from '@office/shared';
import { generateDailyReport } from './api';

interface Props {
  onClose: () => void;
  onLeave: () => void;
}

export function DailyReportModal({ onClose, onLeave }: Props) {
  const navigate = useNavigate();
  const [report, setReport] = useState<DailyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cooldownMsg, setCooldownMsg] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  const generate = useCallback(async () => {
    setLoading(true);
    setError(null);
    setCooldownMsg(null);
    timerRef.current = setTimeout(() => {
      setError('서버 응답이 너무 오래 걸립니다');
      setLoading(false);
    }, 25000);

    try {
      const r = await generateDailyReport();
      clearTimeout(timerRef.current);
      setReport(r);
      setLoading(false);
    } catch (err) {
      clearTimeout(timerRef.current);
      setError((err as Error).message);
      setLoading(false);
    }
  }, []);

  useEffect(() => { void generate(); return () => clearTimeout(timerRef.current); }, [generate]);

  useEffect(() => {
    const el = modalRef.current;
    if (el) el.focus();
  }, []);

  const handleRegenerate = useCallback(async () => {
    setCooldownMsg(null);
    setLoading(true);
    setError(null);
    try {
      const r = await generateDailyReport();
      if (r.generatedAt === report?.generatedAt) {
        setCooldownMsg('1분 내에는 다시 만들 수 없습니다');
        setLoading(false);
        return;
      }
      setReport(r);
      setLoading(false);
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }, [report]);

  const handleCopy = useCallback(() => {
    if (!report) return;
    const lines = [
      `📋 데일리 리포트 (${report.date})`,
      '',
      `✅ 완료: ${report.lines.completed}`,
      `⏳ 진행: ${report.lines.blockers}`,
      `📌 내일: ${report.lines.tomorrow}`,
      '',
      '--- 완료 항목 ---',
      ...report.completed.map((i) => `- ${i.title}: ${i.note}`),
      '',
      '--- 진행 중 ---',
      ...report.inProgress.map((i) => `- ${i.title}: ${i.note}`),
      '',
      '--- 내일 예정 ---',
      ...report.tomorrow.map((i) => `- ${i.title}: ${i.note}`),
    ];
    void navigator.clipboard.writeText(lines.join('\n'));
  }, [report]);

  return (
    <div style={overlayStyle} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={modalRef} tabIndex={-1} style={modalStyle} role="dialog" aria-label="데일리 리포트">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: '#e2e8f0' }}>🌙 데일리 리포트</h2>
          <button type="button" onClick={onClose} style={closeBtnStyle} aria-label="닫기">✕</button>
        </div>

        {loading && (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <div style={{ fontSize: 32, marginBottom: 12, animation: 'spin 1s linear infinite' }}>⏳</div>
            <p style={{ color: '#a0a8cc', fontSize: 14 }}>오늘 하루를 정리하는 중…</p>
          </div>
        )}

        {error && !loading && (
          <div style={{ textAlign: 'center', padding: '32px 0' }}>
            <p style={{ color: '#ff5c7a', fontSize: 14, marginBottom: 12 }}>{error}</p>
            <button type="button" onClick={generate} style={primaryBtnStyle}>다시 시도</button>
          </div>
        )}

        {report && !loading && (
          <>
            {report.generatedBy === 'rule' && (
              <div style={{ fontSize: 12, color: '#ffb547', marginBottom: 12, padding: '6px 10px', borderRadius: 6, background: 'rgba(255,181,71,0.1)' }}>
                AI 요약을 쓸 수 없어 기록으로 정리했어요
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
              <SummaryLine icon="✅" label="오늘 완료" text={report.lines.completed} color="#3ccf91" />
              <SummaryLine icon="⏳" label="진행 중·병목" text={report.lines.blockers} color="#ffb547" />
              <SummaryLine icon="📌" label="내일 우선" text={report.lines.tomorrow} color="#6c8cff" />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
              <StatChip label="완료" value={report.stats.completedToday} />
              <StatChip label="진행 중" value={report.stats.inProgress} />
              <StatChip label="마감 지남" value={report.stats.overdue} danger />
              <StatChip label="평균 처리" value={report.stats.avgLeadTimeHours != null ? `${report.stats.avgLeadTimeHours}h` : '—'} />
              <StatChip label="자리비움" value={report.stats.awayMinutes > 0 ? `${report.stats.awayMinutes}분` : '—'} />
              <StatChip label="회의" value={report.stats.meetingMinutes > 0 ? `${report.stats.meetingMinutes}분` : '—'} />
            </div>

            <ItemSection title="완료 항목" items={report.completed} color="#3ccf91" />
            <ItemSection title="진행 중" items={report.inProgress} color="#ffb547" />
            <ItemSection title="내일 예정" items={report.tomorrow} color="#6c8cff" />

            {cooldownMsg && <p style={{ fontSize: 12, color: '#ffb547', marginTop: 8 }}>{cooldownMsg}</p>}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
              <button type="button" onClick={handleCopy} style={btnStyle} aria-label="클립보드에 복사">📋 복사</button>
              <button type="button" onClick={handleRegenerate} style={btnStyle} aria-label="다시 만들기">🔄 다시 만들기</button>
              <button type="button" onClick={() => navigate('/reports')} style={btnStyle} aria-label="내 리포트 보기">📊 내 리포트 보기</button>
              <button type="button" onClick={onLeave} style={{ ...btnStyle, background: 'rgba(255,92,122,0.15)', color: '#ff5c7a', borderColor: 'rgba(255,92,122,0.35)' }} aria-label="퇴근하기">🚪 퇴근하기</button>
              <button type="button" onClick={onClose} style={btnStyle} aria-label="닫기">닫기</button>
            </div>
          </>
        )}
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function SummaryLine({ icon, label, text, color }: { icon: string; label: string; text: string; color: string }) {
  return (
    <div style={{ padding: '10px 12px', borderRadius: 8, background: 'var(--panel-2,#222842)', border: `1px solid ${color}33` }}>
      <span style={{ fontSize: 13, fontWeight: 700, color }}>{icon} {label}</span>
      <p style={{ fontSize: 13, color: '#e2e8f0', margin: '4px 0 0', lineHeight: 1.5 }}>{text}</p>
    </div>
  );
}

function StatChip({ label, value, danger }: { label: string; value: number | string; danger?: boolean }) {
  const color = danger && typeof value === 'number' && value > 0 ? '#ff5c7a' : '#a0a8cc';
  return (
    <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 999, background: 'var(--panel-2,#222842)', color, border: '1px solid var(--line,#2e3555)' }}>
      {label} {value}
    </span>
  );
}

function ItemSection({ title, items, color }: { title: string; items: DailyReportItem[]; color: string }) {
  const [open, setOpen] = useState(false);
  if (items.length === 0) return null;
  return (
    <div style={{ marginBottom: 8 }}>
      <button type="button" onClick={() => setOpen((v) => !v)} style={{ background: 'none', border: 'none', cursor: 'pointer', color, fontSize: 12, fontWeight: 700, padding: '4px 0', display: 'flex', alignItems: 'center', gap: 4 }}>
        <span style={{ transform: open ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.15s', display: 'inline-block' }}>▶</span>
        {title} ({items.length})
      </button>
      {open && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingLeft: 12, marginTop: 4 }}>
          {items.map((item, i) => (
            <div key={item.taskId ?? i} style={{ fontSize: 12, color: '#e2e8f0', lineHeight: 1.5 }}>
              <strong>{item.title}</strong>
              {item.note && item.note !== item.title && <span style={{ color: '#a0a8cc' }}> — {item.note}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const overlayStyle: React.CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 2000,
  background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: 16,
};

const modalStyle: React.CSSProperties = {
  background: 'var(--panel,#181c2e)', border: '1px solid var(--line,#2e3555)',
  borderRadius: 14, padding: '20px 24px', width: '100%', maxWidth: 520,
  maxHeight: '85vh', overflowY: 'auto', outline: 'none',
  boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
};

const closeBtnStyle: React.CSSProperties = {
  background: 'transparent', border: 'none', fontSize: 18, cursor: 'pointer', color: '#a0a8cc', padding: 4,
};

const btnStyle: React.CSSProperties = {
  fontSize: 12, fontWeight: 600, padding: '7px 14px', borderRadius: 8,
  background: 'var(--panel-2,#222842)', color: '#e2e8f0',
  border: '1px solid var(--line,#2e3555)', cursor: 'pointer',
};

const primaryBtnStyle: React.CSSProperties = {
  ...btnStyle, background: 'rgba(108,140,255,0.15)', color: '#6c8cff', borderColor: 'rgba(108,140,255,0.35)',
};
