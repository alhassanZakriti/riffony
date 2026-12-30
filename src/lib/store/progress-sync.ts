import { joinStars } from "@/features/songs/stars";
import { blankProgress, useAppStore, type PersistedState } from "@/lib/store";

/** What is stored in the cloud. The owner is local bookkeeping; the server keys rows by account. */
export type CloudPayload = Omit<PersistedState, "progressOwnerId">;

interface ProgressResponse {
  userId: string;
  name: string;
  payload: Partial<CloudPayload> | null;
}

type Store = Pick<typeof useAppStore, "getState" | "setState">;

const ENDPOINT = "/api/progress";
/** Keeps a stalled connection from blocking sign-out. */
const TIMEOUT_MS = 10_000;

export function cloudSnapshot(s: PersistedState): CloudPayload {
  return {
    settings: s.settings,
    sessions: s.sessions,
    achievements: s.achievements,
    onboarded: s.onboarded,
    lastTier: s.lastTier,
    sidebarCollapsed: s.sidebarCollapsed,
    fretboardMastery: s.fretboardMastery,
    noteStringMastery: s.noteStringMastery,
    voiceProgress: s.voiceProgress,
    dailyPuzzleAttempts: s.dailyPuzzleAttempts,
    songStars: s.songStars,
    localProfileCreatedAt: s.localProfileCreatedAt,
  };
}

/**
 * Decides what this browser should hold for `account`. Progress owned by a different
 * account is discarded; progress with no owner yet (trained before signing in) is adopted.
 */
export function reconcileProgress(
  local: PersistedState,
  account: ProgressResponse,
  localChanged = false,
): PersistedState {
  const foreign = local.progressOwnerId !== null && local.progressOwnerId !== account.userId;
  const base: PersistedState = foreign ? blankProgress() : cloudSnapshotWithOwner(local);
  const newOwner = base.progressOwnerId !== account.userId;

  const next: PersistedState = {
    ...base,
    progressOwnerId: account.userId,
    settings: {
      ...base.settings,
      displayName: (newOwner && account.name) || base.settings.displayName || account.name,
    },
    localProfileCreatedAt: base.localProfileCreatedAt ?? new Date().toISOString(),
  };

  const cloud = account.payload;
  if (!cloud) return next;
  next.songStars = joinStars(next.songStars, cloud.songStars);

  // Prefer cloud when it has more history; otherwise keep local and upload.
  const cloudSessions = Array.isArray(cloud.sessions) ? cloud.sessions.length : 0;
  const localWins =
    !foreign &&
    (cloudSessions < base.sessions.length || (localChanged && cloudSessions === base.sessions.length));
  if (localWins) return next;

  return {
    settings: { ...next.settings, ...cloud.settings },
    sessions: cloud.sessions ?? next.sessions,
    achievements: cloud.achievements ?? next.achievements,
    onboarded: cloud.onboarded ?? next.onboarded,
    lastTier: cloud.lastTier ?? next.lastTier,
    sidebarCollapsed: Boolean(cloud.sidebarCollapsed ?? next.sidebarCollapsed),
    fretboardMastery: cloud.fretboardMastery ?? next.fretboardMastery,
    noteStringMastery: cloud.noteStringMastery ?? next.noteStringMastery,
    voiceProgress: cloud.voiceProgress ?? next.voiceProgress,
    dailyPuzzleAttempts: cloud.dailyPuzzleAttempts ?? next.dailyPuzzleAttempts,
    songStars: next.songStars,
    localProfileCreatedAt: cloud.localProfileCreatedAt ?? next.localProfileCreatedAt,
    progressOwnerId: account.userId,
  };
}

function cloudSnapshotWithOwner(s: PersistedState): PersistedState {
  return { ...cloudSnapshot(s), progressOwnerId: s.progressOwnerId };
}

/**
 * Keeps local progress and the signed-in account in step. The account always comes from
 * the server: the auth client caches sessions and can briefly name the previous user.
 */
export function createProgressSync(store: Store = useAppStore, request: typeof fetch = (...args) => fetch(...args)) {
  /** Account whose cloud progress has been loaded. Nothing is uploaded until this is set. */
  let loadedUserId: string | null = null;
  let queue: Promise<void> = Promise.resolve();
  /** Set at sign-out so the cleared state is never uploaded. The next pull resumes syncing. */
  let paused = false;

  const load = async (localChanged: boolean) => {
    loadedUserId = null;
    const res = await request(ENDPOINT, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    // Signed-out requests are redirected to the login page.
    if (!res.ok || res.redirected) return;
    const account = (await res.json()) as ProgressResponse;
    if (!account.userId) return;
    store.setState(reconcileProgress(store.getState(), account, localChanged));
    loadedUserId = account.userId;
  };

  /** Returns false when the browser is now signed in as a different account. */
  const upload = async () => {
    if (!loadedUserId) return true;
    const res = await request(ENDPOINT, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: loadedUserId, payload: cloudSnapshot(store.getState()) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.ok && !res.redirected) return true;
    loadedUserId = null;
    return res.status !== 409;
  };

  // One operation at a time, so an upload can never overlap an account switch.
  const enqueue = (task: () => Promise<void>) => {
    queue = queue.then(task).catch(() => {
      // Offline or server error: the next change or page load tries again.
      loadedUserId = null;
    });
    return queue;
  };

  const uploadChanges = async () => {
    if (loadedUserId && store.getState().progressOwnerId === loadedUserId) {
      if (await upload()) return;
    }
    await load(true);
    await upload();
  };

  return {
    /** Whether a signed-in account's progress is loaded here. */
    isLoaded: () => loadedUserId !== null,
    /** Load the signed-in account's progress. Call on startup and after signing in. */
    pull: () =>
      enqueue(async () => {
        paused = false;
        await load(false);
        await upload();
      }),
    /** Upload local changes, reloading first if the account is unknown or has changed. */
    push: () =>
      enqueue(async () => {
        if (!paused) await uploadChanges();
      }),
    /**
     * Syncs, ends the session with `endSession`, then clears this browser. Progress that
     * could not be synced is kept; it stays tied to its account. Rejects, clearing nothing,
     * if the session could not be ended.
     */
    signOut: async (endSession: () => Promise<void>): Promise<{ synced: boolean }> => {
      let synced = false;
      await enqueue(async () => {
        await uploadChanges();
        // Any failed request resets the loaded account.
        synced = loadedUserId !== null;
      });
      await endSession();
      paused = true;
      loadedUserId = null;
      if (synced) store.setState(blankProgress());
      return { synced };
    },
  };
}

export const progressSync = createProgressSync();
