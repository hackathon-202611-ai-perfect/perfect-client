// 재화(코인) 시스템: 로컬스토리지 기반 잔액 관리 + 접속 시간 보상
const KEY = 'office.wallet';
const INITIAL_COINS = 500;
const IDLE_REWARD = 20;
const IDLE_INTERVAL_MS = 5 * 60 * 1000; // 5분

export interface WalletState {
  coins: number;
  lastIdleAt: number; // timestamp
}

function load(): WalletState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as WalletState;
  } catch {}
  return { coins: INITIAL_COINS, lastIdleAt: Date.now() };
}

function save(w: WalletState) {
  localStorage.setItem(KEY, JSON.stringify(w));
}

export function getCoins(): number {
  return load().coins;
}

export function addCoins(amount: number): number {
  const w = load();
  w.coins = Math.max(0, w.coins + amount);
  save(w);
  return w.coins;
}

export function spendCoins(amount: number): boolean {
  const w = load();
  if (w.coins < amount) return false;
  w.coins -= amount;
  save(w);
  return true;
}

/** 접속 경과 시간에 따른 idle 보상을 지급하고 최종 잔액 반환 */
export function collectIdleReward(): number {
  const w = load();
  const elapsed = Date.now() - w.lastIdleAt;
  const ticks = Math.floor(elapsed / IDLE_INTERVAL_MS);
  if (ticks > 0) {
    w.coins += ticks * IDLE_REWARD;
    w.lastIdleAt += ticks * IDLE_INTERVAL_MS;
    save(w);
  }
  return w.coins;
}

/** 주기적 보상 타이머 시작 (컴포넌트 마운트 시 호출, 반환값으로 cleanup) */
export function startIdleTimer(onUpdate: (coins: number) => void): () => void {
  collectIdleReward(); // 즉시 한 번
  const id = setInterval(() => {
    const coins = addCoins(IDLE_REWARD);
    onUpdate(coins);
  }, IDLE_INTERVAL_MS);
  return () => clearInterval(id);
}
