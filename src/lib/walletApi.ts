// 서버 wallet API 호출. client_id는 localStorage UUID (브라우저당 고유).
const CLIENT_ID_KEY = 'office.clientId';

function getClientId(): string {
  let id = localStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id = crypto.randomUUID().replace(/-/g, '');
    localStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

export interface WalletData {
  coins: number;
  claimedQuests: string[];
  ownedItems: string[];
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...init });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `요청 실패 (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const walletApi = {
  load: () => req<WalletData>(`/api/wallet/${getClientId()}`),

  claimQuest: (questId: string, reward: number) =>
    req<{ coins: number; already: boolean }>(`/api/wallet/${getClientId()}/claim`, {
      method: 'POST',
      body: JSON.stringify({ questId, reward }),
    }),

  spend: (amount: number) =>
    req<{ coins: number }>(`/api/wallet/${getClientId()}/spend`, {
      method: 'POST',
      body: JSON.stringify({ amount }),
    }),

  addCoins: (amount: number) =>
    req<{ coins: number }>(`/api/wallet/${getClientId()}/add-coins`, {
      method: 'POST',
      body: JSON.stringify({ amount }),
    }),

  buyItem: (itemId: string, price: number) =>
    req<{ coins: number; already: boolean }>(`/api/wallet/${getClientId()}/buy-item`, {
      method: 'POST',
      body: JSON.stringify({ itemId, price }),
    }),
};
