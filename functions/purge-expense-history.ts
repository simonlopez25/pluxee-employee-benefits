import { Pool } from "pg";
import { attachDatabasePool } from "@neon/functions";
import { parseTriggerDelivery } from "@neon/functions/triggers";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });
attachDatabasePool(pool);

export default {
  async fetch(request: Request): Promise<Response> {
    const delivery = await parseTriggerDelivery(request);
    if (!delivery.ok) {
      const status = delivery.error === "invalid_body" ? 400 : 401;
      return new Response(delivery.error, { status });
    }

    try {
      await pool.query("SELECT purge_expense_history()");
      console.log(JSON.stringify({ event: "purge_expense_history", ok: true }));
      return new Response("OK", { status: 200 });
    } catch (err) {
      console.error("purge_expense_history failed", err);
      return new Response("ERROR", { status: 500 });
    }
  },
};
