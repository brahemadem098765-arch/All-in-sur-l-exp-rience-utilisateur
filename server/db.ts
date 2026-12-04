import fs from 'node:fs';
import path from 'node:path';

export interface WalletTransaction {
  id: string;
  ts: number;
  delta: number;
  reason: string;
  game: string;
}

export interface DailyMissionsState {
  dateKey: string;
  roundsToday: number;
  winsToday: number;
  gamesPlayed: string[];
  claimedIds: string[];
}

export interface DbUser {
  id: string;
  username: string;
  passwordHash: string;
  salt: string;
  lunas: number;
  xp: number;
  level: number;
  vipTier: 'Apprentice' | 'Silver Arcane' | 'Gold Oracle' | 'Quantum VIP';
  achievements: string[];
  transactions: WalletTransaction[];
  missions: DailyMissionsState;
  createdAt: number;
}

interface CasinoDbSchema {
  users: DbUser[];
}

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const DB_FILE = path.join(DATA_DIR, 'casino-db.json');

export function computeLevelAndVip(xp: number): {
  level: number;
  vipTier: DbUser['vipTier'];
} {
  const level = Math.max(1, Math.floor(xp / 100) + 1);
  const vipTier: DbUser['vipTier'] =
    xp >= 900
      ? 'Quantum VIP'
      : xp >= 400
        ? 'Gold Oracle'
        : xp >= 150
          ? 'Silver Arcane'
          : 'Apprentice';
  return { level, vipTier };
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function refreshDailyMissions(user: DbUser): void {
  const today = todayKey();
  if (user.missions.dateKey !== today) {
    user.missions = {
      dateKey: today,
      roundsToday: 0,
      winsToday: 0,
      gamesPlayed: [],
      claimedIds: [],
    };
  }
}

function seedInitialDb(): CasinoDbSchema {
  return {
    users: [
      {
        id: 'npc-lyra',
        username: 'Lyra2046',
        passwordHash: '',
        salt: '',
        lunas: 480,
        xp: 920,
        level: 10,
        vipTier: 'Quantum VIP',
        achievements: ['first-win', 'blackjack-natural', 'slot-jackpot'],
        transactions: [],
        missions: { dateKey: todayKey(), roundsToday: 0, winsToday: 0, gamesPlayed: [], claimedIds: [] },
        createdAt: Date.now() - 86400000,
      },
      {
        id: 'npc-orion',
        username: 'OrionNebula',
        passwordHash: '',
        salt: '',
        lunas: 310,
        xp: 440,
        level: 5,
        vipTier: 'Gold Oracle',
        achievements: ['first-win', 'lucky-seven'],
        transactions: [],
        missions: { dateKey: todayKey(), roundsToday: 0, winsToday: 0, gamesPlayed: [], claimedIds: [] },
        createdAt: Date.now() - 43200000,
      },
    ],
  };
}

let memoryDb: CasinoDbSchema | null = null;

export function readDb(): CasinoDbSchema {
  if (memoryDb) return memoryDb;
  try {
    if (fs.existsSync(DB_FILE)) {
      memoryDb = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) as CasinoDbSchema;
      return memoryDb;
    }
  } catch {
    // fallback to fresh seed
  }
  memoryDb = seedInitialDb();
  writeDb(memoryDb);
  return memoryDb;
}

export function writeDb(db: CasinoDbSchema): void {
  memoryDb = db;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // Non-fatal in read-only serverless environments
  }
}

export function sanitizeUser(u: DbUser) {
  refreshDailyMissions(u);
  return {
    id: u.id,
    username: u.username,
    lunas: u.lunas,
    xp: u.xp,
    level: u.level,
    vipTier: u.vipTier,
    achievements: u.achievements,
    transactions: u.transactions.slice(0, 20),
    missions: u.missions,
  };
}

export function recordServerOutcome(params: {
  user: DbUser;
  delta: number;
  xpGain: number;
  game: string;
  reason: string;
  won: boolean;
  achievementId?: string;
}): void {
  const { user, delta, xpGain, game, reason, won, achievementId } = params;
  refreshDailyMissions(user);
  user.lunas = Math.max(0, user.lunas + delta);
  user.xp += xpGain;
  const { level, vipTier } = computeLevelAndVip(user.xp);
  user.level = level;
  user.vipTier = vipTier;

  user.missions.roundsToday += 1;
  if (won) user.missions.winsToday += 1;
  if (!user.missions.gamesPlayed.includes(game)) {
    user.missions.gamesPlayed.push(game);
  }

  if (won && !user.achievements.includes('first-win')) {
    user.achievements.push('first-win');
  }
  if (achievementId && !user.achievements.includes(achievementId)) {
    user.achievements.push(achievementId);
  }

  user.transactions.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ts: Date.now(),
    delta,
    reason,
    game,
  });
  user.transactions = user.transactions.slice(0, 40);
}
