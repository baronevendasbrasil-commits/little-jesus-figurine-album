import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/api/public/koalapag")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = z.uuid().safeParse(new URL(request.url).searchParams.get("token"));
        if (!token.success) {
          return new Response("Unauthorized", { status: 401 });
        }
        // KoalaPag documents no signature. An unguessable per-order callback token
        // identifies the order; the authenticated info endpoint is the only source of truth.
        // The untrusted webhook body is deliberately never used as payment evidence.
        try {
          const { refreshPayment } = await import("@/lib/payments.server");
          await refreshPayment(token.data, true);
          return Response.json({ received: true });
        } catch {
          return new Response("Confirmation unavailable", { status: 503 });
        }
      },
    },
  },
});
