import { z } from "zod";
import { validDonationAmount } from "./campaign";
import { attributionSchema } from "./attribution";

export const methodSchema = z.enum(["mbway", "multibanco"]);
export const statusSchema = z.enum([
  "creating",
  "pending",
  "awaiting_payment",
  "paid",
  "failed",
  "expired",
  "refunded",
]);
export type DonationStatus = z.infer<typeof statusSchema>;

const webhookEventSchema = z.enum([
  "order.paid",
  "order.failed",
  "order.expired",
  "order.awaiting_payment",
  "order.refunded",
]);
type WebhookEvent = z.infer<typeof webhookEventSchema>;

const webhookStatuses: Record<WebhookEvent, DonationStatus> = {
  "order.paid": "paid",
  "order.failed": "failed",
  "order.expired": "expired",
  "order.awaiting_payment": "awaiting_payment",
  "order.refunded": "refunded",
};

export function matchesBroskiEventStatus(eventType: string, status: DonationStatus): boolean {
  const event = webhookEventSchema.safeParse(eventType);
  return event.success && webhookStatuses[event.data] === status;
}

export function normalizePhone(value: string): string {
  const digits = value.replaceAll(/\D/gu, "");
  return `+${digits.startsWith("351") ? digits : `351${digits}`}`;
}

export const donationSchema = z
  .strictObject({
    token: z.uuid(),
    amount: z
      .number()
      .refine(validDonationAmount, "Escolha um montante válido, com até duas casas decimais."),
    name: z.string().trim().min(2, "Indique o seu nome.").max(100),
    email: z.email("Indique um endereço de e-mail válido.").max(254),
    method: methodSchema,
    phone: z.string().max(20).transform(normalizePhone).optional(),
    attribution: attributionSchema.optional(),
    tracking_allowed: z.boolean().default(false),
  })
  .superRefine((data, context) => {
    if (data.method === "mbway") {
      if (data.amount < 0.5 || data.amount > 5000) {
        context.addIssue({
          code: "custom",
          path: ["amount"],
          message: "O MB WAY aceita donativos entre 0,50 € e 5 000,00 €.",
        });
      }
      if (!/^\+3519[1236]\d{7}$/u.test(normalizePhone(data.phone ?? ""))) {
        context.addIssue({
          code: "custom",
          path: ["phone"],
          message: "Indique um número de telemóvel português válido.",
        });
      }
    } else if (data.phone !== undefined) {
      context.addIssue({
        code: "custom",
        path: ["phone"],
        message: "O Multibanco não exige número de telemóvel.",
      });
    }
  });
export type DonationInput = z.infer<typeof donationSchema>;
export type BroskiPayload = {
  amount: number;
  currency: "EUR";
  method: DonationInput["method"];
  phone?: string;
  external_reference: string;
  description: string;
  checkout_url: string;
  customer: { name: string; email: string };
};

export function buildBroskiPayload(input: DonationInput, checkoutUrl: string): BroskiPayload {
  const data = donationSchema.parse(input);
  const payload: BroskiPayload = {
    amount: Math.round(data.amount * 100),
    currency: "EUR",
    method: data.method,
    external_reference: `donativo-${data.token}`,
    description: "Donativo para o Guilherme",
    checkout_url: z.url().parse(checkoutUrl),
    customer: { name: data.name, email: data.email },
  };
  if (data.method === "mbway") {
    payload.phone = normalizePhone(data.phone ?? "");
  }
  return payload;
}
export const donationAccessSchema = z.strictObject({ token: z.uuid() });
export const voucherSchema = z.object({
  entity: z.string().regex(/^\d{5}$/u),
  reference: z.string().regex(/^[\d ]{9,15}$/u),
  amount: z.number().int().positive(),
  expires_at: z.iso.datetime({ offset: true }),
});
export const orderSchema = z.object({
  id: z.string().min(1).max(128),
  status: z.enum(["pending", "awaiting_payment", "paid", "failed", "expired", "refunded"]),
  amount: z.number().int().positive(),
  currency: z.literal("EUR"),
  method: methodSchema,
  external_reference: z.string().min(1).max(128),
  livemode: z.boolean(),
  multibanco: voucherSchema.optional(),
  paid_at: z.iso.datetime({ offset: true }).nullish(),
  amount_refunded: z.number().int().nonnegative().default(0),
});
export type BroskiOrder = z.infer<typeof orderSchema>;
export const eventEnvelopeSchema = z.object({
  id: z.string().min(1).max(128),
  type: z.string().min(1).max(100),
  created: z.number().int().nonnegative(),
  data: z.object({ object: z.json() }),
});
export type DonationResult = {
  token: string;
  status: DonationStatus;
  amount: number;
  method: z.infer<typeof methodSchema>;
  voucher: z.infer<typeof voucherSchema> | null;
  createdAt: string;
  creationError: string | null;
};
export type DonationOutcome =
  | { ok: true; donation: DonationResult }
  | {
      ok: false;
      message: string;
      retryAfter: number;
      retrySame: boolean;
      creationError?: string | null;
    };

export function canChangeDonationMethod(
  status: DonationStatus,
  creationError: string | null = null,
): boolean {
  return (
    status === "pending" ||
    status === "awaiting_payment" ||
    (status === "creating" && creationError === "payment_failed")
  );
}

export function canRetryDonationCreation(code: string, httpStatus: number): boolean {
  return (
    ["payment_failed", "rate_limited", "mbway_pending_for_phone", "mbway_temporarily_blocked"].includes(
      code,
    ) ||
    httpStatus >= 500 ||
    (httpStatus >= 300 && httpStatus < 400)
  );
}

export function canReplaceDonationSelection(
  donation: DonationResult,
  amount: number,
  method: DonationInput["method"],
): boolean {
  return (
    canChangeDonationMethod(donation.status, donation.creationError) &&
    (amount !== donation.amount || method !== donation.method)
  );
}

export function matchesOrder(
  order: BroskiOrder,
  cents: number,
  method: string,
  reference: string,
): boolean {
  return (
    order.livemode &&
    order.amount === cents &&
    order.currency === "EUR" &&
    order.method === method &&
    order.external_reference === reference &&
    order.amount_refunded <= order.amount &&
    (order.method !== "multibanco" ||
      (order.multibanco !== undefined && order.multibanco.amount === cents))
  );
}

export async function verifyBroskiSignature(
  header: string | null,
  body: Uint8Array,
  secret: string,
  now: number,
): Promise<boolean> {
  const match = /^t=(\d+),v1=([0-9a-f]{64})$/u.exec(header ?? "");
  const timestamp = match?.[1];
  const signature = match?.[2];
  if (
    timestamp === undefined ||
    signature === undefined ||
    Math.abs(now / 1000 - Number(timestamp)) > 300
  ) {
    return false;
  }
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const prefix = new TextEncoder().encode(`${timestamp}.`);
  const bytes = new Uint8Array(prefix.length + body.length);
  bytes.set(prefix);
  bytes.set(body, prefix.length);
  const sig = new Uint8Array(
    signature.match(/.{2}/gu)?.map((pair) => Number.parseInt(pair, 16)) ?? [],
  );
  return crypto.subtle.verify("HMAC", key, sig, bytes);
}

export function donationStatusLabel(status: DonationStatus): string {
  switch (status) {
    case "paid":
      return "Donativo confirmado";
    case "failed":
      return "Pagamento não confirmado";
    case "expired":
      return "Pagamento expirado";
    case "refunded":
      return "Pagamento reembolsado";
    case "awaiting_payment":
      return "A aguardar pagamento";
    case "creating":
    case "pending":
      return "A aguardar confirmação";
    default:
      return "A aguardar confirmação";
  }
}
