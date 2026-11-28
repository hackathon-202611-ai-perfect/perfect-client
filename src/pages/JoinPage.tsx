// 입장 전 아바타 커스터마이징 페이지 (/join/:mapId): 맵 확인 → 닉네임·외형 설정 → 프로필 저장 후 오피스로 이동
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DEFAULT_APPEARANCE, NICKNAME_MAX, type Appearance, type OfficeMap } from '@office/shared';
import { api } from '../lib/api';
import { loadProfile, saveProfile } from '../lib/profile';
import { randomAppearance } from '../avatar/presets';
import { walletApi, type WalletData } from '../lib/walletApi';
import { getOwnedIdsFromList } from '../lib/shopItems';
import AppHeader from '../components/AppHeader';
import { SERVER_DOWN_MESSAGE, friendlyError } from '../components/friendlyError';
import AvatarCustomizer from '../components/AvatarCustomizer';
import AvatarShop from '../components/AvatarShop';
import PreviewStage from '../components/PreviewStage';

type Tab = 'customize' | 'shop';

export default function JoinPage() {
  const { mapId = '' } = useParams();
  const navigate = useNavigate();
  const [map, setMap] = useState<OfficeMap | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nickname, setNickname] = useState(() => loadProfile()?.nickname ?? '');
  const [appearance, setAppearance] = useState<Appearance>(() => loadProfile()?.appearance ?? DEFAULT_APPEARANCE);
  const [tab, setTab] = useState<Tab>('customize');
  const [coins, setCoins] = useState(0);
  const [ownedIds, setOwnedIds] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    setError(null);
    api.getMap(mapId)
      .then((m) => { if (alive) setMap(m); })
      .catch((e) => { if (alive) setError(friendlyError(e)); });
    return () => { alive = false; };
  }, [mapId]);

  useEffect(() => {
    walletApi.load().then((data: WalletData) => {
      setCoins(data.coins);
      setOwnedIds(getOwnedIdsFromList(data.ownedItems));
    }).catch(() => {});
  }, []);

  const trimmed = nickname.trim();
  const nickError = trimmed.length === 0 ? '닉네임을 입력해 주세요' : trimmed.length > NICKNAME_MAX ? `${NICKNAME_MAX}자 이하로 입력해 주세요` : null;

  const enter = (e: FormEvent) => {
    e.preventDefault();
    if (nickError || !map) return;
    saveProfile({ nickname: trimmed, appearance });
    navigate(`/office/${mapId}`);
  };

  if (error) {
    return (
      <div className="page">
        <AppHeader />
        <div className="center-screen">
          <div className="card narrow">
            <h2>{error === SERVER_DOWN_MESSAGE ? '서버에 연결할 수 없어요' : '오피스를 찾을 수 없어요'}</h2>
            <p className="muted">{error}</p>
            {error !== SERVER_DOWN_MESSAGE && <p className="muted">초대 링크가 올바른지 확인해 주세요.</p>}
            <Link className="btn btn-primary" to="/">홈으로</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <AppHeader right={<Link className="btn btn-ghost" to="/">홈</Link>} />
      <form className="join-layout" onSubmit={enter}>
        <section className="card join-preview">
          <p className="eyebrow">입장할 오피스</p>
          <h1 className="join-title">{map ? map.name : '불러오는 중…'}</h1>
          {map && <p className="muted">{map.width} × {map.height}칸</p>}
          <PreviewStage appearance={appearance} nickname={nickname} onRandom={() => setAppearance(randomAppearance())} />
          <div className="coin-badge">💰 {coins} 코인</div>
        </section>
        <section className="card join-form">
          <label className="field">
            <span className="field-label">닉네임</span>
            <input
              className="input"
              value={nickname}
              maxLength={NICKNAME_MAX}
              placeholder={`1~${NICKNAME_MAX}자`}
              autoFocus
              onChange={(e) => setNickname(e.target.value)}
            />
            <span className="field-help">{nickname.length}/{NICKNAME_MAX}{nickError && nickname.length > 0 ? ` · ${nickError}` : ''}</span>
          </label>

          <div className="join-tabs">
            <button
              type="button"
              className={`join-tab${tab === 'customize' ? ' active' : ''}`}
              onClick={() => setTab('customize')}
            >
              꾸미기
            </button>
            <button
              type="button"
              className={`join-tab${tab === 'shop' ? ' active' : ''}`}
              onClick={() => setTab('shop')}
            >
              상점 💰{coins}
            </button>
          </div>

          {tab === 'customize' ? (
            <AvatarCustomizer value={appearance} onChange={setAppearance} ownedIds={ownedIds} />
          ) : (
            <AvatarShop
              appearance={appearance}
              coins={coins}
              ownedIds={ownedIds}
              onCoinsChange={setCoins}
              onOwnershipChange={setOwnedIds}
            />
          )}

          <div className="join-actions">
            <button type="submit" className="btn btn-primary btn-lg" disabled={!!nickError || !map}>
              입장하기 →
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
