import {
  bindSyncAccount, clearProgress, importEvents, loadSyncAccount, loadSyncCursor, markSynced, pendingEvents, saveSyncCursor,
  type Event,
} from "@yalda/engine";
import {
  credentialsSchema, maxEventsPerSync, passwordSchema, usernameSchema,
  type Account, type ApiError, type Credentials, type SyncEvent, type SyncRequest, type SyncResponse,
} from "@yalda/shared/sync";

/**
 * Optional account and event sync (AGENTS.md §5.2, §7). Without an API URL there is no client, so
 * the app stays fully local. Nothing here throws into the UI: every call resolves to a result.
 */

/** The engine's sync storage; injected in tests. */
export interface SyncStore {
  pendingEvents(): Promise<Event[]>;
  markSynced(ids: readonly string[]): Promise<void>;
  importEvents(events: readonly Event[]): Promise<number>;
  loadSyncCursor(): Promise<number>;
  saveSyncCursor(cursor: number): Promise<void>;
  loadSyncAccount(): Promise<string | undefined>;
  bindSyncAccount(username: string): Promise<void>;
  clearProgress(): Promise<void>;
}

const engineStore: SyncStore = {
  pendingEvents, markSynced, importEvents, loadSyncCursor, saveSyncCursor, loadSyncAccount, bindSyncAccount, clearProgress,
};

export type SyncStatus = "idle" | "syncing" | "synced" | "offline" | "error";
/** API codes plus the client's own: no connection, an unexpected answer, or progress not yet synced. */
export type AccountError = ApiError | "network" | "server" | "unsynced";
export type AccountResult = { ok: true; account: Account } | { ok: false; error: AccountError };
export type SignOutResult = { ok: true } | { ok: false; error: AccountError };
export interface SyncResult { status: SyncStatus; imported: number }

export interface AccountState {
  /** Whether the session check on start has finished (or was skipped). */
  checked: boolean;
  account?: Account;
  status: SyncStatus;
}

export interface AccountClient {
  getState(): AccountState;
  subscribe(listener: () => void): () => void;
  /** Restores the session and syncs, then syncs again whenever the browser comes back online. */
  start(options: { onImported: () => void; checkSession?: boolean }): () => void;
  register(credentials: Credentials): Promise<AccountResult>;
  login(credentials: Credentials): Promise<AccountResult>;
  /** Syncs first; only when nothing is left to upload does it end the session and clear local progress. */
  logout(): Promise<SignOutResult>;
  syncNow(): Promise<SyncResult>;
  /** Syncs a moment after the last call, so a burst of recorded events sends one request. */
  scheduleSync(): void;
}

export const syncDelayMs = 2_000;
const apiErrors: readonly ApiError[] = ["invalid", "taken", "credentials", "unauthorized", "rate-limited"];

export function validateCredentials(username: string, password: string):
  | { ok: true; credentials: Credentials }
  | { ok: false; errors: { username?: true; password?: true } } {
  const errors: { username?: true; password?: true } = {};
  if (!usernameSchema.safeParse(username).success) errors.username = true;
  if (!passwordSchema.safeParse(password).success) errors.password = true;
  if (errors.username || errors.password) return { ok: false, errors };
  return { ok: true, credentials: credentialsSchema.parse({ username, password }) };
}

const toSyncEvent = ({ id, type, payload, occurredAt, deviceId }: Event): SyncEvent =>
  ({ id, type, payload: payload as Record<string, unknown>, occurredAt, deviceId });

type Answer<T> = { ok: true; body: T } | { ok: false; error: AccountError };

export function createAccountClient(
  baseUrl: string | undefined,
  { fetch: send = (...args) => globalThis.fetch(...args), store = engineStore }: { fetch?: typeof fetch; store?: SyncStore } = {},
): AccountClient | undefined {
  if (!baseUrl) return undefined;
  const root = baseUrl.replace(/\/+$/, "");

  let state: AccountState = { checked: false, status: "idle" };
  const listeners = new Set<() => void>();
  const update = (next: Partial<AccountState>) => {
    state = { ...state, ...next };
    listeners.forEach(listener => listener());
  };
  let onImported = () => {};
  let running: Promise<SyncResult> | undefined;
  let rerun = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function call<T>(path: string, body?: unknown): Promise<Answer<T>> {
    let response: Response;
    try {
      response = await send(root + path, {
        method: body === undefined ? "GET" : "POST",
        credentials: "include",
        headers: body === undefined ? undefined : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      return { ok: false, error: "network" };
    }
    // 204 No Content (sign-out) is a success without a body.
    if (response.status === 204) return { ok: true, body: undefined as T };
    const parsed: unknown = await response.json().catch(() => undefined);
    if (response.ok) return parsed === undefined ? { ok: false, error: "server" } : { ok: true, body: parsed as T };
    const code = (parsed as { error?: unknown } | undefined)?.error;
    return { ok: false, error: apiErrors.includes(code as ApiError) ? code as ApiError : "server" };
  }

  async function syncOnce(): Promise<SyncResult> {
    let imported = 0;
    try {
      let cursor = await store.loadSyncCursor();
      let pending = await store.pendingEvents();
      let more = true;
      while (pending.length || more) {
        const batch = pending.slice(0, maxEventsPerSync);
        pending = pending.slice(maxEventsPerSync);
        const request: SyncRequest = { cursor, events: batch.map(toSyncEvent) };
        const answer = await call<SyncResponse>("/sync", request);
        if (!answer.ok) {
          if (answer.error === "unauthorized") update({ account: undefined });
          return { status: answer.error === "network" ? "offline" : "error", imported };
        }
        imported += await store.importEvents(answer.body.events as Event[]);
        cursor = answer.body.cursor;
        await store.saveSyncCursor(cursor);
        await store.markSynced(batch.map(event => event.id));
        more = answer.body.more;
      }
      return { status: "synced", imported };
    } catch {
      return { status: "error", imported };
    }
  }

  function syncNow(): Promise<SyncResult> {
    if (running) {
      rerun = true;
      return running;
    }
    update({ status: "syncing" });
    running = (async () => {
      let total = 0;
      let result: SyncResult;
      do {
        rerun = false;
        result = await syncOnce();
        total += result.imported;
      } while (rerun && result.status === "synced");
      return { status: result.status, imported: total };
    })().then(result => {
      running = undefined;
      if (state.account) update({ status: result.status });
      if (result.imported) onImported();
      return result;
    });
    return running;
  }

  function scheduleSync() {
    if (!state.account) return;
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), syncDelayMs);
  }

  async function signIn(path: string, credentials: Credentials): Promise<AccountResult> {
    const valid = credentialsSchema.safeParse(credentials);
    if (!valid.success) return { ok: false, error: "invalid" };
    const answer = await call<Account>(path, valid.data);
    if (!answer.ok) return answer;
    const account = { username: answer.body.username };
    try {
      await store.bindSyncAccount(account.username);
    } catch {
      return { ok: false, error: "server" };
    }
    update({ account, checked: true });
    void syncNow();
    return { ok: true, account };
  }

  async function checkSession() {
    const answer = await call<Account>("/auth/me");
    if (answer.ok) {
      const account = { username: answer.body.username };
      await store.bindSyncAccount(account.username).catch(() => undefined);
      update({ account, checked: true });
      void syncNow();
      return;
    }
    if (answer.error === "network") {
      // Offline on start: trust the account this device last synced with until the API answers.
      const username = await store.loadSyncAccount().catch(() => undefined);
      update({ account: username ? { username } : undefined, status: "offline", checked: true });
      return;
    }
    update({ account: undefined, checked: true });
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    start(options) {
      onImported = options.onImported;
      if (options.checkSession === false) update({ checked: true });
      else void checkSession();
      const online = () => {
        if (state.account) void syncNow();
        else if (!state.checked || state.status === "offline") void checkSession();
      };
      globalThis.addEventListener?.("online", online);
      return () => {
        globalThis.removeEventListener?.("online", online);
        clearTimeout(timer);
        onImported = () => {};
      };
    },
    register: credentials => signIn("/auth/register", credentials),
    login: credentials => signIn("/auth/login", credentials),
    async logout() {
      clearTimeout(timer);
      const synced = await syncNow();
      if (synced.status !== "synced") return { ok: false, error: "unsynced" };
      const answer = await call<unknown>("/auth/logout", {});
      if (!answer.ok && answer.error !== "unauthorized") return answer;
      try {
        await store.clearProgress();
      } catch {
        return { ok: false, error: "server" };
      }
      update({ account: undefined, status: "idle" });
      return { ok: true };
    },
    syncNow,
    scheduleSync,
  };
}
