// 퀘스트 패널: 접속시간/앉기 등 목표 달성 시 코인 지급
import { useEffect, useState } from 'react';
import { QUESTS, claimQuest, getClaimedIds, isClaimed, type QuestId, type QuestProgress } from '../../lib/quests';

interface Props {
  sessionSeconds: number;
  sitCount: number;
  onCoinsChange: (coins: number) => void;
  onClose: () => void;
}

export function QuestPanel({ sessionSeconds, sitCount, onCoinsChange, onClose }: Props) {
  const [claimedIds, setClaimedIds] = useState<QuestId[]>(() => getClaimedIds());
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setClaimedIds(getClaimedIds());
  }, [sessionSeconds, sitCount]);

  const progress: QuestProgress = { sessionSeconds, sitCount, claimedIds };

  const handleClaim = (id: QuestId, reward: number, label: string) => {
    if (isClaimed(id)) return;
    const newCoins = claimQuest(id, reward);
    setClaimedIds(getClaimedIds());
    onCoinsChange(newCoins);
    setToast(`${label} 완료! +${reward}코인`);
    setTimeout(() => setToast(null), 2000);
  };

  return (
    <div className="quest-panel office-panel">
      <div className="quest-panel__header">
        <span className="quest-panel__title">퀘스트</span>
        <button type="button" className="quest-panel__close" onClick={onClose}>✕</button>
      </div>
      {toast && <div className="quest-toast">{toast}</div>}
      <ul className="quest-list">
        {QUESTS.map((q) => {
          const claimed = claimedIds.includes(q.id);
          const complete = q.isComplete(progress);
          return (
            <li key={q.id} className={`quest-item${claimed ? ' claimed' : complete ? ' complete' : ''}`}>
              <div className="quest-item__info">
                <span className="quest-item__label">{q.label}</span>
                <span className="quest-item__desc">{q.desc}</span>
                <span className="quest-item__progress">{q.progressText(progress)}</span>
              </div>
              <div className="quest-item__right">
                <span className="quest-item__reward">+{q.reward}코인</span>
                {claimed ? (
                  <span className="quest-item__done">완료</span>
                ) : (
                  <button
                    type="button"
                    className="quest-item__claim"
                    disabled={!complete}
                    onClick={() => handleClaim(q.id, q.reward, q.label)}
                  >
                    {complete ? '수령' : '진행 중'}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
