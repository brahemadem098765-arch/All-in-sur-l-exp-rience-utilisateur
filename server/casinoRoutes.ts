import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import {
  computeLevelAndVip,
  readDb,
  recordServerOutcome,
  refreshDailyMissions,
  sanitizeUser,
  writeDb,
} from './db';
import { hashPassword, requireAuth, signToken, verifyPassword, type AuthedRequest } from './auth';
import { evaluateEuroBet, spinEuropeanWheel } from '../src/lib/europeanRoulette';
import { spinSlots } from '../src/lib/slotsEngine';
import { evaluateDiceBet, rollTwoDice } from '../src/lib/diceEngine';
import { playBaccaratRound } from '../src/lib/baccaratEngine';
import {
  canSplitHand,
  createShuffledShoe,
  evaluateBjHand,
  resolveBjHand,
  shouldDealerDraw,
  type PlayingCard,
} from '../src/lib/blackjackFull';

const cryptoRng = (): number => crypto.randomInt(0, 1_000_000) / 1_000_000;

interface ServerBjSession {
  shoe: PlayingCard[];
  hands: PlayingCard[][];
  stakes: number[];
  activeHandIndex: number;
  dealerHand: PlayingCard[];
  finished: boolean;
}

const bjSessions = new Map<string, ServerBjSession>();

export const casinoRouter = Router();

const AuthSchema = z.object({
  username: z.string().trim().min(3).max(24),
  password: z.string().min(4).max(64),
});

casinoRouter.post('/auth/register', (req, res) => {
  const parsed = AuthSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid username or password (min 3 / 4 chars)' });
    return;
  }
  const db = readDb();
  const exists = db.users.some(
    (u) => u.username.toLowerCase() === parsed.data.username.toLowerCase()
  );
  if (exists) {
    res.status(409).json({ error: 'Username already taken' });
    return;
  }
  const { hash, salt } = hashPassword(parsed.data.password);
  const newUser = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    username: parsed.data.username,
    passwordHash: hash,
    salt,
    lunas: 100,
    xp: 0,
    level: 1,
    vipTier: 'Apprentice' as const,
    achievements: [],
    transactions: [
      { id: 'init', ts: Date.now(), delta: 100, reason: 'Welcome Virtual Pouch', game: 'system' },
    ],
    missions: {
      dateKey: new Date().toISOString().slice(0, 10),
      roundsToday: 0,
      winsToday: 0,
      gamesPlayed: [],
      claimedIds: [],
    },
    createdAt: Date.now(),
  };
  db.users.push(newUser);
  writeDb(db);
  res.json({ token: signToken(newUser.id), user: sanitizeUser(newUser) });
});

casinoRouter.post('/auth/login', (req, res) => {
  const parsed = AuthSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid credentials' });
    return;
  }
  const db = readDb();
  const user = db.users.find(
    (u) => u.username.toLowerCase() === parsed.data.username.toLowerCase()
  );
  if (!user || !verifyPassword(parsed.data.password, user.salt, user.passwordHash)) {
    res.status(401).json({ error: 'Incorrect username or password' });
    return;
  }
  res.json({ token: signToken(user.id), user: sanitizeUser(user) });
});

casinoRouter.get('/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: sanitizeUser(req.authUser!) });
});

casinoRouter.get('/casino/leaderboard', (_req, res) => {
  const db = readDb();
  const board = [...db.users]
    .sort((a, b) => b.xp - a.xp || b.lunas - a.lunas)
    .slice(0, 10)
    .map((u) => ({
      username: u.username,
      lunas: u.lunas,
      xp: u.xp,
      level: u.level,
      vipTier: u.vipTier,
    }));
  res.json({ leaderboard: board });
});

casinoRouter.post('/casino/topup-solidarity', requireAuth, (req: AuthedRequest, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.authUser!.id)!;
  if (user.lunas >= 5) {
    res.status(400).json({ error: 'Solidarity topup only when balance < 5 Lunas' });
    return;
  }
  recordServerOutcome({
    user,
    delta: 25,
    xpGain: 0,
    game: 'solidarity',
    reason: 'Solidarity Virtual Lunas Grant',
    won: false,
  });
  writeDb(db);
  res.json({ user: sanitizeUser(user) });
});

casinoRouter.post('/casino/missions/claim', requireAuth, (req: AuthedRequest, res) => {
  const missionId = String(req.body?.missionId || '');
  const db = readDb();
  const user = db.users.find((u) => u.id === req.authUser!.id)!;
  refreshDailyMissions(user);

  if (user.missions.claimedIds.includes(missionId)) {
    res.status(400).json({ error: 'Mission already claimed today' });
    return;
  }
  const eligible =
    (missionId === 'play-3' && user.missions.roundsToday >= 3) ||
    (missionId === 'win-1' && user.missions.winsToday >= 1) ||
    (missionId === 'try-2' && user.missions.gamesPlayed.length >= 2);

  if (!eligible) {
    res.status(400).json({ error: 'Mission requirements not yet met' });
    return;
  }

  user.missions.claimedIds.push(missionId);
  user.lunas += 25;
  user.xp += 50;
  const lv = computeLevelAndVip(user.xp);
  user.level = lv.level;
  user.vipTier = lv.vipTier;
  user.transactions.unshift({
    id: `m-${Date.now()}`,
    ts: Date.now(),
    delta: 25,
    reason: `Daily Mission: ${missionId}`,
    game: 'missions',
  });
  writeDb(db);
  res.json({ user: sanitizeUser(user) });
});

// 1. Server-Validated European Roulette
const RoulettePlaySchema = z.object({
  bets: z
    .array(
      z.object({
        type: z.enum([
          'straight', 'red', 'black', 'even', 'odd',
          'low', 'high', 'dozen1', 'dozen2', 'dozen3',
          'col1', 'col2', 'col3',
        ]),
        number: z.number().int().min(0).max(36).optional(),
        stake: z.number().int().min(1).max(500),
      })
    )
    .min(1)
    .max(10),
});

casinoRouter.post('/casino/play/roulette', requireAuth, (req: AuthedRequest, res) => {
  const parsed = RoulettePlaySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid roulette bets' });
    return;
  }
  const db = readDb();
  const user = db.users.find((u) => u.id === req.authUser!.id)!;
  const totalStake = parsed.data.bets.reduce((s, b) => s + b.stake, 0);
  if (totalStake > user.lunas) {
    res.status(400).json({ error: 'Insufficient Lunas' });
    return;
  }

  const winningNumber = spinEuropeanWheel(cryptoRng);
  let totalPayout = 0;
  for (const bet of parsed.data.bets) {
    totalPayout += evaluateEuroBet(bet, winningNumber).payout;
  }
  const net = totalPayout - totalStake;

  recordServerOutcome({
    user,
    delta: net,
    xpGain: 15,
    game: 'roulette',
    reason: `Roulette #${winningNumber}`,
    won: totalPayout > 0,
  });
  writeDb(db);
  res.json({ winningNumber, totalStake, totalPayout, user: sanitizeUser(user) });
});

// 2. Server-Validated Slots
const StakeSchema = z.object({ stake: z.number().int().min(5).max(200) });

casinoRouter.post('/casino/play/slots', requireAuth, (req: AuthedRequest, res) => {
  const parsed = StakeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid stake' });
    return;
  }
  const db = readDb();
  const user = db.users.find((u) => u.id === req.authUser!.id)!;
  if (parsed.data.stake > user.lunas) {
    res.status(400).json({ error: 'Insufficient Lunas' });
    return;
  }

  const result = spinSlots(parsed.data.stake, cryptoRng);
  recordServerOutcome({
    user,
    delta: result.payout - parsed.data.stake,
    xpGain: 12,
    game: 'slots',
    reason: result.isJackpot ? 'Slots JACKPOT!' : 'Slots Spin',
    won: result.payout > 0,
    achievementId: result.isJackpot ? 'slot-jackpot' : undefined,
  });
  writeDb(db);
  res.json({ result, user: sanitizeUser(user) });
});

// 3. Server-Validated Dice
const DiceSchema = z.object({
  mode: z.enum(['over', 'under', 'exact']),
  target: z.number().int().min(2).max(12),
  stake: z.number().int().min(1).max(300),
});

casinoRouter.post('/casino/play/dice', requireAuth, (req: AuthedRequest, res) => {
  const parsed = DiceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid dice bet' });
    return;
  }
  const db = readDb();
  const user = db.users.find((u) => u.id === req.authUser!.id)!;
  if (parsed.data.stake > user.lunas) {
    res.status(400).json({ error: 'Insufficient Lunas' });
    return;
  }

  const roll = rollTwoDice(cryptoRng);
  const evalRes = evaluateDiceBet({ ...parsed.data, sum: roll.sum });
  recordServerOutcome({
    user,
    delta: evalRes.payout - parsed.data.stake,
    xpGain: 10,
    game: 'dice',
    reason: `Dice ${roll.d1}+${roll.d2}=${roll.sum}`,
    won: evalRes.won,
    achievementId: roll.sum === 7 && evalRes.won ? 'lucky-seven' : undefined,
  });
  writeDb(db);
  res.json({ roll, evalRes, user: sanitizeUser(user) });
});

// 4. Server-Validated Baccarat
const BaccaratSchema = z.object({
  side: z.enum(['player', 'banker', 'tie']),
  stake: z.number().int().min(1).max(300),
});

casinoRouter.post('/casino/play/baccarat', requireAuth, (req: AuthedRequest, res) => {
  const parsed = BaccaratSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid baccarat bet' });
    return;
  }
  const db = readDb();
  const user = db.users.find((u) => u.id === req.authUser!.id)!;
  if (parsed.data.stake > user.lunas) {
    res.status(400).json({ error: 'Insufficient Lunas' });
    return;
  }

  const result = playBaccaratRound(parsed.data.side, parsed.data.stake, cryptoRng);
  recordServerOutcome({
    user,
    delta: result.payout - parsed.data.stake,
    xpGain: 14,
    game: 'baccarat',
    reason: `Baccarat (${result.winner})`,
    won: result.payout > parsed.data.stake,
  });
  writeDb(db);
  res.json({ result, user: sanitizeUser(user) });
});

// 5. Server-Validated Interactive Blackjack Session
casinoRouter.post('/casino/play/blackjack', requireAuth, (req: AuthedRequest, res) => {
  const action = String(req.body?.action || '');
  const db = readDb();
  const user = db.users.find((u) => u.id === req.authUser!.id)!;

  if (action === 'deal') {
    const stake = Number(req.body?.stake || 10);
    if (!Number.isInteger(stake) || stake < 5 || stake > 300 || stake > user.lunas) {
      res.status(400).json({ error: 'Invalid stake or insufficient Lunas' });
      return;
    }
    user.lunas -= stake;
    const shoe = createShuffledShoe(4, cryptoRng);
    const pHand = [shoe.pop()!, shoe.pop()!];
    const dHand = [shoe.pop()!, shoe.pop()!];
    const session: ServerBjSession = {
      shoe,
      hands: [pHand],
      stakes: [stake],
      activeHandIndex: 0,
      dealerHand: dHand,
      finished: false,
    };

    const pEval = evaluateBjHand(pHand);
    const dEval = evaluateBjHand(dHand);
    if (pEval.isBlackjack || dEval.isBlackjack) {
      session.finished = true;
      const settled = resolveBjHand(pHand, dHand, stake);
      recordServerOutcome({
        user,
        delta: settled.payout,
        xpGain: 18,
        game: 'blackjack',
        reason: `Blackjack (${settled.outcome})`,
        won: settled.payout > stake,
        achievementId: settled.outcome === 'blackjack' ? 'blackjack-natural' : undefined,
      });
    } else {
      bjSessions.set(user.id, session);
    }
    writeDb(db);
    res.json({
      hands: session.hands,
      stakes: session.stakes,
      activeHandIndex: session.activeHandIndex,
      dealerHand: session.finished ? session.dealerHand : [session.dealerHand[0]],
      finished: session.finished,
      user: sanitizeUser(user),
    });
    return;
  }

  const session = bjSessions.get(user.id);
  if (!session || session.finished) {
    res.status(400).json({ error: 'No active Blackjack hand' });
    return;
  }

  const settleAll = () => {
    while (shouldDealerDraw(session.dealerHand)) {
      session.dealerHand.push(session.shoe.pop()!);
    }
    session.finished = true;
    let totalPayout = 0;
    const outcomes = session.hands.map((hand, idx) => {
      const r = resolveBjHand(hand, session.dealerHand, session.stakes[idx], session.hands.length > 1);
      totalPayout += r.payout;
      return r;
    });
    const totalStake = session.stakes.reduce((a, b) => a + b, 0);
    recordServerOutcome({
      user,
      delta: totalPayout,
      xpGain: 15,
      game: 'blackjack',
      reason: `Blackjack (${outcomes.map((o) => o.outcome).join('/')})`,
      won: totalPayout > totalStake,
    });
    bjSessions.delete(user.id);
    writeDb(db);
    res.json({
      hands: session.hands,
      stakes: session.stakes,
      activeHandIndex: session.activeHandIndex,
      dealerHand: session.dealerHand,
      finished: true,
      outcomes,
      user: sanitizeUser(user),
    });
  };

  const activeHand = session.hands[session.activeHandIndex];
  if (action === 'hit') {
    activeHand.push(session.shoe.pop()!);
    if (evaluateBjHand(activeHand).bust) {
      if (session.activeHandIndex < session.hands.length - 1) {
        session.activeHandIndex += 1;
      } else {
        settleAll();
        return;
      }
    }
  } else if (action === 'stand') {
    if (session.activeHandIndex < session.hands.length - 1) {
      session.activeHandIndex += 1;
    } else {
      settleAll();
      return;
    }
  } else if (action === 'double') {
    const extra = session.stakes[session.activeHandIndex];
    if (activeHand.length !== 2 || user.lunas < extra) {
      res.status(400).json({ error: 'Cannot double down' });
      return;
    }
    user.lunas -= extra;
    session.stakes[session.activeHandIndex] += extra;
    activeHand.push(session.shoe.pop()!);
    if (session.activeHandIndex < session.hands.length - 1) {
      session.activeHandIndex += 1;
    } else {
      settleAll();
      return;
    }
  } else if (action === 'split') {
    const extra = session.stakes[session.activeHandIndex];
    if (session.hands.length !== 1 || !canSplitHand(activeHand) || user.lunas < extra) {
      res.status(400).json({ error: 'Cannot split hand' });
      return;
    }
    user.lunas -= extra;
    const secondCard = activeHand.pop()!;
    session.hands.push([secondCard, session.shoe.pop()!]);
    activeHand.push(session.shoe.pop()!);
    session.stakes.push(extra);
  } else {
    res.status(400).json({ error: 'Invalid action' });
    return;
  }

  writeDb(db);
  res.json({
    hands: session.hands,
    stakes: session.stakes,
    activeHandIndex: session.activeHandIndex,
    dealerHand: [session.dealerHand[0]],
    finished: false,
    user: sanitizeUser(user),
  });
});
