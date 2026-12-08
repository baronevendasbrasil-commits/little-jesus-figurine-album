import { createFileRoute } from "@tanstack/react-router";
import {
  eventEnvelopeSchema,
  matchesBroskiEventStatus,
  orderSchema,
  verifyBroskiSignature,
} from "@/lib/broski";
import { metaPixelId } from "@/lib/marketing";

export const Route = createFileRoute("/api/public/broski")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["BROSKI_WEBHOOK_SECRET"];
        if (secret === undefined) {
          return new Response("Unavailable", { status: 503 });
        }
        if (Number(request.headers.get("content-length")) > 65_536) {
          return new Response("Too large", { status: 413 });
        }
        const body = new Uint8Array(await request.arrayBuffer());
        if (body.length > 65_536) {
          return new Response("Too large", { status: 413 });
        }
        if (
          !(await verifyBroskiSignature(
            request.headers.get("Broski-Signature"),
            body,
            secret,
            Date.now(),
          ))
        ) {
          return new Response("Unauthorized", { status: 401 });
        }
        try {
          const event = eventEnvelopeSchema.parse(
            JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body)),
          );
          if (
            ![
              "order.paid",
              "order.failed",
              "order.expired",
              "order.awaiting_payment",
              "order.refunded",
            ].includes(event.type)
          ) {
            return Response.json({ received: true });
          }
          const order = orderSchema.parse(event.data.object);
          if (!matchesBroskiEventStatus(event.type, order.status)) {
            return new Response("Invalid event", { status: 400 });
          }
          if (!order.livemode) {
            return Response.json({ received: true });
          }
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const result = await supabaseAdmin.rpc("apply_broski_event", {
            p_event_id: event.id,
            p_event_type: event.type,
            p_event_created: event.created,
            p_provider_id: order.id,
            p_external_reference: order.external_reference,
            p_amount: order.amount,
            p_currency: order.currency,
            p_method: order.method,
            p_status: order.status,
            p_paid_at: order.paid_at ?? new Date(event.created * 1000).toISOString(),
            p_amount_refunded: order.amount_refunded,
          });
          if (result.error !== null) {
            return new Response("Confirmation unavailable", { status: 503 });
          }
          if (event.type === "order.paid") {
            const { reportConfirmedDonation } = await import("@/lib/marketing.server");
            const report = await reportConfirmedDonation(order.external_reference, order.id, {
              utmifyToken: process.env["UTMIFY_API_TOKEN"],
              metaAccessToken: process.env["META_ACCESS_TOKEN"],
              metaPixelId,
            });
            if (report.utmify === "failed" || report.meta === "failed") {
              return new Response("Conversion reporting unavailable", { status: 503 });
            }
          }
          return Response.json({ received: true });
        } catch {
          return new Response("Invalid event", { status: 400 });
        }
      },
    },
  },
});
