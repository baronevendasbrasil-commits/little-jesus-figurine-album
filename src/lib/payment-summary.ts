import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

const summarySchema = z.object({
  raisedCents: z.number().nonnegative(),
  donors: z.number().int().nonnegative(),
  supporters: z.array(z.object({ name: z.string(), amount: z.number(), message: z.null() })),
});

export const paymentSummaryOptions = queryOptions({
  queryKey: ["payment-summary"],
  queryFn: async () => {
    const result = await supabase.rpc("campaign_payment_summary");
    if (result.error !== null) {
      throw new Error("Não foi possível atualizar a arrecadação.");
    }
    return summarySchema.parse(result.data);
  },
  staleTime: 15_000,
  refetchInterval: 30_000,
});
