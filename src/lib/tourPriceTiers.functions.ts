import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

// Public direct prices only: never read platform references or booking data.
export const getArrabidaDirectTiers = createServerFn({ method: "GET" })
  .handler(async () => {
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const client = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
            headers.delete("Authorization");
          }
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });
    const { data, error } = await client.from("tour_price_tiers")
      .select("tiers").eq("tour_id", "arrabida-wine-allinclusive").maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return z.record(
      z.enum(["1", "2", "3", "4", "5", "6", "7", "8"]),
      z.coerce.number().positive().finite().transform(Math.round),
    ).parse(data.tiers);
  });