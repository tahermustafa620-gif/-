import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  DailyState,
  GlobalLeaderboardEntry,
  PlayMode,
  PlayerProgress,
  PlayerStats,
} from '../types/game';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function onAuthChanged(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export interface CloudSaveDocument {
  uid: string;
  displayName: string;
  unlocked: number;
  coins: number;
  xp: number;
  level: number;
  endlessBest: number;
  skin: string;
  theme: string;
  trail: string;
  stars: number[];
  rewarded: number[];
  skins: string[];
  themes: string[];
  trails: string[];
  upgrades: PlayerProgress['upgrades'];
  boosters: PlayerProgress['boosters'];
  stats: PlayerStats;
  ach: Record<string, number>;
  daily: DailyState;
}

function sanitizeDisplayName(raw: string | null | undefined): string {
  const trimmed = (raw || 'نجم الفضاء').trim();
  return (trimmed || 'نجم الفضاء').slice(0, 40);
}

export async function loadUserCloudState(user: User): Promise<CloudSaveDocument | null> {
  const path = `users/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid));
    if (!snap.exists()) return null;
    return snap.data() as CloudSaveDocument;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserCloudState(
  user: User,
  payload: {
    progress: PlayerProgress;
    stats: PlayerStats;
    ach: Record<string, number>;
    daily: DailyState;
  }
): Promise<void> {
  if (!user.emailVerified) return;
  const path = `users/${user.uid}`;
  const { progress, stats, ach, daily } = payload;

  const docData = {
    uid: user.uid,
    displayName: sanitizeDisplayName(user.displayName).slice(0, 64),
    unlocked: Math.max(0, Math.min(99, Math.floor(progress.unlocked))),
    coins: Math.max(0, Math.min(10000000, Math.floor(progress.coins))),
    xp: Math.max(0, Math.min(10000000, Math.floor(progress.xp))),
    level: Math.max(1, Math.min(10000, Math.floor(progress.level))),
    endlessBest: Math.max(0, Math.min(1000000, Math.floor(progress.endlessBest))),
    skin: progress.skin.slice(0, 32),
    theme: progress.theme.slice(0, 32),
    trail: progress.trail.slice(0, 32),
    stars: progress.stars.slice(0, 100),
    rewarded: progress.rewarded.slice(0, 100),
    skins: (progress.skins.length ? progress.skins : ['default']).slice(0, 20),
    themes: (progress.themes.length ? progress.themes : ['space']).slice(0, 20),
    trails: (progress.trails.length ? progress.trails : ['default']).slice(0, 20),
    upgrades: {
      magnetLvl: progress.upgrades.magnetLvl || 0,
      durationLvl: progress.upgrades.durationLvl || 0,
      startShield: progress.upgrades.startShield || 0,
      goldLuck: progress.upgrades.goldLuck || 0,
    },
    boosters: {
      startX2: progress.boosters.startX2 || 0,
      startHeart: progress.boosters.startHeart || 0,
      startMagnet: progress.boosters.startMagnet || 0,
    },
    stats: {
      tot: stats.tot || 0,
      wins: stats.wins || 0,
      bosses: stats.bosses || 0,
      best: stats.best || 0,
      nukes: stats.nukes || 0,
      rain: stats.rain || 0,
      maxCombo: stats.maxCombo || 0,
      spent: stats.spent || 0,
      lost: stats.lost || 0,
      perfect: stats.perfect || 0,
      dailies: stats.dailies || 0,
      dashes: stats.dashes || 0,
    },
    ach: Object.fromEntries(Object.entries(ach).slice(0, 30)),
    daily: {
      day: (daily.day || '').slice(0, 20),
      done: Boolean(daily.done),
      streak: Math.max(0, Math.floor(daily.streak || 0)),
      lastClaimDay: (daily.lastClaimDay || '').slice(0, 20),
    },
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', user.uid), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitGlobalLeaderboardScore(
  user: User,
  entry: { score: number; level: number; mode: PlayMode; dateLabel: string }
): Promise<void> {
  if (!user.emailVerified || entry.score <= 0) return;
  const entryId = `${user.uid}_${entry.mode}`;
  const path = `leaderboard/${entryId}`;

  try {
    const ref = doc(db, 'leaderboard', entryId);
    const existing = await getDoc(ref);
    const clampedScore = Math.max(1, Math.min(1000000, Math.floor(entry.score)));
    const clampedLevel = Math.max(1, Math.min(100, Math.floor(entry.level)));

    if (existing.exists()) {
      const prevScore = Number(existing.data()?.score || 0);
      if (clampedScore < prevScore) return;
    }

    await setDoc(ref, {
      uid: user.uid,
      playerName: sanitizeDisplayName(user.displayName),
      score: clampedScore,
      level: clampedLevel,
      mode: entry.mode,
      dateLabel: entry.dateLabel.slice(0, 32),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeGlobalLeaderboard(
  onData: (entries: GlobalLeaderboardEntry[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'leaderboard';
  const q = query(
    collection(db, path),
    where('score', '>', 0),
    orderBy('score', 'desc'),
    limit(20)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const rows: GlobalLeaderboardEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          uid: String(data.uid || ''),
          playerName: String(data.playerName || 'لاعب'),
          score: Number(data.score || 0),
          level: Number(data.level || 1),
          mode: (data.mode as PlayMode) || 'campaign',
          dateLabel: String(data.dateLabel || ''),
        };
      });
      onData(rows);
    },
    (error) => {
      if (onError) {
        onError(error instanceof Error ? error : new Error(String(error)));
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}
