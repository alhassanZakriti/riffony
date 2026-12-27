import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionRecord } from "@/types";

vi.hoisted(() => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  });
});

const server = vi.hoisted(() => ({
  user: null as { id: string; name: string; email: string } | null,
  rows: new Map<string, unknown>(),
}));
vi.mock("@/lib/auth/server", () => ({
  auth: { getSession: async () => ({ data: server.user ? { user: server.user } : null }) },
}));
vi.mock("@/lib/db/user-data", () => ({
  ensureUserProfile: async () => {},
  loadUserProgress: async (id: string) => (server.rows.has(id) ? { payload: server.rows.get(id) } : null),
  saveUserProgress: async (id: string, payload: unknown) => void server.rows.set(id, payload),
}));

import { GET, PUT } from "@/app/api/progress/route";
import { blankProgress, useAppStore } from "@/lib/store";
import { cloudSnapshot, createProgressSync, type CloudPayload } from "@/lib/store/progress-sync";

const A = { id: "a", name: "Account A", email: "a@example.test" };
const B = { id: "b", name: "Account B", email: "b@example.test" };

const sessions = (...ids: string[]) => ids.map((id) => ({ id, xp: 1 }) as SessionRecord);
const localIds = () => useAppStore.getState().sessions.map((s) => s.id);
const cloudIds = (id: string) => (server.rows.get(id) as CloudPayload | undefined)?.sessions.map((s) => s.id);
const cloudRow = (...ids: string[]) => cloudSnapshot({ ...blankProgress(), sessions: sessions(...ids) });

let failNextGet = false;
let offline = false;
/** Runs the real route handlers. */
const request = (async (_url: string, init?: RequestInit) => {
  if (offline) throw new TypeError("Failed to fetch");
  if (init?.method === "PUT") return PUT(new Request("http://localhost/api/progress", init));
  if (failNextGet) {
    failNextGet = false;
    return new Response("{}", { status: 500 });
  }
  return GET();
}) as typeof fetch;

describe("progress sync across accounts", () => {
  let sync: ReturnType<typeof createProgressSync>;
  beforeEach(() => {
    server.user = null;
    server.rows.clear();
    failNextGet = false;
    offline = false;
    useAppStore.setState(blankProgress());
    sync = createProgressSync(useAppStore, request);
  });

  const trainAsA = async () => {
    server.user = A;
    useAppStore.setState({ sessions: sessions("a1", "a2") });
    await sync.pull();
    expect(cloudIds("a")).toEqual(["a1", "a2"]);
  };

  it("does not give a new account the previous account's progress", async () => {
    await trainAsA();
    server.user = B;
    await sync.pull();
    expect(localIds()).toEqual([]);
    expect(cloudIds("b")).toEqual([]);
    expect(useAppStore.getState().settings.displayName).toBe("Account B");
    expect(cloudIds("a")).toEqual(["a1", "a2"]);
  });

  it("loads the new account's own progress even when it has less history", async () => {
    server.rows.set("b", cloudRow("b1"));
    await trainAsA();
    server.user = B;
    await sync.pull();
    expect(localIds()).toEqual(["b1"]);
    expect(cloudIds("b")).toEqual(["b1"]);
  });

  it("catches an account change that happened in another tab", async () => {
    server.rows.set("b", cloudRow("b1"));
    await trainAsA();
    server.user = B;
    await sync.push();
    expect(cloudIds("b")).toEqual(["b1"]);
    expect(localIds()).toEqual(["b1"]);
  });

  it("remembers the owner after a reload", async () => {
    await trainAsA();
    await useAppStore.persist.rehydrate();
    expect(useAppStore.getState().progressOwnerId).toBe("a");
    server.user = B;
    await createProgressSync(useAppStore, request).pull();
    expect(cloudIds("b")).toEqual([]);
  });

  it("does not overwrite cloud progress when loading it fails", async () => {
    server.rows.set("b", cloudRow("b1"));
    await trainAsA();
    server.user = B;
    failNextGet = true;
    await sync.pull();
    expect(cloudIds("b")).toEqual(["b1"]);
    await sync.push();
    expect(localIds()).toEqual(["b1"]);
  });

  it("does not upload a cleared-progress undo from the previous account", async () => {
    await trainAsA();
    const undo = useAppStore.getState().resetProgress();
    server.user = B;
    await sync.pull();
    useAppStore.getState().restoreSnapshot(undo);
    await sync.push();
    expect(cloudIds("b")).toEqual([]);
    expect(localIds()).toEqual([]);
  });

  it("keeps the same account's progress through sign-out and sign-in", async () => {
    await trainAsA();
    server.user = null;
    useAppStore.setState({ sessions: sessions("a1", "a2", "a3") });
    await sync.push();
    server.user = A;
    await sync.pull();
    expect(cloudIds("a")).toEqual(["a1", "a2", "a3"]);
  });

  const endSession = async () => {
    server.user = null;
  };

  it("syncs the latest progress and then clears the browser at sign-out", async () => {
    await trainAsA();
    useAppStore.setState({ sessions: sessions("a1", "a2", "a3") });
    expect(await sync.signOut(endSession)).toEqual({ synced: true });
    expect(cloudIds("a")).toEqual(["a1", "a2", "a3"]);
    expect(useAppStore.getState()).toMatchObject(blankProgress());
    expect(localStorage.getItem("riffony")).not.toContain("a1");

    server.user = A;
    await sync.pull();
    expect(localIds()).toEqual(["a1", "a2", "a3"]);
  });

  it("keeps unsynced progress at sign-out, for its own account only", async () => {
    await trainAsA();
    useAppStore.setState({ sessions: sessions("a1", "a2", "a3") });
    offline = true;
    expect(await sync.signOut(endSession)).toEqual({ synced: false });
    expect(localIds()).toEqual(["a1", "a2", "a3"]);

    offline = false;
    server.user = A;
    await sync.pull();
    expect(cloudIds("a")).toEqual(["a1", "a2", "a3"]);
  });

  it("clears nothing when signing out fails", async () => {
    await trainAsA();
    await expect(sync.signOut(() => Promise.reject(new Error("down")))).rejects.toThrow("down");
    expect(localIds()).toEqual(["a1", "a2"]);
  });

  it("never uploads the cleared state after sign-out", async () => {
    await trainAsA();
    await sync.signOut(endSession);
    server.user = A;
    await sync.push();
    expect(cloudIds("a")).toEqual(["a1", "a2"]);
  });

  it("adopts progress made before the first sign-in", async () => {
    useAppStore.setState({ sessions: sessions("guest1") });
    server.user = B;
    await sync.pull();
    expect(cloudIds("b")).toEqual(["guest1"]);
  });

  it("rejects uploads that do not name the signed-in account", async () => {
    server.user = B;
    const put = (body: unknown) =>
      PUT(new Request("http://localhost/api/progress", { method: "PUT", body: JSON.stringify(body) }));
    expect((await put({ userId: "a", payload: {} })).status).toBe(409);
    expect((await put({ payload: {} })).status).toBe(409);
    expect(server.rows.size).toBe(0);
  });
});
