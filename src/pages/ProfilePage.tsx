import { FormEvent, useEffect, useState } from 'react';
import { Award, CheckCircle2, Coins, LogOut, Trophy, User } from 'lucide-react';
import { useMuseumStore } from '@/store/useMuseumStore';
import {
  claimDailyMission,
  fetchCurrentUser,
  fetchLeaderboard,
  loginUser,
  registerUser,
  requestSolidarityGrant,
  setAuthToken,
  type AuthUserProfile,
  type LeaderboardEntry,
} from '@/lib/casinoApi';

export function ProfilePage() {
  const a11y = useMuseumStore((s) => s.a11y);
  const localLunas = useMuseumStore((s) => s.lunas);
  const ensureSafetyFloor = useMuseumStore((s) => s.ensureSafetyFloor);
  const lang = a11y.language;

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    const [me, board] = await Promise.all([fetchCurrentUser(), fetchLeaderboard()]);
    setUser(me);
    setLeaderboard(board);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleAuth = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      const profile =
        mode === 'register'
          ? await registerUser(username.trim(), password)
          : await loginUser(username.trim(), password);
      setUser(profile);
      setPassword('');
      setStatusMsg(
        lang === 'fr'
          ? `Connecté en tant que ${profile.username} !`
          : `Signed in as ${profile.username}!`
      );
      setLeaderboard(await fetchLeaderboard());
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Auth error');
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setStatusMsg(lang === 'fr' ? 'Session fermée (mode invité local).' : 'Signed out (local guest mode).');
  };

  const handleClaimMission = async (missionId: string) => {
    try {
      const updated = await claimDailyMission(missionId);
      setUser(updated);
      setStatusMsg(lang === 'fr' ? 'Mission réclamée ! +25 Lunas & +50 XP' : 'Mission claimed! +25 Lunas & +50 XP');
      setLeaderboard(await fetchLeaderboard());
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Mission error');
    }
  };

  const handleTopup = async () => {
    if (!user) {
      ensureSafetyFloor();
      return;
    }
    try {
      const updated = await requestSolidarityGrant();
      setUser(updated);
      setStatusMsg(lang === 'fr' ? '+25 Lunas solidaires accordées.' : '+25 Solidarity Lunas granted.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Topup unavailable');
    }
  };

  const missionsMeta = [
    {
      id: 'play-3',
      fr: 'Jouer 3 parties aujourd’hui',
      en: 'Play 3 rounds today',
      done: (user?.missions.roundsToday || 0) >= 3,
      progress: `${user?.missions.roundsToday || 0}/3`,
    },
    {
      id: 'win-1',
      fr: 'Remporter 1 victoire aujourd’hui',
      en: 'Win 1 round today',
      done: (user?.missions.winsToday || 0) >= 1,
      progress: `${user?.missions.winsToday || 0}/1`,
    },
    {
      id: 'try-2',
      fr: 'Essayer 2 jeux différents',
      en: 'Try 2 different games',
      done: (user?.missions.gamesPlayed.length || 0) >= 2,
      progress: `${user?.missions.gamesPlayed.length || 0}/2`,
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.35rem', maxWidth: '1040px', margin: '0 auto' }}>
      <header className="velvet-banner">
        <p className="badge" style={{ marginBottom: '0.45rem', borderColor: 'var(--brass-trim)' }}>
          <User size={14} aria-hidden="true" /> NEXUS 2046 · VIP & XP
        </p>
        <h1 className="ink-reveal" style={{ marginBottom: '0.25rem' }}>
          {lang === 'fr' ? 'Profil Joueur, Missions & Classement' : 'Player Profile, Missions & Leaderboard'}
        </h1>
        <p style={{ margin: 0, color: '#f3e7d0', fontSize: '0.92rem' }}>
          {lang === 'fr'
            ? 'Compte sécurisé pour synchroniser Lunas virtuelles, XP, rang VIP et missions quotidiennes.'
            : 'Secure account to sync virtual Lunas, XP, VIP tier, and daily missions.'}
        </p>
      </header>

      {statusMsg && (
        <div className="parchment-card" aria-live="polite">
          <strong>{statusMsg}</strong>
        </div>
      )}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {!user ? (
          <section className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className={`btn ${mode === 'login' ? 'btn-primary' : ''}`}
                onClick={() => setMode('login')}
                style={{ minHeight: '44px' }}
              >
                {lang === 'fr' ? 'Connexion' : 'Sign In'}
              </button>
              <button
                type="button"
                className={`btn ${mode === 'register' ? 'btn-primary' : ''}`}
                onClick={() => setMode('register')}
                style={{ minHeight: '44px' }}
              >
                {lang === 'fr' ? 'Créer un compte' : 'Register'}
              </button>
            </div>

            <form onSubmit={(e) => void handleAuth(e)} style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <span>{lang === 'fr' ? 'Pseudonyme (3–24 caractères)' : 'Username (3–24 chars)'}</span>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={24}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid var(--border-strong)', background: '#0b1020', color: '#fff' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <span>{lang === 'fr' ? 'Mot de passe (min 6 caractères)' : 'Password (min 6 chars)'}</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ padding: '0.6rem', borderRadius: '8px', border: '1px solid var(--border-strong)', background: '#0b1020', color: '#fff' }}
                />
              </label>

              <button type="submit" className="btn btn-gold" disabled={busy} style={{ minHeight: '44px' }}>
                {busy ? '…' : mode === 'register' ? (lang === 'fr' ? 'Créer (+150 Lunas)' : 'Register (+150 Lunas)') : (lang === 'fr' ? 'Se connecter' : 'Sign In')}
              </button>
            </form>

            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              {lang === 'fr' ? 'Mode invité actif — solde local :' : 'Guest mode active — local balance:'}{' '}
              <strong>{localLunas} Lunas</strong>
            </p>
          </section>
        ) : (
          <section className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h2 style={{ margin: 0 }}>{user.username}</h2>
                <span className="badge" style={{ marginTop: '0.35rem', borderColor: 'var(--nx-gold)' }}>
                  <Award size={14} aria-hidden="true" /> {user.vipTier} · Lv {user.level} ({user.xp} XP)
                </span>
              </div>
              <button type="button" className="btn" onClick={handleLogout} style={{ minHeight: '44px' }}>
                <LogOut size={16} aria-hidden="true" /> {lang === 'fr' ? 'Déconnexion' : 'Sign out'}
              </button>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                <Coins size={18} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
                {user.lunas} Lunas
              </div>
              {user.lunas < 5 && (
                <button type="button" className="btn btn-primary" onClick={() => void handleTopup()} style={{ minHeight: '44px' }}>
                  {lang === 'fr' ? 'Rechargement solidaire (+25)' : 'Solidarity Topup (+25)'}
                </button>
              )}
            </div>

            <div>
              <h3 style={{ margin: '0 0 0.45rem 0', fontSize: '1rem' }}>
                {lang === 'fr' ? 'Missions du jour' : 'Daily Missions'}
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {missionsMeta.map((m) => {
                  const claimed = user.missions.claimedIds.includes(m.id);
                  return (
                    <div key={m.id} className="badge" style={{ justifyContent: 'space-between', width: '100%', padding: '0.5rem 0.75rem' }}>
                      <span>
                        {m[lang]} ({m.progress})
                      </span>
                      {claimed ? (
                        <span>
                          <CheckCircle2 size={14} aria-hidden="true" /> {lang === 'fr' ? 'Réclamée' : 'Claimed'}
                        </span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={!m.done}
                          onClick={() => void handleClaimMission(m.id)}
                          style={{ minHeight: '36px' }}
                        >
                          +25 L
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {user.achievements.length > 0 && (
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                {user.achievements.map((a) => (
                  <span key={a} className="badge" style={{ borderColor: 'var(--nx-cyan)' }}>
                    🏅 {a}
                  </span>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Leaderboard + Recent Transactions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <section className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              <Trophy size={18} aria-hidden="true" style={{ verticalAlign: 'middle', marginRight: '0.4rem' }} />
              {lang === 'fr' ? 'Classement NEXUS 2046' : 'NEXUS 2046 Leaderboard'}
            </h2>
            {leaderboard.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>
                {lang === 'fr' ? 'Classement hors ligne en mode local.' : 'Leaderboard offline in local mode.'}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {leaderboard.map((row, idx) => (
                  <div key={row.username} className="badge" style={{ justifyContent: 'space-between', width: '100%' }}>
                    <span>
                      #{idx + 1} <strong>{row.username}</strong> ({row.vipTier})
                    </span>
                    <span>
                      {row.lunas} L · {row.xp} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {user && user.transactions.length > 0 && (
            <section className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>
                {lang === 'fr' ? 'Dernières transactions' : 'Recent Transactions'}
              </h3>
              {user.transactions.slice(0, 8).map((tx) => (
                <div key={tx.id} className="badge" style={{ justifyContent: 'space-between', width: '100%' }}>
                  <span>{tx.reason}</span>
                  <strong>{tx.delta >= 0 ? `+${tx.delta}` : tx.delta} L</strong>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
