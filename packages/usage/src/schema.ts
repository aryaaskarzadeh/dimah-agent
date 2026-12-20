import { column, idColumn, schema, table } from "fumadb/schema";

const usageBudget = table("usage_budget", {
  id: idColumn("id", "varchar(255)"),
  used: column("used", "bigint"),
  limitCredits: column("limit_credits", "bigint"),
});

const usageHold = table("usage_hold", {
  id: idColumn("id", "varchar(255)").defaultTo$("auto"),
  subjectId: column("subject_id", "varchar(255)"),
  agent: column("agent", "varchar(255)"),
  userMessageId: column("user_message_id", "varchar(255)"),
  trigger: column("trigger", "varchar(32)"),
  status: column("status", "varchar(16)"),
  reserved: column("reserved", "bigint"),
  settled: column("settled", "bigint").nullable(),
  inputTokens: column("input_tokens", "bigint").nullable(),
  outputTokens: column("output_tokens", "bigint").nullable(),
  createdAt: column("created_at", "timestamp").defaultTo$("now"),
  expiresAt: column("expires_at", "timestamp"),
})
  .index("usage_hold_turn_idx", ["subjectId", "agent", "userMessageId"])
  .index("usage_hold_expiry_idx", ["status", "expiresAt"]);

const usageHoldBudget = table("usage_hold_budget", {
  id: idColumn("id", "varchar(255)").defaultTo$("auto"),
  holdId: column("hold_id", "varchar(255)"),
  budgetId: column("budget_id", "varchar(255)"),
  reserved: column("reserved", "bigint"),
}).unique("usage_hold_budget_uk", ["holdId", "budgetId"]);

/** One open turn per subject, agent, and user message. Deleted on settle or release. */
const usageTurnLock = table("usage_turn_lock", {
  id: idColumn("id", "varchar(255)").defaultTo$("auto"),
  subjectId: column("subject_id", "varchar(255)"),
  agent: column("agent", "varchar(255)"),
  userMessageId: column("user_message_id", "varchar(255)"),
  holdId: column("hold_id", "varchar(255)"),
}).unique("usage_turn_lock_uk", ["subjectId", "agent", "userMessageId"]);

export const usageSchema = schema({
  version: "1.0.0",
  tables: {
    usageBudget,
    usageHold,
    usageHoldBudget,
    usageTurnLock,
  },
});
