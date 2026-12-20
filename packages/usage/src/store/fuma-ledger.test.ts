import { afterEach, describe, expect, it } from "vitest";
import { createFumaLedger } from "./fuma-ledger";
import { testDatabases } from "../test/databases";

const quote = {
  hold: 80,
  budgets: [{ id: "arya:2026-12", limit: 100 }],
};

describe.each(testDatabases)("$name ledger", (databaseFactory) => {
  let close: (() => Promise<void>) | undefined;

  afterEach(async () => {
    await close?.();
    close = undefined;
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
