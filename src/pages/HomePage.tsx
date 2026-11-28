// 홈 (/): 서비스 소개 히어로 + 초대 링크 입장 + 맵 목록(입장/편집/삭제)
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DEFAULT_APPEARANCE, type MapSummary } from '@office/shared';
import { api } from '../lib/api';
import { loadProfile } from '../lib/profile';
import { SERVER_DOWN_MESSAGE, friendlyError } from '../components/friendlyError';
import AvatarPreview from '../components/AvatarPreview';
import InviteJoinForm from '../components/InviteJoinForm';
import MapCard from '../components/MapCard';
import { TopMenuBar } from '../components/TopMenuBar';
import { MyInfoModal } from '../components/MyInfoModal';
import { useMemberAuth } from '../checklist/AuthContext';

export default function HomePage() {
  const { member, logout } = useMemberAuth();
  const navigate = useNavigate();
  const [maps, setMaps] = useState<MapSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [myInfoOpen, setMyInfoOpen] = useState(false);
  const appearance = loadProfile()?.appearance ?? DEFAULT_APPEARANCE;

  const refresh = useCallback(() => {
    setError(null);
    api.listMaps()
      .then((list) => setMaps([...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))))
      .catch(() => setError(SERVER_DOWN_MESSAGE));
  }, []);

  useEffect(refresh, [refresh]);

  const remove = async (m: MapSummary) => {
    if (!window.confirm(`'${m.name}' 맵을 삭제할까요? 되돌릴 수 없어요.`)) return;
    setDeletingId(m.id);
    try {
      await api.deleteMap(m.id);
      setMaps((prev) => prev?.filter((x) => x.id !== m.id) ?? null);
    } catch (e) {
      window.alert(friendlyError(e));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="page" style={{ paddingTop: 52 }}>
      {member && (
        <TopMenuBar
          member={member}
          onMyInfo={() => setMyInfoOpen(true)}
          onCustomize={() => navigate('/customize')}
          onLogout={logout}
          rightExtra={
            <Link className="btn btn-primary btn-sm" to="/editor">+ 새 맵 만들기</Link>
          }
        />
      )}

      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">AI 업무 메타버스 오피스</p>
          <h1>감시 대신 <span className="grad">AI 완료 인증</span></h1>
          <p className="hero-sub">
            우리 팀만의 픽셀 오피스를 직접 그리고, 링크 하나로 모여 함께 일하세요.
            아바타로 돌아다니며 회의실과 내 자리를 오갈 수 있어요.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary btn-lg" to="/editor">새 맵 만들기</Link>
            <InviteJoinForm />
          </div>
        </div>
        <div className="hero-art" aria-hidden>
          <AvatarPreview appearance={appearance} scale={6} animate autoRotate shadow />
        </div>
      </section>

      <section className="maps-section">
        <div className="section-head">
          <h2>오피스 맵</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={refresh}>↻ 새로고침</button>
        </div>
        {error ? (
          <div className="card empty">
            <p>{error}</p>
            <button type="button" className="btn" onClick={refresh}>다시 시도</button>
          </div>
        ) : maps === null ? (
          <div className="card empty"><div className="spinner" />불러오는 중…</div>
        ) : maps.length === 0 ? (
          <div className="card empty">
            <p>아직 맵이 없어요. 첫 오피스를 만들어 보세요!</p>
            <Link className="btn btn-primary" to="/editor">새 맵 만들기</Link>
          </div>
        ) : (
          <ul className="map-grid">
            {maps.map((m) => (
              <MapCard key={m.id} map={m} deleting={deletingId === m.id} onDelete={remove} />
            ))}
          </ul>
        )}
      </section>

      {myInfoOpen && member && (
        <MyInfoModal member={member} onClose={() => setMyInfoOpen(false)} />
      )}
    </div>
  );
}
