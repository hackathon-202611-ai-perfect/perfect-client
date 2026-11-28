// 퀘스트 시스템: 접속시간·앉기 등 목표를 달성하면 코인 지급
import { addCoins } from './wallet';

export type QuestId = 'session_5m' | 'session_30m' | 'session_60m' | 'sit_desk' | 'sit_3times';

export interface Quest {
  id: QuestId;
  label: string;
  desc: string;
  reward: number;
  isComplete: (progress: QuestProgress) => boolean;
  progressText: (progress: QuestProgress) => string;
}

export interface QuestProgress {
  sessionSeconds: number;
  sitCount: number;
  claimedIds: QuestId[];
}

export const QUESTS: Quest[] = [
  {
    id: 'session_5m',
    label: '5분 접속',
    desc: '오피스에 5분 이상 접속한다',
    reward: 50,
    isComplete: (p) => p.sessionSeconds >= 300,
    progressText: (p) => `${Math.min(p.sessionSeconds, 300)}초 / 300초`,
  },
  {
    id: 'session_30m',
    label: '30분 접속',
    desc: '오피스에 30분 이상 접속한다',
    reward: 200,
    isComplete: (p) => p.sessionSeconds >= 1800,
    progressText: (p) => `${Math.min(Math.floor(p.sessionSeconds / 60), 30)}분 / 30분`,
  },
  {
    id: 'session_60m',
    label: '1시간 접속',
    desc: '오피스에 1시간 이상 접속한다',
    reward: 500,
    isComplete: (p) => p.sessionSeconds >= 3600,
    progressText: (p) => `${Math.min(Math.floor(p.sessionSeconds / 60), 60)}분 / 60분`,
  },
  {
    id: 'sit_desk',
    label: '책상에 앉기',
    desc: '책상 앞에서 스페이스바로 앉아본다',
    reward: 30,
    isComplete: (p) => p.sitCount >= 1,
    progressText: (p) => `${Math.min(p.sitCount, 1)}회 / 1회`,
  },
  {
    id: 'sit_3times',
    label: '3번 앉기',
    desc: '책상에 3번 앉는다',
    reward: 100,
    isComplete: (p) => p.sitCount >= 3,
    progressText: (p) => `${Math.min(p.sitCount, 3)}회 / 3회`,
  },
];

const CLAIMED_KEY = 'office.claimedQuests';

export function getClaimedIds(): QuestId[] {
  try {
    const raw = localStorage.getItem(CLAIMED_KEY);
    if (raw) return JSON.parse(raw) as QuestId[];
  } catch {}
  return [];
}

export function claimQuest(id: QuestId, reward: number): number {
  const claimed = getClaimedIds();
  if (claimed.includes(id)) return 0;
  localStorage.setItem(CLAIMED_KEY, JSON.stringify([...claimed, id]));
  return addCoins(reward);
}

export function isClaimed(id: QuestId): boolean {
  return getClaimedIds().includes(id);
}
