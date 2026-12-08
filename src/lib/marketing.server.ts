import { z } from "zod";
import {
  buildMetaPurchaseEvent,
  buildUtmifyOrder,
  canReportConfirmedDonation,
  conversionDonationSchema,
  metaCampaignEligible,
} from "./marketing";
import type { ConversionDonation } from "./marketing";

type DeliveryState = "sent" | "already_sent" | "not_configured" | "skipped" | "failed";
type DeliveryResult = { state: DeliveryState; error: string | null };
type Credentials = {
  utmifyToken: string | undefined;
  metaAccessToken: string | undefined;
  metaPixelId: string;
};
export type ConversionReport = { utmify: DeliveryState; meta: DeliveryState };

const donationFields =
  "id,provider_id,external_reference,request_payload,donor_name,donor_email,amount_cents,currency,method,status,tracking_allowed,created_at,confirmed_at,src,sck,utm_source,utm_medium,utm_campaign,utm_content,utm_term,fbc,fbp,client_user_agent,client_ip_address,utmify_reported_at,meta_reported_at";

async function responseError(response: Response): Promise<string | null> {
  if (response.ok) {
    return null;
  }
  await response.arrayBuffer().catch(() => new ArrayBuffer(0));
  return `HTTP ${response.status}`;
}

async function sendUtmify(
  donation: ConversionDonation,
  token: string,
): Promise<DeliveryResult> {
  try {
    const response = await fetch("https://api.utmify.com.br/api-credentials/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8", "x-api-token": token },
      body: JSON.stringify(buildUtmifyOrder(donation)),
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    });
    const error = await responseError(response);
    return { state: error === null ? "sent" : "failed", error };
  } catch {
    return { state: "failed", error: "Tempo de resposta esgotado" };
  }
}

async function sendMeta(
  donation: ConversionDonation,
  token: string,
  pixelId: string,
): Promise<DeliveryResult> {
  try {
    const response = await fetch(`https://graph.facebook.com/v25.0/${pixelId}/events`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({ data: [await buildMetaPurchaseEvent(donation)] }),
      redirect: "manual",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      return { state: "failed", error: await responseError(response) };
    }
    const payload = z
      .object({ events_received: z.number().int() })
      .safeParse(await response.json().catch(() => null));
    if (!payload.success || payload.data.events_received !== 1) {
      return { state: "failed", error: "A Meta não confirmou a receção do evento" };
    }
    return { state: "sent", error: null };
  } catch {
    return { state: "failed", error: "Tempo de resposta esgotado" };
  }
}

export async function reportConfirmedDonation(
  externalReference: string,
  providerId: string,
  credentials: Credentials,
): Promise<ConversionReport> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const result = await supabaseAdmin
    .from("broski_donations")
    .select(donationFields)
    .eq("external_reference", externalReference)
    .eq("provider_id", providerId)
    .maybeSingle();
  if (result.error !== null || result.data === null) {
    return { utmify: "failed", meta: "failed" };
  }
  const donation = conversionDonationSchema.parse(result.data);
  if (!canReportConfirmedDonation(donation)) {
    return { utmify: "skipped", meta: "skipped" };
  }

  const [utmify, meta] = await Promise.all([
    donation.utmify_reported_at === null
      ? credentials.utmifyToken === undefined
        ? Promise.resolve<DeliveryResult>({ state: "not_configured", error: null })
        : sendUtmify(donation, credentials.utmifyToken)
      : Promise.resolve<DeliveryResult>({ state: "already_sent", error: null }),
    donation.meta_reported_at === null
      ? metaCampaignEligible
        ? credentials.metaAccessToken === undefined
          ? Promise.resolve<DeliveryResult>({ state: "not_configured", error: null })
          : sendMeta(donation, credentials.metaAccessToken, credentials.metaPixelId)
        : Promise.resolve<DeliveryResult>({ state: "skipped", error: null })
      : Promise.resolve<DeliveryResult>({ state: "already_sent", error: null }),
  ]);

  const now = new Date().toISOString();
  const [utmifySaved, metaSaved] = await Promise.all([
    supabaseAdmin
      .from("broski_donations")
      .update({
        utmify_reported_at: utmify.state === "sent" ? now : donation.utmify_reported_at,
        utmify_report_error: utmify.error,
      })
      .eq("id", donation.id),
    supabaseAdmin
      .from("broski_donations")
      .update({
        meta_reported_at: meta.state === "sent" ? now : donation.meta_reported_at,
        meta_report_error: meta.error,
      })
      .eq("id", donation.id),
  ]);

  return {
    utmify: utmifySaved.error === null ? utmify.state : "failed",
    meta: metaSaved.error === null ? meta.state : "failed",
  };
}
