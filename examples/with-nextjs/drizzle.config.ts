import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./db/usage.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url: ":memory:",
  },
});
