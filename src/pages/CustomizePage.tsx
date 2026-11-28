// 커스터마이징 전용 페이지 (/customize): 아바타 꾸미기 · 상점 → 저장 → 완료 모달
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEFAULT_APPEARANCE, NICKNAME_MAX, type Appearance } from '@office/shared';
import { loadProfile, saveProfile } from '../lib/profile';
import { randomAppearance } from '../avatar/presets';
import { walletApi, type WalletData } from '../lib/walletApi';
import { getOwnedIdsFromList } from '../lib/shopItems';
import AvatarCustomizer from '../components/AvatarCustomizer';
import AvatarShop from '../components/AvatarShop';
import PreviewStage from '../components/PreviewStage';

type Tab = 'customize' | 'shop';

export default function CustomizePage() {
  const navigate = useNavigate();
  const [nickname, setNickname] = useState(() => loadProfile()?.nickname ?? '');
  const [appearance, setAppearance] = useState<Appearance>(() => loadProfile()?.appearance ?? DEFAULT_APPEARANCE);
  const [tab, setTab] = useState<Tab>('customize');
  const [coins, setCoins] = useState(0);
  const [ownedIds, setOwnedIds] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    walletApi.load().then((data: WalletData) => {
      setCoins(data.coins);
      setOwnedIds(getOwnedIdsFromList(data.ownedItems));
    }).catch(() => {});
  }, []);

  const trimmed = nickname.trim();
  const nickError = trimmed.length === 0
    ? '닉네임을 입력해 주세요'
    : trimmed.length > NICKNAME_MAX
      ? `${NICKNAME_MAX}자 이하로 입력해 주세요`
      : null;

  const handleSave = () => {
    if (nickError) return;
    saveProfile({ nickname: trimmed, appearance });
    setSaved(true);
  };

  return (
    <div className="page" style={{ paddingTop: 52 }}>
      <form
        className="join-layout"
        onSubmit={(e) => { e.preventDefault(); handleSave(); }}
      >
        <section className="card join-preview">
          <p className="eyebrow">내 아바타 커스터마이징</p>
          <h1 className="join-title" style={{ fontSize: 20 }}>아바타 꾸미기</h1>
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
            <span className="field-help">
              {nickname.length}/{NICKNAME_MAX}
              {nickError && nickname.length > 0 ? ` · ${nickError}` : ''}
            </span>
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
            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={!!nickError}
            >
              저장
            </button>
          </div>
        </section>
      </form>

      {/* 저장 완료 모달 */}
      {saved && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 4000,
            display: 'grid', placeItems: 'center',
            background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)',
          }}
        >
          <div style={{
            background: 'rgba(13,16,40,0.97)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 18, padding: '32px 40px',
            textAlign: 'center', maxWidth: 400, width: '100%',
            boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
          }}>
            <div style={{ fontSize: 44, marginBottom: 12 }}>✅</div>
            <h3 style={{ fontSize: 17, fontWeight: 800, color: '#e2e8f0', margin: '0 0 8px' }}>
              저장 완료!
            </h3>
            <p style={{ fontSize: 13, color: '#6b7399', margin: '0 0 24px' }}>
              아바타와 닉네임이 저장되었습니다.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'stretch' }}>
              <button
                type="button"
                onClick={() => navigate('/')}
                style={{
                  padding: '11px 20px', borderRadius: 10, border: 'none',
                  background: 'linear-gradient(135deg,#6c8cff,#a78bfa)',
                  color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer',
                  whiteSpace: 'nowrap', wordBreak: 'keep-all',
                }}
              >
                홈화면으로 돌아가기
              </button>
              <button
                type="button"
                onClick={() => setSaved(false)}
                style={{
                  padding: '11px 20px', borderRadius: 10,
                  border: '1px solid rgba(255,255,255,0.15)',
                  background: 'rgba(255,255,255,0.05)',
                  color: '#a0a8cc', fontWeight: 700, fontSize: 14, cursor: 'pointer',
                  whiteSpace: 'nowrap', wordBreak: 'keep-all',
                }}
              >
                추가로 수정하기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
