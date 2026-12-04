import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  functions: {
    purgeexpensehist: {
      name: "purge-expense-history",
      source: "functions/purge-expense-history.ts",
    },
    purgeauditlog: {
      name: "purge-audit-log",
      source: "functions/purge-audit-log.ts",
    },
  },
  triggers: {
    "purge-expense-history-daily": {
      type: "schedule",
      function: "purgeexpensehist",
      cron: "0 3 * * *",
    },
    "purge-audit-log-daily": {
      type: "schedule",
      function: "purgeauditlog",
      cron: "0 4 * * *",
    },
  },
});
