import {
  sqliteTable,
  text,
  customType,
  integer,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { sql, defineRelations } from "drizzle-orm";

const customBigInt = customType<{
  data: bigint;
  driverData: number | bigint;
}>({
  dataType() {
    return "integer";
  },
  fromDriver(value) {
    return BigInt(value);
  },
  toDriver(value) {
    return value;
  },
});

export const usageBudget = sqliteTable("usage_budget", {
  id: text("id", { length: 255 }).primaryKey().notNull(),
  used: customBigInt("used").notNull(),
  limitCredits: customBigInt("limit_credits").notNull(),
});

export const usageHold = sqliteTable(
  "usage_hold",
  {
    id: text("id", { length: 255 }).primaryKey().notNull(),
    subjectId: text("subject_id", { length: 255 }).notNull(),
    agent: text("agent", { length: 255 }).notNull(),
    userMessageId: text("user_message_id", { length: 255 }).notNull(),
    trigger: text("trigger", { length: 32 }).notNull(),
    status: text("status", { length: 16 }).notNull(),
    reserved: customBigInt("reserved").notNull(),
    settled: customBigInt("settled"),
    inputTokens: customBigInt("input_tokens"),
    outputTokens: customBigInt("output_tokens"),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(cast((julianday('now') - 2440587.5)*86400000 as integer))`),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    index("usage_hold_turn_idx").on(
      table.subjectId,
      table.agent,
      table.userMessageId,
    ),
    index("usage_hold_expiry_idx").on(table.status, table.expiresAt),
  ],
);

export const usageHoldBudget = sqliteTable(
  "usage_hold_budget",
  {
    id: text("id", { length: 255 }).primaryKey().notNull(),
    holdId: text("hold_id", { length: 255 }).notNull(),
    budgetId: text("budget_id", { length: 255 }).notNull(),
    reserved: customBigInt("reserved").notNull(),
  },
  (table) => [
    uniqueIndex("usage_hold_budget_uk").on(table.holdId, table.budgetId),
  ],
);

export const usageTurnLock = sqliteTable(
  "usage_turn_lock",
  {
    id: text("id", { length: 255 }).primaryKey().notNull(),
    subjectId: text("subject_id", { length: 255 }).notNull(),
    agent: text("agent", { length: 255 }).notNull(),
    userMessageId: text("user_message_id", { length: 255 }).notNull(),
    holdId: text("hold_id", { length: 255 }).notNull(),
  },
  (table) => [
    uniqueIndex("usage_turn_lock_uk").on(
      table.subjectId,
      table.agent,
      table.userMessageId,
    ),
  ],
);

export const private_dimah_agent_usage_settings = sqliteTable(
  "private_dimah_agent_usage_settings",
  {
    key: text("key", { length: 255 }).primaryKey().notNull(),
    version: text("value").notNull().default("1.0.0"),
  },
);

export const relations = defineRelations({
  usageBudget,
  usageHold,
  usageHoldBudget,
  usageTurnLock,
  private_dimah_agent_usage_settings,
});
