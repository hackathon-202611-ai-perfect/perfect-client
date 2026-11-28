// 재화(코인) 시스템: 서버 DB 기반 잔액 관리 + 접속 시간 보상
import { walletApi } from './walletApi';

const IDLE_REWARD = 20;
const IDLE_INTERVAL_MS = 5 * 60 * 1000;

let cachedCoins = 0;

export function getCachedCoins(): number {
  return cachedCoins;
}

export function setCachedCoins(c: number): void {
  cachedCoins = c;
}

export async function loadCoins(): Promise<number> {
  const data = await walletApi.load();
  cachedCoins = data.coins;
  return data.coins;
}

export async function addCoinsRemote(amount: number): Promise<number> {
  const { coins } = await walletApi.addCoins(amount);
  cachedCoins = coins;
  return coins;
}

export async function spendCoinsRemote(amount: number): Promise<boolean> {
  try {
    const { coins } = await walletApi.spend(amount);
    cachedCoins = coins;
    return true;
  } catch {
    return false;
  }
}

export function startIdleTimer(onUpdate: (coins: number) => void): () => void {
  const id = setInterval(async () => {
    try {
      const coins = await addCoinsRemote(IDLE_REWARD);
      onUpdate(coins);
    } catch {}
  }, IDLE_INTERVAL_MS);
  return () => clearInterval(id);
}
