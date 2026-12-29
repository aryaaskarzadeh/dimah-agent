import { afterEach, describe, expect, it, vi } from "vitest";
import { createFumaLedger } from "./fuma-ledger";
import { migrate } from "../migrate";
import { testDatabases } from "../test/databases";

const quote = {
  hold: 80,
  budgets: [{ id: "arya:2026-12", limit: 100 }],
};

describe.each(testDatabases.filter(({ name }) => name.startsWith("kysely")))(
  "$name migrations",
  (factory) => {
    it("leaves an existing schema alone and propagates version failures", async () => {
      const { client, close } = await factory.create();
      try {
        const migrator = client.createMigrator();
        vi.spyOn(client, "createMigrator").mockReturnValue(migrator);
        const upgrade = vi.spyOn(migrator, "migrateToLatest");
        await migrate(client);
        const version = vi.spyOn(migrator, "getVersion");
        version.mockResolvedValueOnce("2.0.0");
        await expect(migrate(client)).rejects.toThrow("2.0.0");
        version.mockRejectedValueOnce(new Error("offline"));
        await expect(migrate(client)).rejects.toThrow("offline");
        expect(upgrade).not.toHaveBeenCalled();
      } finally {
        await close();
      }
    });
  },
);

describe.each(testDatabases)("$name ledger", (databaseFactory) => {
  let close: (() => Promise<void>) | undefined;

  afterEach(async () => {
    await close?.();
    close = undefined;
  });

  it("rolls back earlier budgets and the turn lock if a later budget is full", async () => {
    const database = await databaseFactory.create();
    close = database.close;
    const ledger = createFumaLedger(database.client);
    const turn = {
      subjectId: "arya",
      agent: "support",
      userMessageId: "multi",
      trigger: "generate" as const,
      now: new Date(),
      pendingTtlMs: 60_000,
    };
    const first = { id: "a", limit: 100 };
    const last = { id: "b", limit: 100 };
    await ledger.admit({
      ...turn,
      userMessageId: "seed",
      quote: { hold: 60, budgets: [last] },
    });
    await expect(
      ledger.admit({ ...turn, quote: { hold: 50, budgets: [first, last] } }),
    ).rejects.toMatchObject({ code: "QUOTA_EXCEEDED" });
    expect(await ledger.budget("a")).toMatchObject({ used: 0 });
    expect(await ledger.budget("b")).toMatchObject({ used: 60 });
    await ledger.admit({
      ...turn,
      quote: { hold: 40, budgets: [last, first] },
    });
    await ledger.release(turn);
    expect(await ledger.budget("a")).toMatchObject({ used: 0 });
    expect(await ledger.budget("b")).toMatchObject({ used: 60 });
  });

  it("settles or refunds each hold once when two workers finish it", async () => {
    const database = await databaseFactory.create();
    close = database.close;
    const ledger = createFumaLedger(database.client);
    const turn = {
      subjectId: "arya",
      agent: "support",
      userMessageId: "once",
      trigger: "generate" as const,
      quote,
      now: new Date(),
      pendingTtlMs: 60_000,
    };
    await ledger.admit(turn);
    const expire = () =>
      ledger.releaseExpired(new Date(Date.now() + 120_000), 60_000);
    const results = await Promise.all([expire(), expire()]);
    expect(results[0].released + results[1].released).toBe(1);
    expect(await ledger.budget("arya:2026-12")).toMatchObject({ used: 0 });
    await ledger.admit(turn);
    await ledger.markLiable(turn);
    const settle = () =>
      ledger.settle({ ...turn, credits: 60, inputTokens: 10, outputTokens: 5 });
    await Promise.all([settle(), settle()]);
    expect(await ledger.budget("arya:2026-12")).toMatchObject({ used: 60 });
  });

  it("isolates retries from late callbacks and rejects an expired pending hold", async () => {
    const database = await databaseFactory.create();
    close = database.close;
    const ledger = createFumaLedger(database.client);
    const old = {
      subjectId: "arya",
      agent: "support",
      userMessageId: "retry",
      holdId: "old",
      trigger: "generate" as const,
      quote,
      now: new Date(Date.now() - 120_000),
      pendingTtlMs: 60_000,
    };
    await ledger.admit(old);
    await expect(ledger.markLiable(old)).rejects.toMatchObject({
      code: "STORE_UNAVAILABLE",
    });
    await ledger.releaseExpired(new Date(), 60_000);
    const retry = { ...old, holdId: "new", now: new Date() };
    await ledger.admit(retry);
    await expect(ledger.markLiable(old)).rejects.toMatchObject({
      code: "STORE_UNAVAILABLE",
    });
    await ledger.release(old);
    await ledger.markLiable(retry);
    await ledger.settle({
      ...old,
      credits: 5,
      inputTokens: 2,
      outputTokens: 3,
    });
    expect(await ledger.budget("arya:2026-12")).toMatchObject({ used: 80 });
    // A later hook denies this attempt before the provider starts.
    await ledger.release(retry);
    expect(await ledger.budget("arya:2026-12")).toMatchObject({ used: 0 });
  });

  it("rejects a second turn that does not fit the remaining credit", async () => {
    const database = await databaseFactory.create();
    close = database.close;
    const ledger = createFumaLedger(database.client);
    const admit = (messageId: string) =>
      ledger.admit({
        subjectId: "arya",
        agent: "support",
        userMessageId: messageId,
        trigger: "submit-message",
        quote,
        now: new Date(),
        pendingTtlMs: 60_000,
      });

    await admit("msg-a");
    await expect(admit("msg-b")).rejects.toMatchObject({
      code: "QUOTA_EXCEEDED",
    });
    await expect(ledger.budget("arya:2026-12")).resolves.toMatchObject({
      used: 80,
      limit: 100,
    });
  });

  it("lets only one of two concurrent admits take the last credit", async () => {
    const database = await databaseFactory.create();
    close = database.close;
    const ledger = createFumaLedger(database.client);
    const admit = (messageId: string) =>
      ledger.admit({
        subjectId: "arya",
        agent: "support",
        userMessageId: messageId,
        trigger: "submit-message",
        quote,
        now: new Date(),
        pendingTtlMs: 60_000,
      });

    const results = await Promise.allSettled([
      admit("race-a"),
      admit("race-b"),
    ]);
    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1);
    expect(
      results.filter((result) => result.status === "rejected"),
    ).toHaveLength(1);
    await expect(ledger.budget("arya:2026-12")).resolves.toMatchObject({
      used: 80,
    });
  });

  it("admits both first-time reservations when the shared budget fits", async () => {
    const database = await databaseFactory.create();
    close = database.close;
    const ledger = createFumaLedger(database.client);
    await Promise.all(
      ["a", "b"].map((userMessageId) =>
        ledger.admit({
          subjectId: "arya",
          agent: "support",
          userMessageId,
          trigger: "generate",
          quote: { ...quote, hold: 50 },
          now: new Date(),
          pendingTtlMs: 60_000,
        }),
      ),
    );
    expect(await ledger.budget("arya:2026-12")).toMatchObject({
      used: 100,
      remaining: 0,
    });
  });

  it("settles above the hold and records the real spend", async () => {
    const database = await databaseFactory.create();
    close = database.close;
    const ledger = createFumaLedger(database.client);
    await ledger.admit({
      subjectId: "arya",
      agent: "support",
      userMessageId: "msg-1",
      trigger: "submit-message",
      quote,
      now: new Date(),
      pendingTtlMs: 60_000,
    });
    await ledger.markLiable({
      subjectId: "arya",
      agent: "support",
      userMessageId: "msg-1",
    });
    await ledger.settle({
      subjectId: "arya",
      agent: "support",
      userMessageId: "msg-1",
      credits: 90,
      inputTokens: 20,
      outputTokens: 10,
    });
    await expect(ledger.budget("arya:2026-12")).resolves.toMatchObject({
      used: 90,
    });
  });
});
