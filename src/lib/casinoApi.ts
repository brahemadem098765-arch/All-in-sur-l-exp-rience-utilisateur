import { useMuseumStore } from '@/store/useMuseumStore';

export interface AuthUserProfile {
  id: string;
  username: string;
  lunas: number;
  xp: number;
  level: number;
  vipTier: 'Apprentice' | 'Silver Arcane' | 'Gold Oracle' | 'Quantum VIP';
  achievements: string[];
  transactions: Array<{ id: string; ts: number; delta: number; reason: string; game: string }>;
  missions: {
    dateKey: string;
    roundsToday: number;
    winsToday: number;
    gamesPlayed: string[];
    claimedIds: string[];
  };
}

export interface LeaderboardEntry {
  username: string;
  lunas: number;
  xp: number;
  level: number;
  vipTier: string;
}

const TOKEN_KEY = 'arcanum-auth-token-v1';

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

export function syncServerBalance(user: AuthUserProfile): void {
  useMuseumStore.setState({ lunas: user.lunas });
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.authorization = `Bearer ${token}`;
  const resp = await fetch(url, { ...options, headers });
  const json = (await resp.json()) as T & { error?: string };
  if (!resp.ok) {
    throw new Error(json.error || `HTTP ${resp.status}`);
  }
  return json;
}

export async function registerUser(username: string, password: string) {
  const res = await apiRequest<{ token: string; user: AuthUserProfile }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  setAuthToken(res.token);
  syncServerBalance(res.user);
  return res.user;
}

export async function loginUser(username: string, password: string) {
  const res = await apiRequest<{ token: string; user: AuthUserProfile }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  setAuthToken(res.token);
  syncServerBalance(res.user);
  return res.user;
}

export async function fetchCurrentUser(): Promise<AuthUserProfile | null> {
  if (!getAuthToken()) return null;
  try {
    const res = await apiRequest<{ user: AuthUserProfile }>('/api/auth/me');
    syncServerBalance(res.user);
    return res.user;
  } catch {
    setAuthToken(null);
    return null;
  }
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const res = await apiRequest<{ leaderboard: LeaderboardEntry[] }>('/api/casino/leaderboard');
    return res.leaderboard;
  } catch {
    return [
      { username: 'Lyra2046', lunas: 480, xp: 920, level: 10, vipTier: 'Quantum VIP' },
      { username: 'OrionNebula', lunas: 310, xp: 440, level: 5, vipTier: 'Gold Oracle' },
    ];
  }
}

export async function claimDailyMission(missionId: string): Promise<AuthUserProfile> {
  const res = await apiRequest<{ user: AuthUserProfile }>('/api/casino/missions/claim', {
    method: 'POST',
    body: JSON.stringify({ missionId }),
  });
  syncServerBalance(res.user);
  return res.user;
}

export async function requestSolidarityGrant(): Promise<AuthUserProfile> {
  const res = await apiRequest<{ user: AuthUserProfile }>('/api/casino/topup-solidarity', {
    method: 'POST',
  });
  syncServerBalance(res.user);
  return res.user;
}

export async function serverPlayEndpoint<T>(path: string, body: unknown): Promise<T | null> {
  if (!getAuthToken()) return null;
  try {
    return await apiRequest<T>(path, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  } catch {
    return null;
  }
}
