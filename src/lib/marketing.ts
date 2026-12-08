import { z } from "zod";

export const metaPixelId = "2320039262171753";
// A campanha revela contexto de saúde de uma criança; consentimento não torna estes dados elegíveis para a Meta.
export const metaCampaignEligible = false;

const nullableTrackingValue = z.string().max(500).nullable();
export const conversionDonationSchema = z.object({
  id: z.uuid(),
  provider_id: z.string().min(1).max(128),
  external_reference: z.string().min(1).max(128),
  request_payload: z.object({ checkout_url: z.url().optional() }),
  donor_name: z.string().min(1).max(100),
  donor_email: z.email().max(254),
  amount_cents: z.number().int().positive(),
  currency: z.literal("EUR"),
  method: z.enum(["mbway", "multibanco"]),
  status: z.string(),
  tracking_allowed: z.boolean(),
  created_at: z.iso.datetime({ offset: true }),
  confirmed_at: z.iso.datetime({ offset: true }),
  src: nullableTrackingValue,
  sck: nullableTrackingValue,
  utm_source: nullableTrackingValue,
  utm_medium: nullableTrackingValue,
  utm_campaign: nullableTrackingValue,
  utm_content: nullableTrackingValue,
  utm_term: nullableTrackingValue,
  fbc: nullableTrackingValue,
  fbp: nullableTrackingValue,
  client_user_agent: z.string().max(500).nullable(),
  client_ip_address: z.string().max(64).nullable(),
  utmify_reported_at: z.string().nullable(),
  meta_reported_at: z.string().nullable(),
});
export type ConversionDonation = z.infer<typeof conversionDonationSchema>;

export type UtmifyOrder = {
  orderId: string;
  platform: "Broski";
  paymentMethod: "pix" | "boleto";
  status: "paid";
  createdAt: string;
  approvedDate: string;
  refundedAt: null;
  customer: { name: string; email: string; phone: null; document: null; ip?: string };
  products: Array<{
    id: "donativo";
    name: "Donativo";
    planId: null;
    planName: null;
    quantity: 1;
    priceInCents: number;
  }>;
  trackingParameters: {
    src: string | null;
    sck: string | null;
    utm_source: string | null;
    utm_campaign: string | null;
    utm_medium: string | null;
    utm_content: string | null;
    utm_term: string | null;
  };
  commission: {
    totalPriceInCents: number;
    gatewayFeeInCents: 0;
    userCommissionInCents: number;
    currency: "EUR";
  };
};

export type MetaPurchaseEvent = {
  event_name: "Purchase";
  event_time: number;
  event_id: string;
  action_source: "website" | "system_generated";
  event_source_url?: string;
  user_data: {
    em: [string];
    client_user_agent?: string;
    client_ip_address?: string;
    fbc?: string;
    fbp?: string;
  };
  custom_data: { value: number; currency: "EUR"; order_id: string };
};

export function canReportConfirmedDonation(
  donation: Pick<ConversionDonation, "status" | "tracking_allowed">,
): boolean {
  return donation.status === "paid" && donation.tracking_allowed;
}

function formatUtc(value: string): string {
  return new Date(value).toISOString().replace("T", " ").replace(/\.\d{3}Z$/u, "");
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function createPurchaseEventId(token: string): Promise<string> {
  return sha256(token);
}

export function buildUtmifyOrder(donation: ConversionDonation): UtmifyOrder {
  const customer: UtmifyOrder["customer"] = {
    name: donation.donor_name,
    email: donation.donor_email,
    phone: null,
    document: null,
  };
  if (donation.client_ip_address !== null) {
    customer.ip = donation.client_ip_address;
  }
  return {
    orderId: donation.provider_id,
    platform: "Broski",
    // Utmify has no MB WAY/Multibanco enum: map mobile instant payment to pix and voucher to boleto.
    paymentMethod: donation.method === "mbway" ? "pix" : "boleto",
    status: "paid",
    createdAt: formatUtc(donation.created_at),
    approvedDate: formatUtc(donation.confirmed_at),
    refundedAt: null,
    customer,
    products: [
      {
        id: "donativo",
        name: "Donativo",
        planId: null,
        planName: null,
        quantity: 1,
        priceInCents: donation.amount_cents,
      },
    ],
    trackingParameters: {
      src: donation.src,
      sck: donation.sck,
      utm_source: donation.utm_source,
      utm_campaign: donation.utm_campaign,
      utm_medium: donation.utm_medium,
      utm_content: donation.utm_content,
      utm_term: donation.utm_term,
    },
    commission: {
      totalPriceInCents: donation.amount_cents,
      gatewayFeeInCents: 0,
      // Utmify's documented fallback when the platform does not report net commission.
      userCommissionInCents: donation.amount_cents,
      currency: "EUR",
    },
  };
}

export async function buildMetaPurchaseEvent(
  donation: ConversionDonation,
): Promise<MetaPurchaseEvent> {
  const website = donation.client_user_agent !== null;
  const userData: MetaPurchaseEvent["user_data"] = {
    em: [await sha256(donation.donor_email.trim().toLowerCase())],
  };
  if (donation.client_user_agent !== null) {
    userData.client_user_agent = donation.client_user_agent;
  }
  if (donation.client_ip_address !== null) {
    userData.client_ip_address = donation.client_ip_address;
  }
  if (donation.fbc !== null) {
    userData.fbc = donation.fbc;
  }
  if (donation.fbp !== null) {
    userData.fbp = donation.fbp;
  }
  const event: MetaPurchaseEvent = {
    event_name: "Purchase",
    event_time: Math.floor(Date.parse(donation.confirmed_at) / 1000),
    event_id: await createPurchaseEventId(donation.id),
    action_source: website ? "website" : "system_generated",
    user_data: userData,
    custom_data: {
      value: donation.amount_cents / 100,
      currency: "EUR",
      order_id: donation.provider_id,
    },
  };
  if (website && donation.request_payload.checkout_url !== undefined) {
    event.event_source_url = donation.request_payload.checkout_url;
  }
  return event;
}
